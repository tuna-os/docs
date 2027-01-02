---
sidebar_position: 6
title: "Protocol sketch: pairing, session record, message flow"
---

Status: MVP protocol and architectural decisions locked for v1 (issues #2–#16).
Empirical tuning items (hardware Argon2id timing and symmetric-NAT relay
telemetry) are explicitly marked below.

Companion document: `security-model.md` (threat model, consent and
revocation enforcement, audit guarantees). Read that first if you are
reviewing this sketch for safety.

## Terms

- **Helper:** the person giving help. Generates the code, views the
  screen, asks for control.
- **Sharer:** the person being helped. Enters the code, grants consent,
  can end the session at any time.
- **Session:** one pairing, from code issue to end or revoke. One helper,
  one sharer. Multi-helper is out of v1.
- **Relay:** an iroh relay. Forwards encrypted QUIC datagrams between
  endpoints that cannot connect directly. Sees endpoint IDs, timing, and
  volume. Never sees screen content or the pairing topic.

## 1. Pairing derivation

### Code format

The pairing code is **8 characters** from the 32-character Crockford
base32 alphabet (`0123456789ABCDEFGHJKMNPQRSTVWXYZ`, no `I`, `L`, `O`,
`U`), displayed as two groups of four, e.g. `7K3Q-9F2M`.

- Entropy: 8 x 5 bits = **40 bits**. That is a lot more than Quick
  Assist's six digits (~20 bits), and it is still short enough to read
  over the phone. It is not, on its own, a cryptographic key, and the
  design never treats it as one.
- Lifetime: **10 minutes** from issue. After expiry the code is useless
  and the helper must generate a new one.
- Attempts: each side counts for itself and stops at **5 failed joins per
  code**. The helper ends its session and withdraws the code; the sharer's
  app refuses the code until it is restarted. Rendezvous peer-IP rate
  limiting applies where controlled by the rendezvous without revealing
  the topic. A code that has opened a session cannot be reused; the
  sharer's app checks this too, in case the helper left it published.

### What the code derives

The code is a rendezvous handle and an invitation key, not a session
key. Deriving from the code alone, both sides compute the same values
without ever sending the code over the network:

```
domain  = "tuna-remote/v1"
epoch   = floor(issued_at / 3_600_000)                   # the hour, u64 big-endian
salt    = BLAKE3(domain || "/pairing-salt/" || epoch)    # 32 bytes
root    = Argon2id(password = code, salt = salt,
                   time = 3, memory = 64 MiB, parallelism = 4,
                   output = 32 bytes)
topic   = BLAKE3(domain || "/discovery/" || root)        # 32 bytes
enc_key = BLAKE3(domain || "/invitation-key/" || root)   # 32 bytes
```

**Nothing that leaves the computer may be derived from the code without
Argon2id.** p2panda's topic matching sends salted hashes of the topic, and
every peer that takes part, including a bootstrap node, knows the salts. It
can test guesses offline. If the topic were a plain hash of the code, all
2^40 codes could be tried in minutes, and whoever finds the code can publish
an invitation of their own and pose as the helper. With `root` in between,
every guess costs one Argon2id run.

The hour in the salt makes a precomputed table of all codes useless an hour
later. The sharer does not know when the code was issued, so for the first
ten minutes of an hour, and the last 30 seconds (clock skew), it looks up
two topics.

The Argon2id parameters are a starting point, not a benchmark: they
must be re-tuned on the slowest hardware Tuna ships (a ten-year-old
laptop must derive the keys in well under a second) and recorded here
when measured (see Q2 under open questions for the CI-runner reference
timing). The point of the KDF is to make offline guessing of the
code expensive for a peer that sees the topic hash or the invitation blob; the point of the short
expiry and the attempt cap is to make online guessing useless.

### Invitation blob

When the helper generates a code, it also generates:

- `session_id`: 128 random bits, encoded base32, e.g. `sr-7K3Q9F2M...`.
  This is the stable identifier for the session in logs and UI.
- `helper_endpoint`: the helper's iroh endpoint ID (its public key).
- `helper_identity`: an Ed25519 public key for the session. One key per
  session, generated fresh, discarded at session end. Endpoint and
  identity keys are separate on purpose: the endpoint key routes, the
  identity key signs.
- `session_key`: 256 random bits. The shared secret for the session.
  It is never sent in the clear.

The helper publishes an invitation blob under `topic` (p2panda
confidential discovery: peers find each other by shared topic without
revealing it to the rendezvous):

```
invitation = {
  version:      1,
  session_id:   <base32>,
  helper_endpoint: <iroh endpoint id>,
  helper_identity: <ed25519 pubkey>,
  session_key:  <256 random bits>,
  issued_at:    <unix ms>,
  expires_at:   issued_at + 600_000,
}
ciphertext = XChaCha20-Poly1305(enc_key, nonce = random 24 bytes, invitation)
```

The sharer enters the code, derives `topic` and `enc_key` as above, fetches the
blob, decrypts it, and learns the helper's endpoint and the session
key. The code itself is never transmitted: only the topic hash (for
discovery) and the encrypted blob cross the network.

### Connection handshake

1. The sharer opens an iroh QUIC connection to `helper_endpoint`.
   QUIC gives ephemeral TLS keys and forward secrecy for the media and
   control streams, independent of the pairing code.
2. Inside the connection, both sides prove knowledge of `session_key`
   (mutual authentication): each sends
   `BLAKE3("tuna-remote/v1/session-proof" || session_key || own_role || peer_endpoint_id)`
   and checks the peer's value. A peer that only guessed the topic but
   never decrypted the invitation cannot complete this step.
   Each side also checks that the endpoint ID in the peer's message is the
   one QUIC authenticated, and the sharer checks that the helper's identity
   is the one in the invitation. The helper keeps listening while strangers
   connect: each handshake has 10 seconds, and up to 16 run side by side.
3. On success, both sides open a p2panda group (a two-member session
   group via `p2panda-auth`) and append `session.opened` to the session
   record (section 2). The sharer's portal consent dialog is still to
   come: completing the handshake grants no screen access at all.

If the code has expired, the invitation is gone, or the session key
proof fails, the connection is dropped and the attempt is counted
against the cap.

The helper withdraws the invitation as soon as the sharer is connected, the
helper cancels, the code expires, or the cap is reached.

## 2. Session record schema

The session record is a p2panda group log: an append-only, hash-chained
sequence of signed events, one log per member. It is the audit trail — the
answer to "who did what to this machine" — and it survives the session.

Each side sends its new events to the other over the authenticated control
stream, as they happen. The receiver accepts only events that are signed by
the peer's identity from the handshake and that continue its log without a
gap; anything else ends the session. To end a session, each side sends its
last events and then `SessionEnd`, so both copies include how it ended. If the
connection breaks first, the copies can differ in the last events. (The code
can also sync a record over `p2panda-sync`; the app does not use that.)

### Event envelope

Every event:

```
{
  seq:       <u64, per-author sequence number>,
  author:    <ed25519 pubkey: helper_identity or sharer_identity>,
  session_id: <base32>,
  ts:        <unix ms, author's wall clock>,
  type:      <event type, see below>,
  payload:   <type-specific fields>,
  prev:      <BLAKE3 hash of the author's previous event, or null for seq 0>,
  sig:       <ed25519 signature over the canonical CBOR encoding of the above>
}
```

- `prev` hash-chaining makes silent deletion or reordering detectable
  by either side.
- Signatures make each event attributable to its author. They do not
  prove anything to a third party on their own: there is no third-party
  anchoring in v1, and either endpoint can withhold its copy of the
  log. See `security-model.md` for what the log does and does not
  guarantee.
- `ts` is the author's wall clock and is not trusted for ordering;
  `seq` and `prev` order events. Clock skew between the two machines
  is expected and harmless.

### Event types

| Type | Author | Payload |
|---|---|---|
| `code.issued` | helper | `session_id`, `expires_at` |
| `discovery.completed` | sharer | `session_id`, `relay_used` (bool) |
| `session.opened` | both | `session_id`, `helper_endpoint`, `sharer_endpoint` |
| `consent.view.requested` | helper | `session_id` |
| `consent.view.granted` | sharer | `session_id`, `portal_session` (opaque portal handle, not the token) |
| `consent.view.denied` | sharer | `session_id`, `reason` (optional free text, or `declined`) |
| `control.requested` | helper | `session_id` |
| `control.granted` | sharer | `session_id` |
| `control.denied` | sharer | `session_id` |
| `control.released` | either | `session_id`, `reason` (`helper_done`, `sharer_revoked`, `timeout`) |
| `chat.message` | either | `text` (encrypted with p2panda-encryption for the session group; see note) |
| `media.started` | sharer | `session_id`, `mode` (`view` or `control`) |
| `media.stopped` | sharer | `session_id`, `reason` |
| `session.ended` | either | `session_id`, `reason` (`sharer_ended`, `helper_ended`, `error`) |
| `session.revoked` | sharer | `session_id`, `reason` |

Notes:

- `chat.message` payloads are encrypted for the two-member session
  group (`p2panda-encryption`, HPKE with post-compromise security).
  The event envelope (type, author, seq) stays in the clear so the log
  stays auditable; message text does not.
- `portal_session` in `consent.view.granted` records that a portal
  session existed, never the restore token. Persisted portal tokens
  are out of v1 (see section 4).
- `session.revoked` is written by the sharer as the last event before
  teardown. If the sharer's machine crashes mid-revoke, the log may
  end at `session.ended` without a revoke event; the portal session
  and the connection are still closed by the teardown itself. The log
  is evidence, not the enforcement mechanism.

### Storage

- Each endpoint stores its own copy of the log in SQLite
  (`p2panda-store`), under the user's data directory, per session.
- The relay never stores the log. The log is synced peer-to-peer only.
- Retention: **30-day auto-prune default** plus a user-visible
  **"Delete local copy"** action per session (deleting your own copy
  never deletes the peer's copy).

## 3. Message flow

The full attended flow, end to end. Each step names the state the
daemon is in and what the user sees.

1. **Helper generates a code.** Helper app -> daemon: "new session".
   Daemon generates `session_id`, `session_key`, identity key, derives
   `topic`, publishes the invitation blob, starts the 10-minute
   expiry. State: `WAITING_FOR_SHARER`. Helper app shows the code
   and a countdown.
2. **Sharer enters the code.** Sharer app -> daemon: code. Daemon
   derives `topic` and `enc_key`, fetches and decrypts the invitation.
   Failure (wrong code, expired, no blob) shows "that code did not
   work" and counts against the attempt cap. State: `DISCOVERED`.
3. **Connection.** Sharer daemon opens the iroh connection and
   completes the session-key proof. Both sides open the p2panda group
   and append `session.opened`. State: `CONNECTED`, no screen access.
4. **Consent for view.** Helper requests view. Sharer sees the portal
   dialog ("Let this person see your screen?") plus the in-app
   identity line (helper endpoint, session id). Deny ends the session
   here with `consent.view.denied`. Grant opens the portal
   RemoteDesktop session and appends `consent.view.granted`.
   State: `VIEWING`.
5. **View-only.** Frames flow as direct H.264 over an iroh QUIC stream
   (see section 4). Chat is available. No input is accepted from the
   helper at all: the daemon's input path is closed until control is
   granted, not merely unused.
6. **Request control.** Helper asks. Sharer sees a second, distinct
   prompt ("Let this person control your mouse and keyboard?"). Deny
   leaves the session in `VIEWING` with `control.denied` logged.
   Grant opens the libei input path and appends `control.granted`.
   State: `CONTROLLING`.
7. **End or revoke.** Either side ends the session at any time. The
   sharer's end/revoke is a single action that: closes the portal
   session, drops the iroh connection, appends `session.revoked` (or
   `session.ended`), and verifies the portal session is actually
   closed. If verification fails, the daemon reports it loudly rather
   than silently succeeding. Control can also be released back to
   view-only without ending the session (`control.released`).

## 4. Explicitly NOT in v1

- **Unattended access.** No "connect without someone at the
  keyboard". Stored credentials and lock-screen bypass are a separate
  design review, not a later flag.
- **Media choice (v1 decision: Direct H.264 over iroh QUIC + CBOR input).**
  Direct frame streaming (PipeWire capture -> GStreamer H.264 with
  VA-API/NVENC and software fallback, plus bounded CBOR input frames)
  is chosen over IronRDP tunneling for v1 to avoid RDP's parser/protocol
  attack surface while clipboard and touch remain deferred on
  `tuna-desktop#358`. IronRDP remains a candidate for phase two when
  Windows/browser helper interop is added.
- **File transfer.** No file push/pull in v1.
- **Clipboard sync.** Blocked on tuna-desktop#358 (the portal exposes
  no clipboard methods today). Comes after #358 lands.
- **Touch and keysym input.** Return NotSupported in Tuna's
  compositor today (tuna-desktop#358). Pointer plus keyboard only.
- **Persisted portal tokens (`persist_mode` restore tokens).** Every
  session starts with a fresh consent dialog in v1.
- **Fleet management / privilege sets.** This is a helpdesk tool, not
  an ARD-style fleet tool. No silent access, no per-device agents.
- **Windows and macOS helper clients.** Linux to Linux first. A
  Windows helper is the obvious second phase, and corral's IronRDP
  web client is the shortcut to it.
- **Voice, annotation, multi-helper sessions, browser helper client.**
  Phase two at the earliest.
- **LAN-only mode.** Planned (never touches a relay), not in the
  first slice.

## Resolved open questions (MVP)

1. **Q1: attempt cap enforcement (#2).** The cap is **5 failed joins per
   topic** (`MAX_FAILED_ATTEMPTS_PER_TOPIC` in `pairing.rs`, tracked by
   `AttemptLimiter`). The helper listens, so it counts the peers that
   fail its session's proof: after 5 it ends the session and withdraws the
   invitation. The sharer dials, so it counts failed lookups and
   connections for the code that was typed. Neither trusts the other's
   count. The
   rendezvous does **not** rate-limit topic lookups: it sees only
   `topic` hashes, so it cannot tell a guess from a legitimate lookup
   without learning the topic, and a per-topic cap there would not stop
   an attacker spreading guesses across topics. Distributed guessing is
   bounded instead by the 40-bit code, the 10-minute expiry
   (`PAIRING_TTL_MS`), Argon2id on the blob, and the compositor portal
   dialog, which a guessed code cannot bypass. Any peer-IP rate limiting
   a rendezvous operator adds is best-effort and not relied on.
2. **Q2: Argon2id parameters (#2).** The code uses `m=64 MiB (65536
   KiB), t=3, p=4` (`Argon2Params::DEFAULT_MVP`), with a fallback of
   `m=32 MiB, t=3, p=2` (`LOW_SPEC_FALLBACK`) if the slowest shipped
   laptop exceeds 400 ms. **The slowest-hardware measurement is pending
   and tracked in #19**; these values are unmeasured defaults
   (target 150-300 ms) and will be updated here once measured.
   To measure, run on the slowest target hardware (or a VM/hardware
   run) and post the output on #19:
   `cargo run --release -p tuna-remote-protocol --example argon2_bench`.
   The `argon2-bench` workflow (manual dispatch) gives a CI-runner
   reference number; that number does not stand in for the slowest
   shipped laptop.
   **CI-runner reference** (report-only `argon2-bench` workflow on main,
   commit 3cc6eae, GitHub Actions run 52131787526, ubuntu-26.04
   GitHub-hosted runner, release build, 5 runs):

   | Params | min | median | max |
   |---|---|---|---|
   | `DEFAULT_MVP` (m=65536 KiB, t=3, p=4) | 96.3 ms | 98.5 ms | 99.0 ms |
   | `LOW_SPEC_FALLBACK` (m=32768 KiB, t=3, p=2) | 45.2 ms | 45.3 ms | 46.0 ms |

   This is a CI-runner number only. It does not stand in for the
   measurement on the slowest shipped laptop, and #19 stays open until
   that measurement is posted. `DEFAULT_MVP` keeps its place unless the
   slowest shipped laptop's median is over 400 ms, about 4x the
   CI-runner median.
   If the `DEFAULT_MVP` median is over 400 ms, a follow-up switches
   `DEFAULT_MVP` to `LOW_SPEC_FALLBACK` and updates these docs and the
   pinned test vectors.
3. **Endpoint key rotation (#4).** **Fresh iroh endpoint key per
   session.** A relay cannot link sessions by endpoint ID; it still sees
   IP addresses (`security-model.md` §3). The UI verifies identity via `session_id` + endpoint fingerprint.
4. **Media choice (#5).** **Direct H.264 over iroh QUIC streams +
   compact CBOR input stream** for v1 (avoids IronRDP attack surface
   while clipboard/touch are deferred on `tuna-desktop#358`).
5. **Log retention (#9).** **30-day auto-prune default** plus a
   per-session **"Delete local copy"** button (never touches the peer's
   copy).
6. **Q6: code alphabet and length (#2, #7).** **8-character Crockford
   base32 (`XXXX-XXXX`)** confirmed as the v1 choice (`PAIRING_CODE_LEN` = 8); QR code deferred post-MVP (primary
   flow is phone/chat support where screens aren't yet shared).
7. **Relay fallback order (#4).** **iroh raced direct + relay path**
   with `>= 2` default public relays (avoids symmetric-NAT stalls and
   single-relay SPOF), verified with `relay_used` telemetry.
   What is verified: with no direct path available (IP transports
   removed) two `SessionEndpoint`s connect through a local iroh relay and
   `relay_used` is `true` on both sides
   (`handshake_completes_over_local_relay_when_direct_unavailable`); with
   a direct path, the connection completes without a relay requirement.
   iroh dials via the relay first and upgrades to a direct path once hole
   punching succeeds, so the daemon never needs to prefer the relay
   itself. **Not verified:** real symmetric-NAT behaviour and
   public-relay behaviour (no such network in CI); `relay_used` is
   sampled once, right after authentication, so a later upgrade to a
   direct path is not tracked.
