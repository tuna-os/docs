---
sidebar_position: 1
sidebar_label: "tuna-auth"
title: "tuna-auth"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/tuna-auth
---

TunaOS's own login and authentication stack: sign in to the computer with
an OpenID Connect provider (Stalwart for self-hosted servers; any generic
OIDC provider), or with a Matrix account on Spindle. Enterprise directories
(FreeIPA, Active Directory) stay on SSSD, side by side with this stack.

**Status: pre-alpha, not shipped.** Nothing here is enabled in Ohio or in
any TunaOS image. It stays opt-in and un-shipped until independent LLM
security reviews pass ([the review gate](https://github.com/tuna-os/tuna-auth/blob/main/SECURITY.md#review-gate);
tuna-os/tuna-desktop#1695, risk 1).

Design: [auth-primitives.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/auth-primitives.md)
and [accounts-cloud-login.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/accounts-cloud-login.md)
in tuna-desktop. Tracking: tuna-os/tuna-desktop#1695.

## Pieces

| Component | Runs as | Does |
|---|---|---|
| `pam_tuna.so` ([crates/pam_tuna](https://github.com/tuna-os/tuna-auth/blob/main/crates/pam_tuna)) | root, inside GDM's worker, `sudo`, `login` | Relays the PAM conversation to the broker over a root-only Unix socket. No network, no parsing beyond fixed framing. Fails closed. |
| `tuna-auth-proto` ([crates/tuna-auth-proto](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-auth-proto)) | — | The versioned, length-prefixed wire protocol both sides speak. Fuzzed. |
| `tuna-auth-policy` ([crates/tuna-auth-policy](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-auth-policy)) | — | Pure allowlist and admin (`wheel`) rule evaluation: owner, user, domain, `hd`, group, plus `wheel` membership records for userdb `GetMemberships`. No I/O. |
| `tuna-idbroker` ([crates/tuna-idbroker](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-idbroker)) | its own user, sandboxed | It reads its configuration, serves the PAM socket and answers "unknown user" for everyone it does not own. It signs OIDC users in online with the device flow, checks the ID token's signature and claims, and applies the provider's allowlist and admin rules, though nothing records admin membership yet. With `hsm_type = "soft"` or, built with the `tpm` feature, `"tpm"` it offers a local password that [unlocks the screen offline](https://github.com/tuna-os/tuna-auth/blob/main/docs/offline-policy.md#local-password-and-pin-unlock-in-the-broker), and with `"tpm"` a PIN too. The password also [signs in at the greeter](https://github.com/tuna-os/tuna-auth/blob/main/docs/offline-policy.md#offline-login-at-the-greeter) while the provider is unreachable. With `offline_passkey` it enrols and checks a [passkey](https://github.com/tuna-os/tuna-auth/blob/main/docs/passkey-sign-in.md), though the helper has not been run against a real key and only talks to one when built with its `ctap` feature. Planned: the OIDC browser flow, the Matrix device grant plus `whoami`, and users through the systemd userdb varlink API (no NSS module). Takes allowlist, admin and `GetMemberships` decisions from [`tuna-auth-policy`](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-auth-policy/README.md). |
| `tuna-idtasks` ([crates/tuna-idtasks](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-idtasks)) | root, tiny | Creates plain user home directories from `/etc/skel` (`0700`, `(uid, uid)`, SELinux `restorecon`). Nothing else. |
| `tuna-idfido` ([crates/tuna-idfido](https://github.com/tuna-os/tuna-auth/blob/main/crates/tuna-idfido)) | its own user | Security-key helper for the [passkey design](https://github.com/tuna-os/tuna-auth/blob/main/docs/passkey-sign-in.md): protocol, PIN-attempt rules and a CTAP backend behind the non-default `ctap` feature ([library audit](https://github.com/tuna-os/tuna-auth/blob/main/docs/reviews/2026-12-25-ctap-hid-fido2-3.6.1.md)), not yet run against a real key. Without the feature every request fails. Its units, udev rule and SELinux domain are in [dist/](https://github.com/tuna-os/tuna-auth/blob/main/dist), installed by nothing and not verified with hardware. The broker asks it only with `offline_passkey`, to enrol at sign-in and to unlock. |

Passkeys for apps and browsers ([docs/passkeys.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/passkeys.md)): covered by `credentialsd` plus the Credential portal, not by this repo (status: decided, not shipped).

Coexistence with SSSD (FreeIPA, Active Directory): [docs/test-plan-sssd.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/test-plan-sssd.md). CI runs `pam_tuna` beside SSSD joined to a throwaway Samba AD domain, and to a throwaway FreeIPA domain, with a scripted broker and then with `tuna-idbroker`, which does not start when SSSD serves one of its domains too. With both it also checks Kerberos SSO: a directory login gets a ticket into KCM, and the ticket opens a web page. The GDM prompts and the broker's own user database are not done there yet.

Stock GDM with `tuna-idbroker`: a VM test signs in at GDM 51's greeter through the broker's web login, with a mock provider and a local account of the same name, created beforehand, with a UID in the broker's range. CI keeps its screenshots. authselect's default configuration on Fedora locks `enable-switchable-authentication` to false, which the test overrides. A real Fedora system needs the same override, and a `switchable-auth` PAM stack with `pam_tuna`: see [dist/pam.d](https://github.com/tuna-os/tuna-auth/blob/main/dist/pam.d/README.md#web-login-at-gdm-on-fedora). A second sign-in sets a local password (`hsm_type = "soft"`), then the session is locked and unlocked with the password; these steps pass ([run 51838535437](https://github.com/tuna-os/tuna-auth/actions/runs/51838535437)). A third sign-in also sets a PIN with a software TPM (`hsm_type = "tpm"`), and the lock screen is unlocked with it; these steps pass too ([run 51840617886](https://github.com/tuna-os/tuna-auth/actions/runs/51840617886)). One mismatch is known from reading gnome-shell 51.2's source: [after a typed user name, the first password prompt has no key focus](https://github.com/tuna-os/tuna-auth/blob/main/dist/pam.d/README.md#web-login-at-gdm-on-fedora).

SELinux: on an enforcing system, sshd and `login` reach the broker only with the policy module in [dist/selinux](https://github.com/tuna-os/tuna-auth/blob/main/dist/selinux/README.md).

The login prompt uses the `authSelection` JSON on GDM's
`gdm-switchable-auth` service, the format SSSD defined and gnome-shell 51
draws. The broker builds it; the shim passes it through as opaque bytes.

## Building and testing

```sh
cargo test --workspace
tests/container/pamtester.sh          # real Linux-PAM as root, in a container
tests/container/sssd-ad.sh            # the same beside SSSD and a Samba AD DC, in two containers
SSSDTEST_CLIENT=vm tests/container/sssd-ad.sh # the same DC with a Fedora VM as the client (needs KVM)
tests/container/sssd-ipa.sh           # the same with a FreeIPA server (podman only)
SSSDTEST_CLIENT=vm tests/container/sssd-ipa.sh # the same server with the VM as the client (needs KVM)
tests/container/gdm-tuna.sh           # GDM and gnome-shell 51 in a VM: web login, local password and PIN, unlock (needs KVM)
tests/container/gdm-tuna-journal-test.sh # what gdm-tuna.sh says of a failed sign-in
tests/container/sssd-ad-limits-test.sh # sssd-ad.sh ends by itself when a container blocks (stub engine)
tests/container/sssd-ipa-limits-test.sh # the same for sssd-ipa.sh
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
