---
sidebar_position: 5
title: "Passkeys for apps and browsers"
---

**Status: decided, not shipped.** Nothing here is enabled in any TunaOS image
until the security review in
[tuna-os/tuna-desktop#1695](https://github.com/tuna-os/tuna-desktop/issues/1695)
passes. Design context:
[auth-primitives.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/auth-primitives.md).

## Decision

1. **Packaging and portal experiment (Ohio):** Ohio will package
   `credentialsd` (LGPL-3.0-only) plus an `xdg-desktop-portal` snapshot
   containing the experimental Credential portal (upstream
   [flatpak/xdg-desktop-portal#1889](https://github.com/flatpak/xdg-desktop-portal/pull/1889))
   as an opt-in experiment only, off in every image until the
   [tuna-os/tuna-desktop#1695](https://github.com/tuna-os/tuna-desktop/issues/1695)
   security review passes.
2. **Consent UI (`credentialsd-ui`):** `credentialsd-ui` is the consent UI for
   now. No `xyz.iinuwa.credentialsd.UiControl` implementation is written in
   `tuna-desktop`'s shell until the Credential portal is in an
   `xdg-desktop-portal` release and the `credentialsd` D-Bus API is stable.
3. **TPM 2.0 platform authenticator (upstream):** The TPM 2.0 platform
   authenticator is contributed upstream to
   [linux-credentials/libwebauthn#4](https://github.com/linux-credentials/libwebauthn/issues/4),
   not written in-house.

## What tuna-auth owns

Passkeys for apps and browsers are separate from login. `pam_tuna`,
`tuna-auth-proto`, `tuna-auth-policy`, `tuna-userdb`, and the planned
`tuna-idbroker` take no `credentialsd` or WebAuthn dependency in this phase.
Any later broker hook (for example, passkey sign-in to the IdP) needs its own
issue and design. Passkey sign-in at login and unlock has a proposed one:
[passkey-sign-in.md](https://github.com/tuna-os/tuna-auth/blob/main/docs/passkey-sign-in.md).

## Out-of-repo follow-ups (open)

- **Ohio packaging (`tuna-os/ohio`):** Package `credentialsd` (LGPL-3.0-only),
  `credentialsd-ui`, and an `xdg-desktop-portal` snapshot with
  [flatpak/xdg-desktop-portal#1889](https://github.com/flatpak/xdg-desktop-portal/pull/1889)
  as an opt-in experiment, disabled in all images until the
  [tuna-os/tuna-desktop#1695](https://github.com/tuna-os/tuna-desktop/issues/1695)
  security review passes.
- **Upstream TPM 2.0 work (`linux-credentials/libwebauthn`):** Implement the
  TPM 2.0 platform authenticator upstream in
  [linux-credentials/libwebauthn#4](https://github.com/linux-credentials/libwebauthn/issues/4).
- **Shell consent UI (`tuna-os/tuna-desktop`, deferred):** Revisit
  implementing `xyz.iinuwa.credentialsd.UiControl` in `tuna-desktop`'s shell
  after the Credential portal lands in an `xdg-desktop-portal` release and
  `credentialsd`'s D-Bus API is stable.

Tracking and design:
[tuna-os/tuna-desktop#1695](https://github.com/tuna-os/tuna-desktop/issues/1695)
and
[auth-primitives.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/auth-primitives.md).
