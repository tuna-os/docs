---
sidebar_position: 3
title: "Security"
---

## Supported Versions

The `stable` tag on `ghcr.io/tuna-os/ohio` is the supported release, and
`testing` is the daily build that feeds it. Older builds identified by their
date or commit SHA are not actively maintained for security updates.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Report security vulnerabilities privately via GitHub's private vulnerability
reporting on this repository (tuna-os/ohio → Security → Report a
vulnerability):

**https://github.com/tuna-os/ohio/security/advisories/new**

This covers everything Ohio publishes: the image, the live ISO and the
workflows that build and sign them. For a problem you know is in Dakota
itself, see the security policy of
[projectbluefin/dakota](https://github.com/projectbluefin/dakota).

## Disclosure Policy

We follow coordinated vulnerability disclosure:

1. You report the vulnerability privately using the channel above.
2. We acknowledge receipt within **5 business days**.
3. We investigate and work on a fix, keeping you informed of progress.
4. We aim to release a fix within **30 days** of confirmation.
5. For complex issues requiring upstream coordination, the timeline may
   extend to **90 days**. We will notify you if this is the case.
6. We publicly disclose the vulnerability after a fix is available, or
   after the agreed-upon disclosure deadline has passed.

We credit reporters in release notes unless you prefer to remain anonymous.

## Supply Chain Security

`build-ohio.yml` signs each published image digest twice with Sigstore/cosign:
with a keyless OIDC signature, and with Ohio's key
(`files/tuna/signing/tuna-os.pub`). Installed systems accept an update only
when it has the key signature. `promote-stable.yml` moves `stable` only to a
digest that carries both signatures and copies it by digest, so the same
signatures cover `stable`.

The commands below need cosign 3.0 or later. cosign 2.x does not find the
keyless signature and reports `no matching signatures`.

Verify the image signature:

```bash
cosign verify \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity https://github.com/tuna-os/ohio/.github/workflows/build-ohio.yml@refs/heads/testing \
  ghcr.io/tuna-os/ohio:stable
```

Verify the key signature that installed systems require (from a checkout of
this repository; an installed Ohio has the key at
`/usr/lib/pki/containers/tuna-os.pub`):

```bash
cosign verify --key files/tuna/signing/tuna-os.pub --new-bundle-format=false \
  ghcr.io/tuna-os/ohio:stable
```

`build-iso.yml` signs the bytes of each live ISO and publishes a Sigstore
`.bundle` beside it. Verify a downloaded ISO:

```bash
sha=$(sha256sum ohio-live-latest.iso | cut -d' ' -f1)
cosign verify-blob --bundle ohio-live-latest.iso.bundle \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity https://github.com/tuna-os/ohio/.github/workflows/build-iso.yml@refs/heads/testing \
  "sha256:${sha}"
```
