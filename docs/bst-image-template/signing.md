---
sidebar_position: 5
title: "signing"
---

CI signs every image it pushes. There are two kinds of signature:

| Signature | Set up | Who checks it |
| --- | --- | --- |
| Keyless (Sigstore) | Nothing: always on | Anyone, with `cosign verify` |
| Your own key | Steps below | Installed systems, before each update |

The keyless signature proves your repository's `build.yml` built the image,
but nothing checks it automatically. Installed systems only check signatures
when `/etc/containers/policy.json` says to, and keyless policies aren't
practical on bootc systems yet. If you want installed systems to refuse
unsigned updates, use your own key.

## Check the keyless signature

```sh
cosign verify ghcr.io/<owner>/<image>:latest \
  --certificate-identity-regexp '^https://github.com/<owner>/<image>/.github/workflows/build.yml@' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

## Sign with your own key

### 1. Make a key pair

On your own machine, in your repository. Use a strong password and keep it
in a password manager.

```sh
cd files/signing
cosign generate-key-pair      # writes cosign.key (private) and cosign.pub
```

> [!WARNING]
> **Never commit `cosign.key`.** `.gitignore` already excludes it. Back up the
> key and its password somewhere outside the repository. If you lose them, CI
> can't sign new images and installed systems will refuse every update (see
> [Changing the key](#changing-the-key)).

### 2. Give CI the private key

Add two repository secrets, `COSIGN_PRIVATE_KEY` and `COSIGN_PASSWORD`.

<details>
<summary>With the <code>gh</code> command line tool</summary>

```sh
gh secret set COSIGN_PRIVATE_KEY < cosign.key
gh secret set COSIGN_PASSWORD      # type the password
```

</details>

<details>
<summary>On the GitHub website</summary>

1. In your repository, open **Settings → Secrets and variables → Actions**.
2. Click **New repository secret**. Name it `COSIGN_PRIVATE_KEY` and paste
   the whole contents of `cosign.key` (the `.key` file, not `.pub`).
3. Add a second secret, `COSIGN_PASSWORD`, with the key's password.

</details>

### 3. Commit the public key and turn on the check

```sh
git add files/signing/cosign.pub
```

In `elements/custom/deps.bst`, add the line:

```yaml
  - custom/signing.bst
```

`custom/signing.bst` adds three files to the image:

| Path | What |
| --- | --- |
| `/usr/lib/pki/containers/<image>.pub` | your public key |
| `/etc/containers/registries.d/<image>.yaml` | reads signatures from GHCR, as `sha256-<digest>.sig` tags |
| `/etc/containers/policy.json` | Bluefin's policy, plus a rule: images from `ghcr.io/<owner>/<image>` need your signature |

Bluefin's existing rules stay in place. `scripts/setup.sh` already filled in
your repository name.

### 4. Tell the update tools to check

In `elements/custom/os-release.bst`, change `IMAGE_REF` from
`ostree-unverified-registry:` to `ostree-image-signed:`:

```yaml
  IMAGE_REF: "ostree-image-signed:docker://ghcr.io/<owner>/<image>"
```

### 5. Push

```sh
git commit -am "Sign the image with our cosign key"
git push
```

The **Build the image** run now has a **Sign the image (your key)** step. It
signs the image and then verifies it against `files/signing/cosign.pub`, so a
mismatched key fails the run. To check by hand:

```sh
cosign verify --key files/signing/cosign.pub ghcr.io/<owner>/<image>:latest
```

## Switch a system to the signed image

On the system:

```sh
sudo bootc switch --enforce-container-sigpolicy ghcr.io/<owner>/<image>:latest
sudo systemctl reboot
```

After the reboot, `bootc upgrade` only installs images signed with your key.
Anything else fails with:

```
Source image rejected: A signature was required, but no signature exists
```

Systems that switched before you added `custom/signing.bst` get the policy
with their next update. To check it's there:

```sh
cat /etc/containers/registries.d/<image>.yaml
jq '.transports.docker["ghcr.io/<owner>/<image>"]' /etc/containers/policy.json
```

## Changing the key

A system checks each update against the policy of the image it's currently
running, so a key change takes two builds:

1. Generate a new pair. Replace `files/signing/cosign.pub` with the new
   public key but leave the **old** private key in the secrets, then push.
   Systems verify this build with the old key and pick up the new policy.
2. Once your systems have updated and rebooted, set `COSIGN_PRIVATE_KEY` and
   `COSIGN_PASSWORD` to the new key and push again.

CI's own verify step fails on the first build, since the signature doesn't
match the new `cosign.pub`. Either let it fail that once, or temporarily
remove the `cosign verify --key` line from `build.yml`.
