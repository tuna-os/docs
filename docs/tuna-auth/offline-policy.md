---
sidebar_position: 3
title: "Offline authentication policy"
---

**Status: decided, opt-in only.** tuna-auth is enabled in no TunaOS image
until the external security review in
[tuna-os/tuna-desktop#1695](https://github.com/tuna-os/tuna-desktop/issues/1695)
passes. This policy, and the layer the broker calls to apply it, are
implemented in `crates/tuna-auth-offline`. `tuna-idbroker` uses it for providers
with `hsm_type = "soft"` or `"tpm"` (the latter needs the `tpm` build feature):
unlocking the screen with a local password, with `"tpm"` also with a PIN, and
signing in at the greeter with the local password while the provider is
unreachable.

## Decisions

- The default `offline_max_days` is **14 days**. An offline cache may be used
  only when its last successful online verification is no older than that
  limit. The exact expiry boundary is allowed; future timestamps and expired
  entries are denied.
- When the provider is reachable and reports the account active, authenticate
  online. When it reports the account disabled or deleted, deny access and
  invalidate the cached verifier, regardless of its age. This is the
  always-on `force_access_check_with_provider` policy.
- When the provider is unreachable, allow the offline verifier only while its
  cache entry remains within `offline_max_days`; otherwise deny.
- The TPM-backed sealer binds to PCR 7 (Secure Boot state), matching Ohio's
  disk-unlock policy. The opt-in `tpm` feature in `crates/tuna-auth-offline`
  uses `tss-esapi` and is off by default. It seals in two ways:
  - The local password verifier (`seal`) uses a `PolicyPCR` policy without an
    authorization value. The TPM does not rate-limit it.
  - The PIN verifier (`seal_with_pin`) uses `PolicyPCR` plus
    `PolicyAuthValue`, with the PIN as the object's authorization value and
    `noDA` clear. The TPM counts wrong PINs and refuses every PIN during its
    dictionary-attack lockout. How many failures it allows, and how fast it
    forgets them, are the TPM's own settings; a correct PIN does not reset the
    count.
- A PIN lockout does not block the local password: the parent key is `noDA`.
- `pin_allowed()` stays false: it describes a sealer's plain `seal`, which
  never limits guesses in hardware. `OfflineSealer::supports_pin()` is what
  permits a PIN. It is true only for the TPM, where `OfflineRecord` enrols and
  checks PINs through the PIN-bound calls. The software (`soft`) sealer never
  provides hardware lockout.
- The ignored TPM tests cover sealing/unsealing, tampering, PCR 7 policy
  rejection, wrong PINs and lockout. They extend PCR 7 and leave the TPM
  locked out, so they refuse to run against anything but swtpm, and need a
  fresh one each time. CI starts swtpm and runs them. To run them by hand:
  `TUNA_AUTH_TPM_TCTI=swtpm:host=localhost,port=2321 cargo test -p tuna-auth-offline --features tpm -- --ignored --test-threads=1`.

## The layer for the broker

`crates/tuna-auth-offline/src/record.rs` has no file I/O and reads no clock:

- `OfflineSealer` is chosen by `hsm_type`: exactly `soft` or `tpm`. `tpm`
  without a reachable TPM, or in a build without the feature, is an error. It
  never falls back to `soft`.
- `OfflineRecord` holds one user's last online check, sealed password and PIN
  verifiers, and one limiter per factor. It encodes to and from bytes.
- `check_password` and `check_pin` apply the policy above (with the
  configured `offline_max_days`), then the limiter, and only then unseal and
  verify. A TPM error or damaged blob is "unavailable": neither a success nor
  a counted guess.

The sealed blobs are authenticated, but the record's timestamp and limiter
counters are **not**. Whoever can write the stored record can extend the
offline period or clear a lockout, so it must live in the broker's private
state directory. It must be stored after every check, before the outcome is
reported; the store below does both.

## The store

`OfflineStore` (`crates/tuna-auth-offline/src/store.rs`) keeps the records on
disk, so that wrong guesses, lockouts and invalidation survive a restart. The
broker reaches it through `OfflineAuth`, below.

- The directory must already exist and be private to the broker (0700). A
  symlink, or any access for group or others, is refused. The store never
  creates the directory or changes its mode. With systemd's `DynamicUser=`,
  `/var/lib/<name>` is a symlink, so the broker would have to pass the
  resolved path.
- Each user has one file, `<uid>.offline`. A file that is a symlink, not a
  regular file, open to group or others, or longer than any valid record is
  refused.
- Writes go to a temporary file that is synced and renamed into place, then
  the directory is synced. One lock file, held across the whole load, change
  and store, serialises every operation.
- A check stores the record before it returns. If loading or storing fails,
  the outcome is "unavailable" for right and wrong secrets alike. If the
  provider reported the account disabled, the factors may then still be on
  disk, and the caller must call `invalidate`. `OfflineAuth` avoids this by
  deleting the record in the first place.
- Checks and enrolment leave a damaged record in place and never treat it as
  an empty one. The next successful online login (`record_online`) replaces
  it with a record without factors, which also resets its limiters.
- For `hsm_type` `soft`, `load_or_create_soft_key` keeps the key in `soft.key`
  in the same directory. Whoever can read the directory therefore has both the
  key and the sealed verifiers. The broker must not call it for `tpm`.

The store relies on the broker's private 0700 state directory. It does **not**
protect against someone who can write there or restore an old copy: that can
clear a lockout, extend the offline period or bring back a removed factor.

## What the broker calls

`OfflineAuth` (`crates/tuna-auth-offline/src/service.rs`) owns the store and
the sealer that `hsm_type` selects:

- `open` creates or loads `soft.key` only for `soft`. For `tpm`, a missing TPM
  or a build without the feature is an error, and no key file is created.
- `enrolled` says which factors to offer. A stored PIN counts only when the
  sealer supports PINs. A damaged or unsafe record is an error, never "not
  enrolled".
- `check` checks one factor. If the provider reports the account disabled, it
  does not try the secret and deletes the user's record. If that fails, the
  outcome is "unavailable".

`crates/tuna-auth-conversation`, the login state machine the broker will
drive, verifies no secret itself. `Conversation::on_reply` returns the typed
secret as `Outcome::CheckSecret`. `Conversation::on_secret` takes a callback,
which the broker implements with `OfflineAuth::check`, and calls it at most
once. With both enrolled, a secret of exactly 6 or 7 ASCII digits is checked as
the PIN and any other as the password; with one, it is checked as that one. A
failed secret is never retried as the other factor, because that would spend
the TPM's lockout attempts or count one guess twice. The outcomes map to PAM as
follows:

| Outcome | Verdict |
| --- | --- |
| `Success` | `Success` |
| `WrongSecret`, `Wait` | `AuthErr` |
| `Locked` | `MaxTries` |
| `Denied`, `DeniedAndInvalidated` | `PermDenied` |
| `UseOnline`, `NotEnrolled`, `Unavailable` | `AuthErr` |

## Local-password and PIN unlock in the broker

A provider opts in with `hsm_type = "soft"` or `hsm_type = "tpm"`. Without it
nothing is enrolled or checked. All providers that set it must use the same
value, and any other value is a configuration error.

`tpm` seals the local password and the PIN to the TPM (PCR 7, `/dev/tpmrm0`).
It needs:

- a broker built with the `tpm` feature (off by default);
- the unit drop-in
  [`tpm.conf.example`](https://github.com/tuna-os/tuna-auth/blob/main/dist/systemd/tuna-idbroker.service.d/tpm.conf.example),
  and on SELinux the current [`tuna-auth.cil`](https://github.com/tuna-os/tuna-auth/blob/main/dist/selinux/tuna-auth.cil).

Without the feature (also under `--check-config`) or without a reachable TPM the
broker does not start. It never replaces `tpm` with `soft`. (A `soft` cache that
fails to open is only logged: people still sign in online.)

**A TPM password stops working when PCR 7 changes** (for example a Secure Boot
key or `dbx` update) or the TPM is cleared. The lock screen still offers it.
Replace it as a forgotten password, below.

State, under the broker's `StateDirectory`: `offline/` (0700, `soft` records and
`soft.key`), `offline-tpm/` (0700, `tpm` records, no key file), `uids` (one UID
per issuer and subject, to be shared with userdb) and `logins` (lowercased login
to provider and UID). A damaged `logins` file or record authenticates nobody
(`AuthInfoUnavail`); a damaged `logins` file also stops enrolment until an
administrator removes it.

Changing `hsm_type` leaves everyone not enrolled: the lock screen offers web
login, and the next online sign-in at the greeter asks for a new password. When
the broker starts and has opened the cache for one `hsm_type`, it deletes the
other's directory (for `tpm`, `soft.key` with it), so switching back revives no
password. If it cannot delete it, the cache does not open: with `tpm` the broker
does not start, with `soft` local-password unlock is unavailable. With no
provider that sets `hsm_type`, the broker touches no record: the records stay,
refusals and account removals in that time do not reach them, and setting the
same `hsm_type` again brings them back.

- **Enrolment** happens only after an online sign-in at the greeter that the
  provider's rules admit, when no password is enrolled. The broker asks for a
  local password of at least 8 characters, twice. A shorter one is asked for
  again, up to three times. An empty answer skips it. An unequal or unreadable
  answer, or a failure to store it, ends it too, and the person is told that no
  password was set. The login succeeds in every case.
  While this is open, a refused refresh of an earlier sign-in leaves the record
  alone; if the new sign-in is then not recorded, the record is removed.
- **PIN enrolment** happens only with `tpm`, after the same kind of sign-in
  (never at an unlock), when a password is enrolled, also one set just now, and
  no PIN is. Replacing one is [below](#a-forgotten-password-or-pin). A PIN is exactly 6 or 7 ASCII digits; the password has at least 8
  characters, so the two never look alike. The broker asks for it twice. An
  empty answer skips it, and the next such sign-in asks again. Another shape is
  asked for again, up to three times. An unequal or unreadable answer, or a
  failure to store it, ends it too, and the person is told that no PIN was set.
  The login succeeds in every case. With `soft` no PIN is asked for or offered.
- **Unlock detection:** the service is `gdm-switchable-auth` and logind lists a
  session of that login with a seat, of class `user`, type `wayland` or `x11`,
  and state `active` or `online`. A console login, or a logged-out session that
  is `closing` because processes are left, is not a lock screen. If logind
  cannot be asked, the request is treated as a login, and the failure is logged.
- **At an unlock** with an enrolled password, only the local factors are
  offered, as one `password` mechanism, named "PIN or password" when a usable
  PIN is enrolled, and nothing is sent over the network. The PIN and the
  password have separate limiters, so a wrong or locked-out PIN leaves the
  password usable at the next attempt. The broker passes `Unreachable` to the
  policy, so that the cached password counts for `offline_max_days`: `Active`
  would answer "sign in online", and the lock screen could never accept it. If
  the broker knows the account is disabled, it passes `Disabled`.
- **With nothing enrolled**, the lock screen keeps offering web login, so that
  nobody is stranded.
- **Keeping it current:** a successful token refresh counts as an online check.
  A refused refresh grant, removing the account from the broker
  (`Sessions::remove_user`, which nothing in the daemon calls yet; no provider
  report of a removal is read either), or an online sign-in that the
  broker answers with `PermDenied` removes that login's local password, and the
  PIN with it (both are in the one record). That
  covers a login the provider's rules here refuse, an ID token without a
  verified email, and a device grant answered `access_denied`, also when the
  person who approved or denied it used another account. An `allow` change
  takes effect on the local password only at the next online sign-in.

Once a password is enrolled, a forgotten password or an expired
`offline_max_days` cannot be repaired from that lock screen. Refreshes keep the
record current only while the broker holds the session, which a restart of the
broker ends.

### A forgotten password or PIN

A provider opts in with `offline_reset = true`, which needs `hsm_type`. It is
off by default, and no image enables it.

- After an admitted online sign-in at the greeter, when a password is already
  enrolled, the broker offers a new one, under the rules of enrolment: at least
  8 characters, typed twice. With `tpm` and a PIN enrolled, it then offers a new
  PIN, of 6 or 7 digits.
- The broker cannot tell whether a secret was forgotten, so it asks at every
  such sign-in. An empty answer keeps the current one. An unequal or unreadable
  answer, three of the wrong shape, or a failure to store it keep it too, and
  the person is told that it was not changed. The login succeeds in every case.
- A replaced password or PIN starts with a clean limiter. The TPM's own
  dictionary-attack lockout is not reset. An enrolled passkey is kept.
- Nothing is replaced from a lock screen. The service must be
  `gdm-switchable-auth` and logind must answer that the login has no graphical
  session on a seat. If logind cannot be asked, nothing is replaced, although
  the sign-in itself proceeds.
- So a person whose screen is locked has to end that session first, for example
  by restarting the computer, and then sign in at the greeter.

Whoever can complete the online sign-in as that account can choose the new
secret, the same authority that enrolled the first one. Once a password is
enrolled, an expired `offline_max_days` still cannot be repaired from the lock
screen. Refreshes keep the record current only while the broker holds the
session, which a restart of the broker ends.

**Without `offline_reset` no sign-in replaces a forgotten password or PIN.** An
admitted online sign-in at the greeter renews the offline period but keeps them
(the password still unlocks without the PIN). An administrator removes the
user's record, which removes both. The `logins` file lists the lowercased login
in hex, then the provider and the UID:

```sh
printf %s 'alice@example.org' | od -An -v -tx1 | tr -d ' \n'; echo
sudo cat /var/lib/tuna-idbroker/logins
sudo rm /var/lib/tuna-idbroker/offline/<uid>.offline      # hsm_type = "soft"
sudo rm /var/lib/tuna-idbroker/offline-tpm/<uid>.offline  # hsm_type = "tpm"
```

With the record gone, the lock screen offers web login again, and the next
online sign-in at the greeter asks for a new local password. Removing the record
does not reset the TPM's own dictionary-attack lockout.

## Offline login at the greeter

An enrolled user can sign in at the greeter with the local password while the
provider is unreachable.

- **When:** the service is `gdm-switchable-auth`, the request is not an unlock,
  the provider sets `hsm_type`, a password is enrolled, and the online sign-in
  could not reach it **before anything was shown**: during discovery, client
  registration or the device authorization request, the name did not resolve,
  or the connection or the TLS handshake failed, or the request timed out or the
  connection closed before the provider sent a single byte of an answer.
- **Never after an answer.** A request the provider began to answer is not
  unreachable, however the answer ends: with an error (429 and 5xx included),
  with something unusable, cut off or stalled halfway. Nor is one whose
  connection was reset, or broke while the request was being sent: an answer may
  have been lost with it (a provider or proxy can refuse without reading the
  request). The login is
  `AuthInfoUnavail` as before, and the cache is not asked. A refusal
  (`PermDenied`) still removes the local password. A connection lost after the
  code was shown does not fall back either.
- **An attacker on the network can force it:** whoever can block the connection
  or break the TLS handshake (a bad certificate included) makes the provider
  unreachable. They still need the local password.
- **What is offered:** the local password only, neither the PIN nor the passkey.
  With no password enrolled, the login is `AuthInfoUnavail`.
- **Policy:** as at an unlock: `offline_max_days`, the password's limiter (shared
  with the lock screen), and a refusal that removes the record when the broker
  knows the account is disabled.
- **What it does not do:** it is not an online check, so it does not renew
  `offline_max_days`. It starts no session with the provider, so nothing is
  refreshed until the next online sign-in, and a disabled account is noticed
  only then (or by a session the broker still holds from an earlier sign-in). No
  admin membership is reported.
- **`allow` rules are not applied:** they need the claims of an ID token. Someone
  removed from `allow` can still sign in offline until `offline_max_days` ends or
  an online sign-in refuses them.

## What remains

- Passkey: design in [passkey-sign-in.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/passkey-sign-in.md). The broker's
  enrolment and unlock (`offline_passkey`, off by default) and the helper's CTAP
  backend (feature `ctap`) are implemented, as are the helper's units, udev
  rule, SELinux domain and decoder fuzz target, none of them verified with
  hardware. A run against real keys and passkey login at the greeter remain.
