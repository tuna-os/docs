---
sidebar_position: 2
title: "Security"
---

## Reporting

Report vulnerabilities privately through GitHub's
[private vulnerability reporting](https://github.com/tuna-os/tuna-auth/security/advisories/new)
for this repository. Please do not open a public issue.

## Status

tuna-auth is **not shipped**. It is enabled in no TunaOS image, and it must
not be until the review gate below has passed (tuna-os/tuna-desktop#1695,
risk 1). This document is written for the reviewers.

## Review gate

The security review is done by independent LLM reviewers (decided 2026-12-22).
A human audit is welcome but not required. The gate passes when:

1. At least two reviewers from different model families have each worked
   through the whole checklist on the same commit. A reviewer starts from a
   fresh session, wrote none of the code, and does not see the other's
   findings.
2. Each reviewer answers every checklist item with a verdict and the file and
   line, test or command output that supports it. "Looks fine" is not an answer.
3. Every critical and high finding is fixed, with a regression test, and
   checked again by a reviewer that did not write the fix. Every other finding
   is fixed or has a tracked issue.
4. The reviews are committed under `docs/reviews/`, naming the commit, the
   models and the date. Unfixed vulnerabilities go through private reporting
   first and are added after the fix.

A later change to `pam_tuna`, `tuna-auth-proto`, `tuna-idtasks` or the
broker's authentication path reopens the gate for the parts it touches.

## Threat model

### Assets

1. **Authentication decisions.** Whether a PAM transaction for a user
   succeeds. A wrong "yes" is an authentication bypass, often a local root
   (`sudo`, `su`, `login`).
2. **Credentials in transit through the stack:** passwords and PINs typed
   at a prompt, device codes, OAuth tokens, ID tokens.
3. **The offline cache:** Argon2id hashes of local passwords and PINs,
   sealed to the TPM (`hsm_type = "tpm"`) or with a key stored beside them
   (`"soft"`).
4. **User and group records** served through systemd userdb: a forged
   record could grant `wheel` (admin) membership.
5. **The provider and allowlist configuration**, which decides who may log
   in at all.
   The only path for editing it is the polkit action
   `org.tunaos.auth.manage-config` (`data/polkit-1/`).
   The rules are evaluated by `crates/tuna-auth-policy`.

### Trust boundaries

```
 application (GDM worker, sudo, login)   root, untrusted input from the
   └─ pam_tuna.so (in-process)           person at the keyboard
        │  /run/tuna-auth/pam.sock — root-only socket, framed protocol
 tuna-idbroker                           own user, sandboxed, network
   ├─ identity providers (network)       untrusted: TLS + signature checks
   ├─ /run/systemd/userdb/ socket        read by nss-systemd in every process
   └─ /run/tuna-auth/tasks.sock          → tuna-idtasks (root): homes only
```

### Attackers considered

- **A local unprivileged user** who can run `su`/`sudo`/`login`, type
  anything at a prompt, create files and sockets where they may, exhaust
  resources, and race filesystem operations.
- **A network attacker** between the machine and the identity provider, or
  a malicious or compromised identity provider (for its own users only).
- **A compromised broker process** (it parses network input). The design
  goal is that it cannot become root: it is not root, and the shim gives it
  only a verdict channel for the transactions root starts.

Out of scope: an attacker who is already root; physical attacks on the TPM
beyond its dictionary-attack lockout; the security of GDM, Linux-PAM and
systemd themselves.

### Design decisions that carry the security argument

1. **The root-side code is a relay.** `pam_tuna.so` has no network code,
   no JSON or OAuth parsing, and one decoder for a fixed binary framing
   ([crates/tuna-auth-proto](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-auth-proto/src/lib.rs)).
2. **Fail closed.** Only a `Verdict::Success` frame becomes `PAM_SUCCESS`.
   A missing or unconnectable broker is `PAM_AUTHINFO_UNAVAIL`, so a stack
   can fall through to `pam_unix`; every other error (bad frame, hang-up,
   timeout, too many prompts, untrusted socket, bad module argument, panic)
   is a failure code. `pam_sm_setcred` returns `PAM_SUCCESS` without
   contacting the broker: it does not authenticate, and returns success for
   every user as `pam_unix` does for users it has no credentials for.
   A success for an account that NSS does not place in the broker's UID
   range (2000300000–2000499999) is a failure, so a compromised broker
   cannot approve `root`, a local user or an SSSD user. This relies on no
   other source giving an account a UID in that range, and on `nsswitch.conf`
   listing `files` and `sss` before `systemd`.
3. **Root-only socket.** The shim contacts the broker only when its
   effective UID is root. In any other process (some screen lockers) it
   returns `PAM_AUTHINFO_UNAVAIL`, never success, without looking at the
   socket, so a stack with `authinfo_unavail=ignore` falls through to the
   next module; a Tuna user cannot log in through such an application.
   (`pam_sm_setcred` is as in 2: it does nothing for any caller.)
   For root, the shim connects only if the socket is a socket
   (via `lstat`, so no symlinks), owned by root,
   with no group or other permission bits, inside a directory owned by root
   that is not group- or other-writable. The broker additionally checks
   `SO_PEERCRED` and serves only UID 0.
4. **Bounded everything.** Frames ≤ 64 KiB, strings ≤ 4 KiB, ≤ 64 prompts
   per transaction, a read timeout per frame (default 900 s for device-code
   polling), strict decoding (no trailing bytes, no unknown kinds, flags or
   enum values, no NUL bytes, UTF-8 where text).
5. **Secrets are wiped.** Replies, device codes, OAuth tokens and client
   secrets are held in zeroizing buffers in Rust, Argon2 working memory is
   wiped after each hash, and C strings the application allocated are zeroed
   before `free`. This is best effort: copies made inside a JSON parser or
   by the compiler are not all reachable.
6. **`unsafe` is confined.** `#![forbid(unsafe_code)]` in every crate
   except `pam_tuna`, where only `src/ffi.rs` may use it, with a `SAFETY`
   comment on every block (enforced by clippy).
7. **Panics do not cross FFI.** Every entry point runs under
   `catch_unwind` and returns `PAM_SYSTEM_ERR` on a panic.
8. **Minimal surface.** The `.so` exports only the six `pam_sm_*`
   functions and links only libc, libpam and libgcc_s (checked in CI by
   `scripts/check-shim-exports.sh`).
9. **The broker is not root.** It runs as the `tuna-idbroker` system user
   ([dist/systemd/tuna-idbroker.service](https://github.com/tuna-os/tuna-auth/blob/main/dist/systemd/tuna-idbroker.service)):
   no capabilities, `NoNewPrivileges`, `ProtectSystem=strict`,
   `ProtectHome`, `PrivateDevices`, `MemoryDenyWriteExecute`, the
   `@system-service` system-call allowlist minus `@privileged` and
   `@resources`, `AF_UNIX`/`AF_INET`/`AF_INET6` only. `systemd-analyze
   security` scores it 1.2 ("OK"); CI fails above 2.0. Provider addresses
   are not known when the unit is written, so the unit denies only
   link-local and multicast; an administrator can add a strict
   `IPAddressDeny=any` + `IPAddressAllow=` drop-in (example in
   `dist/`). The broker only contacts hosts named by configured issuers.
   The only root helper, `tuna-idtasks`, creates home directories and
   nothing else.
10. **Identity is `(issuer, subject)`, never an email address.** UIDs are
    allocated once per `(issuer, sub)` and stored; an email can change
    owner.
11. **The other two servers check who connects.** `tuna-idtasks` serves,
    by `SO_PEERCRED`, only root and the UID given with `--peer-uid` (the
    broker's), whatever the socket's mode allows. The userdb server, which
    every process may ask, lets one non-root UID hold at most 16 of its 64
    connections.
12. **Enterprise users are not ours.** Users served by SSSD (FreeIPA, AD)
    are outside the broker's UID range; the broker answers `UserUnknown`
    for them so a stack falls through to `pam_sss`. Before each start, a
    short root process (`ExecStartPre=+` in the unit) reads `/etc/sssd` and
    refuses a provider domain that SSSD serves too; the broker itself never
    reads `sssd.conf`, which can hold a bind password.

## Review checklist

For each reviewer in the gate above. Each item names where to look.

### The PAM shim (`crates/pam_tuna`)

- [ ] Every path in `relay::run` and `relay::transact` that does not end in
      a `Verdict::Success` frame returns a non-success code.
- [ ] `ffi.rs`: each `unsafe` block's `SAFETY` comment holds. In particular
      the conversation call (one message, response ownership, `free` of the
      response array and of each `resp`), and the GDM CustomJSON struct
      layout (`GdmPamExtensionJSONProtocol`, asserted at compile time on
      64-bit targets) and its response (`json` string and struct, both
      `malloc`ed by GDM).
- [ ] No double free or leak of a password when the application returns an
      error from the conversation function.
- [ ] A caller whose effective UID is not root gets
      `PAM_AUTHINFO_UNAVAIL` from `relay::connect` and never a success.
- [ ] `check_socket`: the `lstat` checks and the directory check are enough
      to stop a non-root user from substituting a socket; consider races
      between the check and `connect`.
- [ ] Module arguments: an unknown argument fails closed.
- [ ] No secret reaches syslog. Log lines come only from `RelayError`
      display strings.
- [ ] Behaviour in the PAM stacks shipped in `dist/` (when added),
      including `[authinfo_unavail=ignore default=die]` fallthrough.

### The protocol (`crates/tuna-auth-proto`)

- [ ] The decoder is total: no panic and no unbounded allocation for any
      input (fuzz targets in `fuzz/`).
- [ ] The encoding is canonical: decode then encode returns the same bytes
      (asserted by the fuzz targets).
- [ ] A version or kind mismatch is an error, never a default.

### The broker (`tuna-idbroker`, later slices)

- [ ] `SO_PEERCRED` check on the PAM socket; UID 0 only.
- [ ] ID-token validation: signature against the provider's JWKS (with
      rotation), `iss`, `aud`, `exp`, `iat`, `nonce` where a nonce was
      sent, `azp` with several audiences; no `alg: none`; algorithm
      allowlist. Signatures: `crates/tuna-idbroker/src/jwks.rs` (RS256,
      ES256, EdDSA; keys fetched at each sign-in). Claims:
      `crates/tuna-auth-idtoken`, called only after the signature verifies
      (`crates/tuna-idbroker/src/oidc.rs`). The device grant sends no nonce.
      The login name is the `email` claim, only with `email_verified`.
- [ ] Device flow: polling interval and `slow_down` honoured; the device
      code expires; the verification URI shown is the provider's. Parser and
      poller: `crates/tuna-auth-deviceflow`; requests and the 600 s cap:
      `crates/tuna-idbroker/src/oidc.rs`. The greeter's countdown ends before
      the broker gives up, and a shim that hangs up ends the polling and its
      transaction, with no session recorded.
- [ ] The allowlist is checked at every online login, not only the first.
      (`Broker::admit`; a session, and with it the refresh token, is recorded
      only after it succeeds.)
- [ ] userdb: records only inside the broker's UID range; `NoRecordFound`
      for everything else; no record can claim a UID or name that already
      exists elsewhere (local, homed, SSSD).
- [ ] Offline cache: Argon2id parameters; TPM sealing policy; rate limit
      and lockout; no PIN without DA-protected TPM authorization. The opt-in
      `tpm` feature seals to PCR 7; `seal_with_pin` also binds the PIN as the
      sealed object's authorization value (`PolicyPCR` plus
      `PolicyAuthValue`), so the TPM's dictionary-attack lockout counts PIN
      failures, and a lockout leaves the local password usable. swtpm CI covers
      round-trip, tampering, PCR-policy rejection and lockout. The layer
      for the broker (`crates/tuna-auth-offline/src/record.rs`):
      sealer selection without fallback to software, the per-user record,
      enrolment and checks. The record's timestamp and limiter counters are
      not authenticated; they rely on the broker's private state directory.
      `crates/tuna-auth-offline/src/store.rs` stores the record there,
      atomically and before a check's outcome is returned; it does not protect
      against someone who can write there or restore an old copy.
      `tuna-idbroker` calls it for a local password: with
      `hsm_type = "soft"`, where the key lies beside the records, or `"tpm"`
      (the `tpm` feature, off by default), sealed to PCR 7 with no key on
      disk and never replaced by `soft`. The TPM does not limit password
      guesses; the record's limiter does. Device access is an opt-in unit
      drop-in (`dist/systemd/tuna-idbroker.service.d/tpm.conf.example`).
      With `"tpm"` only, it also enrols and offers a PIN of exactly 6 or 7
      ASCII digits. For reviewers: that is at most 11,000,000 values, so the
      PIN relies on the TPM's dictionary-attack lockout, whose limits are the
      TPM's own settings (the record's limiter can be rolled back, see above).
      The password also signs in at the greeter (see "Offline greeter
      login" below); the passkey helper has its own items below.
      Nothing is enabled in any image. (Verifier and parameter floor:
      `crates/tuna-auth-offline`; offline-access decisions:
      [`docs/offline-policy.md`](https://github.com/tuna-os/tuna-auth/blob/main/docs/offline-policy.md); limiter:
      `crates/tuna-auth-lockout`.)
- [ ] Conversation driver (offer, lock-screen filter, device-flow tokens never
      `Success`): `crates/tuna-auth-conversation`. It verifies no secret
      itself: `on_secret` calls the broker's callback at most once and maps
      every outcome to a verdict. With a password and a PIN enrolled, the
      secret's shape (6 or 7 ASCII digits) picks which one is checked. The secret arrives in the `authSelection`
      reply; `on_reply` returns it as a `Secret` (wiped on drop, not shown by
      `Debug`). The callback must be `OfflineAuth::check`
      (`crates/tuna-auth-offline/src/service.rs`), which applies the offline
      policy, the lockout and the sealer to the stored record. The driver can
      also offer a passkey and map its check (`on_passkey`).
- [ ] Offline greeter login (`Outcome::Unreachable`;
      `crates/tuna-idbroker/src/oidc.rs`, `pam.rs`;
      [`docs/offline-policy.md`](https://github.com/tuna-os/tuna-auth/blob/main/docs/offline-policy.md#offline-login-at-the-greeter)):
      on for every provider with `hsm_type`, with the local password only.
      Unreachable is a DNS, connection, TLS (certificate failures included) or
      timeout failure with no byte of an answer, and not a reset or a request
      that could not be sent whole, either of which may hide one
      (`crates/tuna-idbroker/src/http.rs`), during discovery, client
      registration or the device authorization request. Anyone who can block or
      intercept the network can therefore force it. `allow` rules are not
      applied offline, and a disabled account the broker has not heard of can
      still sign in until `offline_max_days` ends. A failed logind lookup makes
      an unlock count as a login, which then takes this path.
- [ ] Passkey unlock (`crates/tuna-idbroker/src/pam.rs`, `idfido.rs`), off
      unless a provider sets `offline_passkey`: probe, a fresh challenge per
      attempt, the limiter asked before the PIN is sent, verification through
      `OfflineAuth::check_passkey`, and the helper connection closed when the
      shim hangs up.
- [ ] The helper's CTAP backend (`crates/tuna-idfido/src/ctap.rs`, feature
      `ctap`, off by default): one hidraw node, no PIN under 4 code points,
      cancel through a second handle and process exit. Not run against a real
      key. Reply channel IDs are not checked, so
      another local program using the key can corrupt a reply, including the
      `pinRetries` count.
- [ ] The helper's units (`dist/systemd/tuna-idfido.socket`,
      `tuna-idfido@.service`), udev rule (`dist/udev/71-tuna-idfido.rules`) and
      SELinux domain (`tuna_idfido_t` in `dist/selinux/tuna-auth.cil`): the
      socket admits the broker only, and the helper's device access reaches no
      keyboard or other non-FIDO device. In the module, only the broker's domain
      is given access to the socket. The domain may use `usb_device_t`, which
      also covers keyboards and other raw USB devices, so the udev rule and the
      unit are what limit the helper to FIDO tokens. Installed by nothing; the
      domain has never run with a real helper or key.
- [ ] Passkey enrolment (`crates/tuna-idbroker/src/pam.rs`), off unless a
      provider sets `offline_passkey`: only after an admitted online sign-in
      at the greeter, beside a local password, while no passkey is enrolled.
      The probe applies the PIN-attempt floor before a PIN is asked for; a
      fresh challenge and user handle; `check_enrolment` before the
      credential is stored. Attestation is not verified: whoever completes the
      sign-in enrols the key. No result of the key changes the login verdict.
- [ ] Local-password and PIN enrolment (`crates/tuna-idbroker/src/pam.rs`): only after
      an admitted online sign-in at the greeter; whoever completes that sign-in
      chooses the password, of at least 8 characters, and with `tpm` the PIN,
      also at a later sign-in while none is set. Every online sign-in answered `PermDenied` removes it,
      so anyone at the greeter who can approve or deny a device code with an
      account of their own can remove another login's. No sign-in replaces one
      unless a provider sets `offline_reset`: then only after such a sign-in at
      `gdm-switchable-auth` while logind answers that the login has no screen,
      never when it cannot say, and the new secret starts with a clean limiter.
      The login index and UIDs
      (`crates/tuna-idbroker/src/offline.rs`).
- [ ] Unlock detection: `gdm-switchable-auth` and a logind session of that
      login with a seat, class `user`, type `wayland` or `x11`, not `closing`. A failed lookup is treated as a login, which offers web
      login. A greeter request for a user who already has such a session
      counts as an unlock.
- [ ] `Unreachable` at unlock: the provider is not asked, so an account
      disabled there unlocks until a refresh notices, or until
      `offline_max_days`. After a broker restart nothing refreshes.
- [ ] The systemd unit's sandboxing (`systemd-analyze security`), and
      that the socket unit keeps the PAM socket root-only.
- [ ] Configuration: strict parsing (unknown keys are errors), no
      provider without an explicit allowlist, domains owned by exactly
      one provider, HTTPS issuers (plain HTTP only on loopback).
- [ ] A user the broker does not own gets `UserUnknown` without any
      network traffic, for every PAM operation.

### Process

- [ ] `cargo deny` and `cargo audit` are clean, and every exception in
      `deny.toml` has a reason.
- [ ] The fuzz targets have run for at least an hour each without a crash.
