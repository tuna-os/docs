---
sidebar_position: 4
title: "Passkey sign-in at login and unlock"
---

**Status: proposed design; only [slices 1 to 4](#implementation-slices) are
implemented: the `tuna-auth-passkey` crate, the passkey in the offline record,
the `tuna-idfido` helper, and the conversation driver with the broker's
enrolment and unlock. The helper's CTAP backend is behind the non-default cargo
feature `ctap` and has not been run against a real key. The units, udev rule and
SELinux domain in `dist/` are not installed by anything, and the domain has
never run with a real helper or key. Not enabled in any image.** For
[#113](https://github.com/tuna-os/tuna-auth/issues/113). Passkeys for apps and
browsers are a separate matter ([passkeys.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/passkeys.md)).

## Scope

A passkey here is a **local factor**: a credential on a CTAP2 security key that
`tuna-idbroker` enrols after an online sign-in and verifies itself, like the
[local password](https://github.com/tuna-os/tuna-auth/blob/main/docs/offline-policy.md#local-password-unlock-in-the-broker).

- Not the provider's passkey. The device flow already lets a person use one in
  the browser of another device, and the broker sees only the tokens.
- Version 1: one USB key per user, with a client PIN set on the key. No NFC,
  Bluetooth, phone (hybrid) or TPM platform authenticator. The last can follow
  [libwebauthn#4](https://github.com/linux-credentials/libwebauthn/issues/4).
- `gdm-switchable-auth` only. `sudo`, `login` and ssh are unchanged, and SSSD's
  passkeys stay SSSD's.

## When it is accepted

A provider opts in with `offline_passkey = true`, which needs `hsm_type`
([offline-policy.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/offline-policy.md)); the default is off. The offline policy
applies unchanged: `offline_max_days`, invalidation on a refused account, and
no success for a disabled one.

- **Only beside a local password.** A passkey is enrolled, and offered, only
  when the user's record also has a password. A key can be forgotten, lost,
  reset or short of PIN attempts, and at an unlock with something enrolled no
  web login is offered, so a passkey alone could strand a person outside their
  own session. Who skips the password gets no passkey. `offline_max_days` and,
  with `tpm`, a PCR 7 change stop both factors, as they stop the password
  today.
- **Unlock:** offered without any network traffic, together with the password:
  the passkey first when its key is connected and can be tried
  ([PIN attempts](#pin-attempts)), otherwise the password first.
- **Login at the greeter:** only while the provider is unreachable; otherwise
  sign-in is online. Offline greeter login offers only the local password so far,
  and comes after it. A passkey login yields no password, so it unlocks no
  password-protected keyring.

## Components

| Piece | Does |
|---|---|
| `tuna-idfido` (new helper) | Talks CTAP to the key: probe for a credential, make one, get an assertion. Decides nothing. |
| `tuna-auth-passkey` (new crate) | Pure: parses authenticator data and the COSE key, verifies assertions. Fuzzed. |
| `tuna-idbroker` | Challenge, policy, verification. |
| `tuna-auth-offline` | The passkey in the stored record, its counter and limiter. |
| `tuna-auth-conversation` | Offers `passkey`, and checks the factor the person chose. |
| `pam_tuna`, `tuna-auth-proto` | Unchanged: the `authSelection` JSON passes through. |

The broker has `PrivateDevices=yes` and parses network input, so it gets no
`hidraw` access. The helper is socket-activated, one process per connection,
under its own user, and accepts only the broker's UID (`SO_PEERCRED`), over a
bounded framed protocol. Its unit has `PrivateNetwork=yes`,
`DevicePolicy=closed` and `DeviceAllow=char-hidraw rw`. That class includes
keyboards, so file permissions do the narrowing: a udev rule gives the helper's
group only devices with `ID_FIDO_TOKEN`. It needs its own SELinux domain.

## The greeter's prompt

`tuna-auth-selection` already builds and parses the `passkey` mechanism. In
gnome-shell 51.2 (`authServicesSSSDSwitchable.js`):

- `keyConnected: false` shows `initInstruction`. Inserting or removing a key
  restarts the transaction, so the broker probes once per transaction.
- Otherwise it asks `pinPrompt`, warns when `pinAttempts` is 3 or less, and
  after sending the PIN shows `touchInstruction`.
- `pinRequest` is not read, so keys with built-in verification get a PIN prompt
  too.

The broker sends `kerberos: false` and an empty `cryptoChallenge`, and ignores
what comes back in those fields.

Cancel ends the whole transaction, at the PIN prompt and during the touch. So
does inserting or removing a key once a `passkey` mechanism has been offered.
While the broker waits for the helper, at unlock and at enrolment alike, it
watches the shim. When the shim hangs up, the broker closes the helper
connection, and the helper must then send `CTAPHID_CANCEL` and exit.

gnome-shell takes a PAM message that comes before the first mechanism list as
a sign to fall back to its old password flow. The broker therefore sends the
messages below only after the list.

## Enrolment

1. Only after an online sign-in at the greeter that the provider's rules admit,
   as the last step, after the local password one, when the record has a
   password, a key is connected and no passkey is enrolled.
2. The broker probes the key first. If it has no PIN, is blocked or has 3 or
   fewer [PIN attempts](#pin-attempts) left, or if more than one key is
   connected, no `passkey` mechanism is sent: an info message says why and, for
   the attempts, how to restore them after signing in, and the login succeeds. A
   failed probe is only logged. Otherwise a `passkey` prompt asks for the key's
   PIN (empty skips), then for a touch. Its text says that Cancel ends the
   sign-in.
3. `makeCredential`: RP ID `tuna-auth.invalid` (no web origin can claim it),
   ES256 or EdDSA, non-discoverable, a random user handle.
4. The broker requires the RP ID hash and the UP and UV flags, and stores the
   credential ID, public key and signature counter under the `(issuer, sub)`
   UID. Attestation is not verified: the online sign-in vouches for the key.

After the prompt, an empty PIN, a wrong PIN, a touch that times out, a helper
failure, a credential the broker rejects or a failure to store it leaves the
login successful, with a message for all but the first. If the helper finds 3 or
fewer attempts left once the PIN is typed, it does not try it; the message is
the one above. A wrong PIN is not asked for again until the next sign-in.
Enrolment has no passkey in the record yet, so it neither consults nor counts in
the passkey's limiter.

**Cancel and key removal do not.** Enrolment runs inside the login transaction,
before the verdict, so Cancel at either prompt, or inserting or removing a key
at any time after the passkey prompt is sent, ends the login. No session is
recorded and the person has to do web login again. What was already stored
stays: the password, and the passkey too if the key had answered. This is
accepted for version 1, as the broker has no other place to enrol from.

As with the password, no sign-in replaces an enrolment. After a lost or reset
key the person unlocks with the password, and an administrator removes the
user's record, which removes the password too. Choosing per factor is left to
the slice that adds password change.

## Assertion verification

The broker first asks the passkey's limiter (`tuna-auth-lockout`), and tries
nothing while it says wait or locked. A wrong PIN or a bad assertion counts
there, and a success clears it.

The broker draws a new 32-byte random challenge for every attempt and sends it
to the helper, whose library sends SHA-256 of it as `clientDataHash`, with the
one stored credential ID, the PIN and user verification required. The broker succeeds only if all hold:

1. The credential ID is the stored one.
2. `rpIdHash` is SHA-256 of `tuna-auth.invalid`, and UP and UV are set.
3. The signature over `authenticatorData || SHA-256(challenge)` verifies with
   the stored key and its stored algorithm (`ring`).
4. If the stored or returned counter is not zero, the returned one is greater.
   Otherwise it refuses and logs a possible clone.

The counter is compared and the new one written under the store's lock,
against the value stored at that moment, before success is reported.

These verdicts are for signing in with a passkey. At [enrolment](#enrolment) no
result from the key or the helper changes the verdict.

| Result | Verdict |
|---|---|
| Wrong PIN, bad assertion, counter not greater, limiter wait | `AuthErr` |
| No helper, key gone or busy, touch timed out, replug needed | `AuthErr` |
| PIN-attempt floor, blocked key, limiter locked | `MaxTries` |

Policy results (disabled account, `offline_max_days`) map as for the password
([offline-policy.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/offline-policy.md#what-the-broker-calls)).

## PIN attempts

A key blocks itself after 8 wrong PINs in total, and only a reset, which
destroys all its credentials, recovers it. The broker **never tries a PIN when
3 or fewer remain** (`pinRetries`), at unlock or at enrolment.

- **One at a time.** Helper processes run side by side, so the helper takes an
  exclusive lock, shared by all of them, before it reads `pinRetries` and holds
  it until the PIN has been tried. It does not wait for the lock: a second
  attempt fails as busy. Other programs using the key are not covered.
- **At unlock, found while probing:** the passkey mechanism is sent with
  `keyConnected: false`, so that no PIN is asked for, and its `initInstruction`
  says that the key has too few PIN attempts left, to use the password, and how
  to restore them. The password comes first. A blocked key (no attempts left) is
  sent the same way, but its text says to use the password, that only a reset
  recovers the key and that an administrator must then remove the enrolment.
  With more than one key connected, the text says to remove all but one.
- **At unlock, found after the PIN was typed** (the count fell since the
  probe): the broker shows the floor text, or the blocked text for a blocked
  key, as an error and answers `MaxTries`.
- **At enrolment:** nothing is tried and the login succeeds
  ([Enrolment](#enrolment)).
- **Recovery:** a correct PIN restores the count. The person signs in or
  unlocks with the password and enters the PIN in another program that checks
  it, for example by changing it with libfido2's `fido2-token -C <device>` or
  in a browser's security-key settings. An existing enrolment stays. A reset
  destroys the credential, and an administrator then has to remove the record.

After 3 wrong PINs in a row the key also refuses until it is removed and
reinserted; the broker says so. At enrolment the message says to do that after
the sign-in has finished, as removing the key before then ends it. PINs are
held as `Secret` and wiped, and never stored.

## Offline use and storage

Nothing above needs a network. The offline record gets version 2, which adds a
passkey blob (credential ID, public key, algorithm), the counter and a limiter.
The blob is sealed by the `hsm_type` sealer. Invalidation removes it with the
other factors, and the longest accepted record grows to fit it.

- **Upgrade:** the new broker must read version 1 records and keep their
  password, last online check and limiters. Today any other version is
  `UnknownVersion`, and the next online check replaces such a record with one
  without factors, so merely changing the number would lose every password.
- **Downgrade** (an image rollback keeps `/var`): a record is written as
  version 2 only while it holds a passkey, and as version 1 otherwise. An older
  broker therefore reads everyone else's. To it a version 2 record is damaged:
  unlock answers `AuthInfoUnavail`, and the next online check replaces the
  record, so the password and passkey are enrolled again.

As for the
password, this does not stop someone who can write the state directory and use
the soft key or TPM, and the counter and limiter are not authenticated. With
`tpm`, a PCR 7 change makes the enrolment unusable.

## Dependencies and licences

Versions and licences as published on 2026-12-25.

| Dependency | Where | Licence |
|---|---|---|
| `ctap-hid-fido2` 3.6.1 | helper only | MIT |
| `hidapi` 2.6.7; its vendored C library, built static | helper only | MIT; BSD-3-Clause (one of its three) |
| `libudev` (systemd), linked dynamically | helper only | LGPL-2.1-or-later |
| `ciborium` 0.2.2 | parser crate | Apache-2.0 |
| `ring` (already used) | broker | Apache-2.0 AND ISC |

The crate licences in this tree are in `deny.toml`'s allowlist or offer one that
is, and there is no OpenSSL. `cargo deny` does not see C code, so the reviewer
checks `hidapi`'s. Building needs `libudev-dev`.

Not chosen:

| Candidate | Why not |
|---|---|
| `fido2-rs` / `libfido2` (the C library is BSD-2-Clause) | Pulls in OpenSSL, which `deny.toml` bans. |
| `libwebauthn` (LGPL-2.1-or-later) | Licence not in the allowlist; adds libdbus and Tokio. |
| `authenticator` (MPL-2.0) | Adds NSS or a second crypto backend. |
| `webauthn-rs-core` (MPL-2.0) | A web relying party, far more than four checks. |
| `pam-u2f` | Runs in the root process and skips the broker's policy. |

## Security review points

This changes the broker's authentication path, so it reopens the
[review gate](https://github.com/tuna-os/tuna-auth/blob/main/SECURITY.md#review-gate).

- [ ] Verification is in the broker. A compromised helper sees PINs and can
      deny service, but cannot fake a success at unlock. At enrolment it can
      substitute its own public key, which is a lasting backdoor.
- [ ] Every success needs a fresh challenge, the stored credential, UP and UV.
- [ ] The helper's device access reaches no keyboard or other non-FIDO device.
- [ ] A malicious USB device is untrusted input. `ctap-hid-fido2` indexes into
      authenticator data in places; a panic must end only the helper. Audit
      that crate before adopting it.
- [ ] `ctap-hid-fido2` does not check the channel ID of a reply. Another local
      program using the key at the same time can corrupt a reply, including the
      `pinRetries` count that the PIN floor relies on.
- [ ] Other local programs with access to the key can ask it for assertions for
      any RP ID; they still need the PIN and a touch, and cannot answer the
      broker's challenge.
- [ ] Whoever completes the online sign-in enrols the key.
- [ ] A stolen key needs its PIN. A person at the lock screen cannot block the
      key; reaching the floor leaves the owner the password.
- [ ] No PIN or challenge is logged; the parser and both decoders are fuzzed.

## Implementation slices

1. **Implemented.** `tuna-auth-passkey` with software-generated test vectors and
   a fuzz target.
2. **Implemented**. Record version 2, store and
   `OfflineAuth` calls. Tests: a version 1 record
   loads with its password and limiter state, and a record without a passkey
   is still written as version 1.
3. **Implemented**, unverified with hardware. `tuna-idfido`, its units, udev
   rule and SELinux domain: the units (`dist/systemd/tuna-idfido.socket` and
   `tuna-idfido@.service`), the udev rule (`dist/udev/71-tuna-idfido.rules`),
   the domain (`dist/selinux/tuna-auth.cil`), the protocol and a fuzz target
   for its decoders, the PIN-attempt rules and lock, the server, tested against
   a fake key, and the CTAP backend (feature `ctap`), over `ctap-hid-fido2`
   ([audit](https://github.com/tuna-os/tuna-auth/blob/main/docs/reviews/2026-12-25-ctap-hid-fido2-3.6.1.md)). Its tests cover what
   needs no key: the requests it builds, the key's status codes, the PIN
   minimum of 4 code points and cancelling. The PIN lock is
   `/run/tuna-idfido-lock/pin.lock`. Remaining: a run against real keys and
   GDM. Until then the units, the udev rule and the SELinux domain are
   unverified.
4. **Implemented.** Conversation driver, broker enrolment and unlock, tested in
   CI against the helper's server with a fake key. With the floor found by the
   enrolment probe no `passkey` mechanism is sent, with it found after the PIN
   was typed the PIN is not tried, and both show the message and end in
   `Success`.
5. Greeter login, on top of offline greeter login.

Before slice 4 ships, check by hand with real keys and GDM: the second prompt at
enrolment, Cancel at the PIN prompt and during the touch, key removal, and the
message and recovery at the PIN-attempt floor, including whether the greeter
shows an enrolment message long enough to be read before the session starts.
