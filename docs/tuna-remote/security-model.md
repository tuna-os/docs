---
sidebar_position: 7
title: "Security model"
---

Status: sketch, written before any protocol code, as it should be.
Companion document: `protocol-sketch.md` (pairing derivation, session
record schema, message flow). This document states the threat model
that sketch is judged against.

## 1. What this tool is, security-wise

Tuna Remote opens a remote-control channel into a person's machine, to
a stranger, over the internet. That is the most attacked surface a
desktop ships. RustDesk's history (two unauthenticated remote-code
execution CVEs in three years) is the cautionary tale for this whole
category. Everything in this document follows from that fact.

The design rule that matters most: **no single component's failure
grants control.** The pairing code, the relay, the p2panda group, and
the portal dialog are each one layer. Control requires all of them to
agree, and the portal dialog on the sharer's machine — owned by the
compositor, not by this tool — is the real gate.

## 2. Threat model

### Actors

- **Sharer:** the person being helped. Trusted with their own machine.
  Not assumed to be technical. Must be able to understand what they
  are consenting to, and to stop it.
- **Helper:** the person giving help. Semi-trusted: the sharer chose
  them, but they are a remote party with (after consent) input access.
  A malicious or compromised helper is in scope.
- **Relay operator:** whoever runs the iroh relay the session uses.
  In v1 that is iroh's public relays (see section 3). Assumed
  honest-but-curious: it may observe, it may log, it must not be able
  to read content or impersonate a peer.
- **Network attacker:** can observe and modify traffic on any network
  segment, can run their own endpoints, can guess pairing codes. Cannot
  break TLS, QUIC, Ed25519, BLAKE3, or Argon2id.
- **Local attacker:** another user or process on either machine. Out
  of scope for v1 beyond the normal OS boundaries (the daemon runs as
  the user, session keys live in the user's keyring or memory, never
  on disk in the clear — see section 5).

### What a malicious helper can do

After the sharer grants control, a malicious helper has the sharer's
mouse and keyboard. That is the point of the tool, and it cannot be
designed away. What the design must bound:

- The helper gets **nothing before consent**: no screen, no input, no
  file access, no terminal. The handshake alone grants zero access.
- The helper gets **view before control**, and control only after a
  second, distinct prompt. A bug or confusion in one step must not
  silently grant the next.
- The helper's access **ends completely** on revoke: portal session
  closed, connection dropped, keys discarded. A revoke that leaves a
  stale portal session open is the worst bug this project can ship
  (see section 4).
- The helper cannot escalate to unattended access: there is no stored
  credential, no restore token, no way to reconnect after the session
  ends. Unattended access is explicitly out of v1.

### What a malicious sharer can do

A malicious sharer can show the helper a fake screen, waste their
time, or send abusive chat. They cannot gain access to the helper's
machine: the connection is one-directional for screen and input, and
the helper never grants the sharer any permission. The helper's client
must still treat all frames and chat content as untrusted input (no
parsing of attacker-controlled data without bounds — the frame decoder
and chat renderer are attack surface).

### What a code-guesser can do

The pairing code is 40 bits with a 10-minute expiry (see
`protocol-sketch.md`). An attacker who guesses the code within its
window can fetch the invitation blob and attempt the handshake. What
stops that from mattering:

- The attempt cap, which each side keeps for itself, and the short expiry.
- Even a successful handshake grants **no access**: the portal consent
  dialog still stands between the attacker and the screen, and it
  shows the session identity. The sharer sees "someone wants to see
  your screen" and can deny it. The code alone must never grant
  control, and the UI must never present a guessed-code connection as
  if it were the expected helper — the session id and endpoint are
  shown so the sharer can compare them with what their helper told
  them out of band.
- The audit log records the attempt (`discovery.completed`,
  `session.opened`, `consent.view.denied`), so a guessing campaign
  leaves evidence on the target machine.

**Guessing offline.** Peers in the discovery network, bootstrap nodes above
all, see salted hashes of the topic and can test guesses without talking to
either computer, so no attempt cap applies to them. Each guess costs one
Argon2id run, because the topic is derived from its output (see
`protocol-sketch.md`, section 1). Trying a useful share of 2^40 codes within
ten minutes is out of reach at that cost.

Resolved policy (#2): both daemons cap failed joins at **5 per code**,
the helper for peers that connect to it and the sharer for the code that
was typed, paired with rendezvous peer-IP rate limiting where available. Because p2panda-discovery PSI hides the
topic from the rendezvous, per-topic rendezvous counters are not relied
upon; the compositor portal consent dialog remains the hard gate.

**Rendezvous peer-IP rate limiting (Q1).** The live backend
(`P2pandaNetRendezvous`, over `p2panda-net` gossip) has no central
rendezvous server, so it cannot enforce a peer-IP limit itself:
bootstrap peers and gossip neighbours see only the hashed overlay id
and encrypted blobs, never the pairing topic itself, and cannot count guesses
per topic. Limits that do apply: (a) the joining daemon's local
5-failure cap and cooldown per topic, (b) the listening daemon's cap on
failed joins, and (c) any per-source-IP connection limits an operator
configures on a bootstrap peer or relay they run. (c) is best-effort
and keyed on the connecting IP only, since the topic is hidden. A
guesser who rotates IPs is bounded by the 10-minute code lifetime, the
Argon2id cost, and the consent dialog, not by the rendezvous.

**Bootstrap peers (decision).** The project runs no public bootstrap
host yet, so `DEFAULT_BOOTSTRAP_PEERS` is empty until one is deployed.
Peers find each other through bootstrap peers that operators configure via
`TUNA_REMOTE_BOOTSTRAP` (see [internet-pairing.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/internet-pairing.md)).
The rendezvous nodes and the session endpoints both use the public iroh
relays. A bootstrap peer sees the node IDs, IP addresses and relay URLs of the
nodes that contact it, and passes that address information on to others.
Its operator can deny service but cannot join a session; see
[bootstrap-node.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/bootstrap-node.md). With no peer set, live mode refuses to
start and says why, instead of rejecting every code. If a bootstrap peer is
given by a relay URL instead of an IP address, the operator of that relay also
sees which nodes contact the bootstrap peer.

### What the relay can do

Section 3 covers this in full. Short version: the relay can observe
metadata and deny service. It cannot read content, impersonate a peer,
or grant itself access.

## 3. Relay trust: iroh public relays first

Decision (James, 2026-12-12): the first release uses iroh's public
relays. A Tuna-hosted relay is deferred. This section is written
against that decision.

### What the relay sees

- Both endpoints' public keys (endpoint IDs), their IP addresses, and that
  they connected, when, for how long, and how much data flowed.
- The **rendezvous node** of an app that is pairing. This is a second
  endpoint, separate from the session endpoint. It registers with a relay
  because two computers behind different routers cannot find each other
  otherwise (#18). The relay sees its node ID, its IP address, how long it
  is online, and which node IDs it exchanges relayed traffic with,
  including the bootstrap peer.
- **Nothing before the user starts pairing.** Opening the app contacts
  neither a relay nor a bootstrap peer nor the lookup service below. The
  helper's node runs from the moment a code is issued until the sharer is
  connected, or the code is cancelled or expires. The sharer's runs while an
  entered code is looked up, at most 20 seconds. The session endpoint takes
  over from there and closes with the session. The test
  `live_mode_contacts_nobody_until_the_user_starts_pairing` checks this with
  the wiring that the app uses in live mode.
- It does **not** see: screen content, input, chat text, the pairing
  code, the pairing topic, or the session key. All session content is
  QUIC-encrypted end to end; the relay forwards encrypted datagrams.
- It does **not** see the discovery topic: p2panda confidential
  discovery (PSI) hides the topic from the rendezvous node, and the relay
  carries that exchange only as encrypted QUIC.

**The n0 address lookup sees something too.** The session endpoint uses
iroh's `N0` preset, which publishes the endpoint ID with its relay URL to
n0's lookup service (DNS and pkarr), and the sharer looks the helper's ID up
there. The operator, the same as for the relays, sees which IP address
publishes and which one looks up each session endpoint ID. Anyone who
knows an endpoint ID can look up its relay. The rendezvous node does not
use this service.

### What that means

- **Metadata leaks to the relay operator.** iroh's public relays learn
  that two endpoint IDs held a session, and when. Endpoint IDs are
  public keys; if they are stable per device, sessions are correlatable
  across time. **Policy (Q3 resolved):** generate a fresh iroh endpoint
  key per session, and the UI verifies `session_id` + endpoint fingerprint
  out of band.
- **What the fresh keys do not hide.** The relay operator can still link
  sessions by IP address. The rendezvous node's key is new for every issued code
  and every lookup, unless two of them overlap. The relay
  can still match a rendezvous node to a session endpoint by IP and time.
- **Denial of service.** A relay can refuse to forward. Mitigation:
  direct connection first (hole punching), relay only as fallback,
  and more than one relay in the default set so no single relay is a
  single point of failure.
- **No trust in the relay for security.** Nothing about session
  safety depends on the relay behaving well. If the relay is malicious
  it can drop traffic or log metadata; it cannot inject frames, forge
  consent, or read the audit log, because none of that is visible to
  it and all of it is authenticated end to end.
- **Plain-language statement required.** The app must say, in words a
  non-technical user understands, that a relay operated by someone
  else carries their session when a direct connection fails, and what
  that relay can see. This is not fine print; it is part of the
  consent surface (written with Tuna's no-jargon copy rules; see
  `tuna_remote_protocol::RELAY_CONSENT_NOTICE`).
- **LAN-only mode (planned, not v1).** A mode that never touches a
  relay, for users who do not want any third party involved. Its
  absence in v1 must be stated in the UI, not discovered by users.

### Fallback order (Q7), what is verified

The daemon does not choose between direct and relay: iroh dials through
the relay immediately and switches to a direct path when hole punching
succeeds. The daemon therefore never prefers the relay. Verified in
`transport.rs` tests: with no direct path, a session completes through a
local relay and `relay_used` is `true` on both peers. Not verified: true
symmetric-NAT behaviour and the public relays themselves; these need a
real network and are left to field telemetry (`relay_used`).

The rendezvous node is covered by `scripts/isolated-pairing.sh`, which CI
runs: with the helper and sharer on separate networks, pairing fails without
a relay on that node and succeeds with one.

### When a Tuna-hosted relay makes sense

If sessions need it: abuse handling (a Tuna relay can rate-limit and
block abusive endpoints; a public relay answers to its own operator),
metadata policy (Tuna would be the operator, with a published
statement), and reliability (no dependency on a third party's free
infrastructure). Revisit when there is real usage to judge by, not
before.

## 4. Consent and revocation enforcement points

Consent is enforced in **three independent places**. All three must
agree for control to happen; any one of them refusing stops it.

1. **The portal dialog (compositor-owned).** The xdg-desktop-portal
   `RemoteDesktop` session is created only after the user approves in
   the compositor's dialog. This is the real security boundary: it is
   not code this project controls, and it cannot be bypassed by a bug
   in this project. The daemon requests a fresh portal session per
   support session; no restore tokens in v1.
2. **The session group (p2panda-auth).** Control is a group
   membership/permission: the helper is a member with `view`, and
   control is a permission granted by the sharer as a group operation,
   recorded in the session log. Removing the permission removes the
   capability at the protocol layer.
3. **The daemon state machine.** The daemon has explicit states
   (`CONNECTED`, `VIEWING`, `CONTROLLING`) and the input path
   (libei) is closed — not merely unused — until the state is
   `CONTROLLING`. A message asking for input in any other state is
   dropped and counted, never queued. The log gets a line for the 1st, 2nd,
   4th, 8th and so on, so a helper cannot fill the disk with it.

The helper is untrusted even with control. The sharer's side checks every
event: a position must be on the shared screen or window, a button must be a
mouse button, a key must be a keyboard key, and scrolling has a limit. Events
of a kind that the user did not allow in the portal dialog are refused. An
event that cannot be delivered is an error or a counted drop, never a silent
success. When control ends, keys and buttons that the helper still holds are
released.

Control reaches further than the picture. If the user shares one window, the
pointer is mapped to that window, but the keyboard goes to whatever has the
focus on the desktop.

### Revocation

If the desktop ends the session by itself, for example when the user stops
sharing from the system menu, the app revokes at once and tells the helper.

Ending or revoking a session is a single user action that must:

1. Close the portal session.
2. Drop the iroh connection.
3. Append `session.revoked` (or `session.ended`) to the session log.
4. Discard the session key and the per-session identity key.
5. **Verify step 1 actually happened** — query the portal session
   state and confirm it is gone. Only the portal's answer that the
   session does not exist counts; no answer, or a portal that has
   restarted since, is a failure. If control was open, the desktop must
   also have closed the input connection. If verification fails, the daemon
   reports it loudly (visible error, log entry) rather than silently
   succeeding. A revoke that leaves a stale portal session open is
   the worst bug this project can ship, and the e2e tests must
   exercise the revoke path as hard as the connect path, including
   the failure case (kill the daemon mid-revoke and confirm nothing
   survives — the portal session is owned by the compositor session,
   so it must die with the user's session, but this must be verified,
   not assumed).

## 5. Audit log guarantees and limits

The session record (`protocol-sketch.md`, section 2) is a signed,
hash-chained, append-only log on each endpoint. What it guarantees:

- **Tamper-evidence locally.** Deleting or reordering events in your
  own copy is detectable by comparing against the peer's copy
  (hash chain + signatures). Either side can prove what the other
  side's log claims.
- **Attribution.** Each event is signed by its author's per-session
  Ed25519 key, so an event is attributable to helper or sharer.

What it does **not** guarantee:

- **No third-party non-repudiation.** There is no third-party
  anchoring in v1. Either endpoint can withhold its copy of the log,
  and a party can claim their copy was lost. The log is evidence
  between the two participants, not a court exhibit.
- **No protection against a compromised endpoint.** If the sharer's
  machine is compromised, the attacker can write to the log as the
  sharer. The log records what the machine did; it cannot vouch for
  the machine.
- **Retention is a liability too.** The log records that a support
  session happened, when, and what permissions were granted. Keep it
  on the two endpoints, never on the relay. **Policy (Q5 resolved):**
  30-day auto-prune default plus a per-session "Delete local copy"
  action (deleting your own copy never deletes the peer's).

## 6. Wayland and portal constraints inherited from GNOME

Tuna Remote builds on the portal and inherits its limits. These are
not this project's bugs to fix, but they shape the MVP and must be
stated in the UI rather than failing mysteriously:

- **Locked screen blocks screencast entirely.** A helper cannot reach
  a locked machine in the attended flow. The UI says so; the daemon
  does not retry silently.
- **Touch and keysym input return NotSupported** in Tuna's compositor
  today, and `RemoteDesktop.Session` implements no clipboard methods
  (tuna-desktop#358, open). MVP is pointer plus keyboard plus view.
  Clipboard and touch come after #358 lands. The helper UI must not
  offer controls that cannot work.
- **The daemon runs inside the Flatpak sandbox (2026-12-12 decision).**
  Rather than shipping a separate systemd user service, the daemon runs
  as an in-process Tokio runtime owned by the GTK4/libadwaita app
  inside the Flathub Flatpak sandbox. All desktop capture and input go
  exclusively through `xdg-desktop-portal` (`RemoteDesktop` /
  `ScreenCast`) and portal-issued PipeWire / `libei` file descriptors;
  there is no direct host D-Bus, PipeWire, or `uinput` access. This
  guarantees clean teardown when the app exits or is killed.
- **Tuna Desktop & GNOME integration.** On GNOME and `tuna-desktop`,
  Tuna Remote integrates with `org.freedesktop.portal.Inhibit`,
  desktop notifications, and GNOME/libadwaita portal capability checks
  (surfacing honest UI notices for `tuna-desktop#358` limits). Support
  for other Wayland desktops with `xdg-desktop-portal` works through
  the same portal path without requiring Tuna-specific extensions.
- **The portal dialog is the consent surface users already know.**
  Its wording on the Tuna desktop must read well; that is a
  tuna-desktop integration task, not a protocol task.

## 7. Dependency risk

- **p2panda is pre-1.0** (v0.8.3, three-person team, ~2,450 total
  crate downloads). Pin exact versions, audit each upgrade, and keep
  p2panda behind the `tuna-remote-protocol` crate so swapping it out
  is a contained change. iroh is the stable half of the stack;
  p2panda is the experimental half. If p2panda stalls, the fallback
  is iroh plus a small hand-rolled signaling protocol — a real
  fallback, not a rewrite.
- **Security review before the first public release, not after.**
  Budget it as a release gate. Remote desktop is the most attacked
  surface a desktop ships; a review after release is a postmortem.
- **Supply chain.** Dependencies (`p2panda-*` pinned at `0.8.3`, `iroh`
  `1.7.0`, GStreamer/GTK4 bindings) are audited with `cargo audit` and
  `cargo deny` in CI. IronRDP is not included in v1 (Q4 chose direct
  H.264 over iroh QUIC).

## 8. Out of scope for this document

Unattended access, fleet management, file transfer, voice,
multi-helper sessions, and the Windows/macOS helper clients are out
of v1 and therefore out of this threat model. Each of them changes
the model (stored credentials, lock-screen bypass, per-device agents)
and needs its own design review when it is proposed — not a flag
flipped on this one.
