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
not be until an outside reviewer has worked through the checklist below
(tuna-os/tuna-desktop#1695, risk 1). This document is written for that
reviewer.

## Threat model

### Assets

1. **Authentication decisions.** Whether a PAM transaction for a user
   succeeds. A wrong "yes" is an authentication bypass, often a local root
   (`sudo`, `su`, `login`).
2. **Credentials in transit through the stack:** passwords and PINs typed
   at a prompt, device codes, OAuth tokens, ID tokens.
3. **The offline cache:** Argon2id hashes of local passwords and PINs,
   sealed to the TPM where one exists.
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
3. **Root-only socket.** The shim connects only if the socket is a socket
   (via `lstat`, so no symlinks), owned by the shim's effective UID (root),
   with no group or other permission bits, inside a directory owned by root
   that is not group- or other-writable. The broker additionally checks
   `SO_PEERCRED` and serves only UID 0.
4. **Bounded everything.** Frames ≤ 64 KiB, strings ≤ 4 KiB, ≤ 64 prompts
   per transaction, a read timeout per frame (default 900 s for device-code
   polling), strict decoding (no trailing bytes, no unknown kinds, flags or
   enum values, no NUL bytes, UTF-8 where text).
5. **Secrets are wiped.** Replies are held in zeroizing buffers in Rust;
   C strings the application allocated are zeroed before `free`.
6. **`unsafe` is confined.** `#![forbid(unsafe_code)]` in every crate
   except `pam_tuna`, where only `src/ffi.rs` may use it, with a `SAFETY`
   comment on every block (enforced by clippy).
7. **Panics do not cross FFI.** Every entry point runs under
   `catch_unwind` and returns `PAM_SYSTEM_ERR` on a panic.
8. **Minimal surface.** The `.so` exports only the six `pam_sm_*`
   functions and links only libc, libpam and libgcc_s (checked in CI by
   `scripts/check-shim-exports.sh`).
9. **The broker is not root.** It runs as its own user with systemd
   sandboxing (`ProtectSystem=strict`, `PrivateDevices`, a system-call
   allowlist, `IPAddressDeny` except configured providers). The only root
   helper, `tuna-idtasks`, creates home directories and nothing else.
10. **Identity is `(issuer, subject)`, never an email address.** UIDs are
    allocated once per `(issuer, sub)` and stored; an email can change
    owner.
11. **Enterprise users are not ours.** Users served by SSSD (FreeIPA, AD)
    are outside the broker's UID range; the broker answers `UserUnknown`
    for them so a stack falls through to `pam_sss`.

## Review checklist

For an outside reviewer. Each item names where to look.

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
      allowlist.
- [ ] Device flow: polling interval and `slow_down` honoured; the device
      code expires; the verification URI shown is the provider's.
- [ ] The allowlist is checked at every online login, not only the first.
- [ ] userdb: records only inside the broker's UID range; `NoRecordFound`
      for everything else; no record can claim a UID or name that already
      exists elsewhere (local, homed, SSSD).
- [ ] Offline cache: Argon2id parameters; TPM sealing policy; rate limit
      and lockout; no PIN without a TPM.
- [ ] The systemd unit's sandboxing (`systemd-analyze security`).

### Process

- [ ] `cargo deny` and `cargo audit` are clean, and every exception in
      `deny.toml` has a reason.
- [ ] The fuzz targets have run for at least an hour each without a crash.
