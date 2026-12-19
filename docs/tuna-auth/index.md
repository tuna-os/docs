---
sidebar_position: 1
sidebar_label: "tuna-auth"
title: "tuna-auth"
hide_title: true

status: unknown
---

TunaOS's own login and authentication stack: sign in to the computer with
an OpenID Connect provider (Stalwart for self-hosted servers; any generic
OIDC provider), or with a Matrix account on Spindle. Enterprise directories
(FreeIPA, Active Directory) stay on SSSD, side by side with this stack.

**Status: pre-alpha, not shipped.** Nothing here is enabled in Ohio or in
any TunaOS image. It stays opt-in and un-shipped until an outside security
review ([SECURITY.md](https://github.com/tuna-os/tuna-auth/blob/main/SECURITY.md); tuna-os/tuna-desktop#1695, risk 1).

Design: [auth-primitives.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/auth-primitives.md)
and [accounts-cloud-login.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/accounts-cloud-login.md)
in tuna-desktop. Tracking: tuna-os/tuna-desktop#1695.

## Pieces

| Component | Runs as | Does |
|---|---|---|
| `pam_tuna.so` ([crates/pam_tuna](https://github.com/tuna-os/tuna-auth/blob/main/crates/pam_tuna)) | root, inside GDM's worker, `sudo`, `login` | Relays the PAM conversation to the broker over a root-only Unix socket. No network, no parsing beyond fixed framing. Fails closed. |
| `tuna-auth-proto` ([crates/tuna-auth-proto](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-auth-proto)) | — | The versioned, length-prefixed wire protocol both sides speak. Fuzzed. |
| `tuna-auth-policy` ([crates/tuna-auth-policy](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-auth-policy)) | — | Pure allowlist and admin (`wheel`) rule evaluation: owner, user, domain, `hd`, group, plus `wheel` membership records for userdb `GetMemberships`. No I/O. |
| `tuna-idbroker` (planned) | its own user, sandboxed | OIDC device and browser flows, the Matrix device grant plus `whoami`, ID-token checks, the allowlist, the offline cache, and users through the systemd userdb varlink API (no NSS module). Takes allowlist, admin and `GetMemberships` decisions from [`tuna-auth-policy`](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-auth-policy/README.md). |
| `tuna-idtasks` (planned) | root, tiny | Creates home directories. Nothing else. |

Passkeys for apps and browsers ([docs/passkeys.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/passkeys.md)): covered by `credentialsd` plus the Credential portal, not by this repo (status: decided, not shipped).

The login prompt uses the `authSelection` JSON on GDM's
`gdm-switchable-auth` service, the format SSSD defined and gnome-shell 51
draws. The broker builds it; the shim passes it through as opaque bytes.

## Building and testing

```sh
cargo test --workspace
tests/container/pamtester.sh          # real Linux-PAM as root, in a container
scripts/check-shim-exports.sh         # the .so exports only pam_sm_*
cd fuzz && cargo +nightly fuzz run decode_broker
```

## Licence

GPL-3.0-or-later, as tuna-desktop. Dependencies are checked by
`cargo deny` against [deny.toml](https://github.com/tuna-os/tuna-auth/blob/main/deny.toml).

This repository contains no code from Kanidm. Kanidm's AI policy forbids
LLM-written contributions, so we do not contribute there; depending on its
published crates under their licences is allowed and is noted in
`deny.toml` where it happens.
