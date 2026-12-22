---
sidebar_position: 6.5
sidebar_label: "Verifying downloads"
title: "Verify TunaOS downloads and images"
description: "Verify the image behind a TunaOS ISO, inspect Software Bills of Materials (SBOMs), and check keyless signatures with cosign."
---

# Verify TunaOS Downloads and Images

TunaOS gives you several ways to check what you downloaded. This guide covers the signatures from Cosign and the Software Bills of Materials (SBOMs). It applies to ISOs and container images. It also says how TunaOS signs its package repositories.

---

## 1. Verify an ISO

TunaOS has no prebuilt ISOs, so the download server has no ISO checksum files.
Escape Hatch or the [ISO builder](https://iso.tunaos.org) makes the ISO
from a container image on GitHub Container Registry (GHCR). To check what went
into your ISO, verify the signature of that container image. See
[section 2](#2-verify-container-image-signatures-with-cosign).

---

## 2. Verify Container Image Signatures with Cosign

TunaOS signs its container images with [Sigstore Cosign](https://github.com/sigstore/cosign). The signatures are keyless: GitHub Actions makes them through OpenID Connect (OIDC).

### Install Cosign

Install `cosign` using Homebrew or your package manager:

```bash
brew install cosign
```

### Verify Keyless Signatures

To check an official image against the identity that GitHub Actions signs with:

```bash
cosign verify \
  --certificate-identity-regexp "https://github.com/tuna-os/" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  ghcr.io/tuna-os/albacore:gnome
```

When valid, `cosign` prints the certificate claims, issuer URL, and confirmation that the signature is valid.

Do not use `--key cosign.pub` with an image. Current images have no key
signature, so that check stops with `expected key signature, not certificate`.

### Package Repository Metadata

The RPM repositories do not use Cosign. TunaOS signs the index file
`repomd.xml` with GPG, a different signature tool. The signature is in
`repomd.xml.asc`, next to the index. The public key is
[`public.gpg`](https://github.com/tuna-os/tunaos-packages/blob/main/public.gpg)
in the packages repository.

You cannot check this signature from outside now. On 2026-12-22 the server
name `repo.tunaos.org` had no DNS record, so the files did not download.

---

## 3. Inspect Software Bills of Materials (SBOM)

TunaOS attaches a signed SBOM in SPDX format to each container image after the build. You can inspect the list of included packages and dependencies or scan for vulnerabilities.

### Download the Image SBOM

Each processor type has its own image and its own SBOM. First find the digest of
the image for your processor. Then check the signature of its SBOM and save it:

```bash
# Install the tools
brew install skopeo jq

# Find the image for your processor. Use arm64 if the image has that type.
IMAGE=ghcr.io/tuna-os/albacore
DIGEST=$(skopeo inspect --raw docker://$IMAGE:gnome |
  jq -r '[.manifests[] | select(.platform.architecture == "amd64")][0].digest')

# Check the signature and save the SBOM
cosign verify-attestation --type spdxjson \
  --certificate-identity-regexp "https://github.com/tuna-os/" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  "$IMAGE@$DIGEST" |
  jq -rs '.[0].payload | @base64d | fromjson | .predicate' > albacore-sbom.json
```

### Inspect Packages with Syft

Use [Syft](https://github.com/anchore/syft) to inspect packages in the image:

```bash
# Install syft
brew install syft

# View package list
syft ghcr.io/tuna-os/albacore:gnome
```

### Scan for Vulnerabilities with Grype

Use [Grype](https://github.com/anchore/grype) to scan the downloaded SBOM or container image:

```bash
# Install grype
brew install grype

# Scan the SBOM file
grype sbom:albacore-sbom.json

# Or scan the container image directly
grype ghcr.io/tuna-os/albacore:gnome
```

---

## 4. Secure Boot and UEFI Validation

The official base images use signed shim loaders and kernels. The signature comes from the Microsoft UEFI CA, or from an upstream distribution key (AlmaLinux, Red Hat, Canonical, Debian).

To check Secure Boot status and enroll MOK keys on installed systems, see the [Secure Boot & UEFI Guide](./secure-boot.md).

---

## Related Documentation

- [Download and install](/download)
- [Secure Boot & UEFI Guide](./secure-boot.md)
- [Manage images with bootc](./tunaos/bootc-usage.md)
- [TunaOS Security Policy](./tunaos/SECURITY.md)
