---
sidebar_position: 3
title: "Security"
---

## Supported Versions

The `stable` tag on `ghcr.io/tuna-os/ohio` and `ghcr.io/tuna-os/ohio-nvidia` is
the supported release, and `testing` is the daily build that feeds it. Older
builds identified by their date or commit SHA are not actively maintained for
security updates.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Report security vulnerabilities privately via GitHub's private vulnerability
reporting on this repository (tuna-os/ohio → Security → Report a
vulnerability):

**https://github.com/tuna-os/ohio/security/advisories/new**

This covers everything Ohio publishes: the image, the installer image and the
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

`build-ohio.yml` signs each published image digest (`ohio` and `ohio-nvidia`)
twice with Sigstore/cosign: with a keyless OIDC signature, and with Ohio's key
(`files/tuna/signing/tuna-os.pub`). Installed systems accept an update only
when it has the key signature. `promote-stable.yml` moves `stable` only when
both digests carry both signatures and copies each by digest, so the same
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

Ohio publishes no ISO file. Make the installer yourself, with
[Escape Hatch](https://github.com/tuna-os/escape-hatch#download) or
[in your browser](https://iso.tunaos.org).

`build-iso.yml` also builds a live ISO as a CI test artifact, and signs its
bytes. To verify that artifact (details in
[docs/tunaos-live-iso.md](https://github.com/tuna-os/ohio/blob/testing/docs/tunaos-live-iso.md)):

```bash
sha=$(sha256sum ohio-live.iso | cut -d' ' -f1)
cosign verify-blob --bundle ohio-live.iso.bundle \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity https://github.com/tuna-os/ohio/.github/workflows/build-iso.yml@refs/heads/testing \
  "sha256:${sha}"
```

## Update Trust Key and Recovery

An installed Ohio accepts `ghcr.io/tuna-os/ohio` only when the image carries a
cosign signature from the key in `/usr/lib/pki/containers/tuna-os.pub`
(`/etc/containers/policy.json`, scope `ghcr.io/tuna-os/ohio`). The private half
is the repository secret `COSIGN_PRIVATE_KEY` (password in `COSIGN_PASSWORD`).
GitHub never shows a secret again, so a lost or overwritten secret means nobody
can sign an image that installed machines accept.

The owner must keep an offline copy of that key and its password, and must not
run `cosign generate-key-pair github://tuna-os/ohio` again: it overwrites both
secrets. A second, offline backup key (listed through `keyPaths`, the way the
policy already trusts `ghcr.io/ublue-os`) is tracked in
[#82](https://github.com/tuna-os/ohio/issues/82); until it ships, a machine
that trusts only the old key recovers by hand.

### Recover a machine after the signing key changes

Do this on each machine, with a new public key you have verified out of band
with the owner (a key fetched over the same channel as the image proves
nothing):

1. Copy the new key to `/etc/pki/containers/tuna-os-new.pub`.
2. In `/etc/containers/policy.json`, under `ghcr.io/tuna-os/ohio`, set
   `keyPath` to `/etc/pki/containers/tuna-os-new.pub`. Do not change the
   `ghcr.io/ublue-os` scope or add `insecureAcceptAnything`.
3. Run `sudo bootc upgrade` and reboot.

The new image ships the new key at `/usr/lib/pki/containers/tuna-os.pub`. After
that boot, restore `keyPath` to that path and delete the temporary file. If
`/etc/containers/policy.json` was edited, bootc keeps your edit across
upgrades, so restore it deliberately rather than waiting for it to revert.
