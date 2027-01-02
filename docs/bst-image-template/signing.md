---
sidebar_position: 8
title: "Signing with your own key"
---

CI already signs every image without a key (Sigstore keyless), and nothing
to set up. Anyone can check that signature:

```sh
cosign verify ghcr.io/<owner>/<image>:latest \
  --certificate-identity-regexp '^https://github.com/<owner>/<image>/.github/workflows/build.yml@' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

But computers don't check it before updating. If you want them to refuse
any update you didn't sign, sign with your own key as below.

## Set it up

1. **Make a key pair**, in your clone. Use a strong password, and back up
   the key and password outside the repository: without them, computers
   refuse every update.

   ```sh
   cd files/signing
   cosign generate-key-pair      # cosign.key (private), cosign.pub (public)
   ```

   Never commit `cosign.key`. `.gitignore` already leaves it out.

2. **Give CI the private key** as two repository secrets,
   `COSIGN_PRIVATE_KEY` (the whole `cosign.key` file) and `COSIGN_PASSWORD`.
   On GitHub: **Settings → Secrets and variables → Actions → New repository
   secret**. Or:

   ```sh
   gh secret set COSIGN_PRIVATE_KEY < cosign.key
   gh secret set COSIGN_PASSWORD
   ```

3. **Turn on the check in the image.** Add `- custom/signing.bst` to
   `elements/custom/deps.bst`, and in `elements/custom/os-release.bst`
   change `IMAGE_REF` to start with `ostree-image-signed:`:

   ```yaml
     IMAGE_REF: "ostree-image-signed:docker://ghcr.io/<owner>/<image>"
   ```

4. **Commit and push**, with the public key:

   ```sh
   git add files/signing/cosign.pub
   git commit -am "Sign the image with our key"
   git push
   ```

The build now has a **Sign the image (your key)** step, which also checks
the signature against `cosign.pub`.

`custom/signing.bst` puts your public key in
`/usr/lib/pki/containers/<image>.pub`, tells containers to read signatures
from GHCR (`/etc/containers/registries.d/<image>.yaml`), and adds one rule
to Bluefin's `/etc/containers/policy.json`: images from
`ghcr.io/<owner>/<image>` need your signature.

## Switch a computer to the signed image

```sh
sudo bootc switch --enforce-container-sigpolicy ghcr.io/<owner>/<image>:latest
sudo systemctl reboot
```

From then on, an unsigned update fails with "A signature was required".
Computers that switched earlier get the policy with their next update.

## Changing the key

A computer checks each update with the policy of the image it runs now, so
a new key takes two builds:

1. Replace `files/signing/cosign.pub` with the new public key, but keep the
   **old** private key in the secrets, and push. (CI's own check fails on
   this build; that's expected.)
2. Once your computers have updated and rebooted, put the new key in
   `COSIGN_PRIVATE_KEY` and `COSIGN_PASSWORD`, and push again.
