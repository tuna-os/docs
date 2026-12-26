---
sidebar_position: 13
title: "Secure Boot"
---

Issue: [#315](https://github.com/tuna-os/brussels/issues/315). Policy:
[tuna-os/tunaOS#4955](https://github.com/tuna-os/tunaOS/issues/4955). The
full design, with sources, is `installer-medium/docs/SECURE-BOOT.md` in
tuna-os/tunaOS.

This page tells you what the publish job signs, what it does not sign, and
what no test has shown yet.

## The chain

Brussels is a `tunaos-key` image. The boot chain is:

1. The firmware starts shim. Microsoft signed that shim for Fedora.
2. shim starts systemd-boot. The file name is `grubx64.efi`, because shim
   looks for that name. The tunaOS key signed it.
3. systemd-boot starts the kernel. shim checks the kernel against the tunaOS
   certificate.

A PC does not know the tunaOS certificate. The owner of the PC adds it one
time, in MokManager, from the file `tunaos-secure-boot.cer` on the ESP. A
virtual machine with no keys gets the key bundle from systemd-boot with no
prompt.

## What the publish job does

BuildStream does not sign. BuildStream keeps each source in its cache, and
CI publishes that cache to GHCR. A key in the build becomes public.

So `build-multirunner.yml` adds the signed files as one layer, in a job of
its own (tuna-os/brussels#352). Three jobs, only on `main` and `stable`:

1. `build_final` builds and lints the image. It has no environment and no
   key. It pushes the unsigned image by digest to
   `ghcr.io/tuna-os/brussels-staging`. No system tracks that name. It keeps
   the variant file trees as a workflow artifact.
2. `secure_boot_sign` is the only job with `TUNAOS_SB_KEY` and
   `TUNAOS_SB_CERT`. It checks out `installer-medium/secure-boot` of
   tuna-os/tunaOS at a pinned commit and nothing of this repository. It
   pulls the digest of the unsigned image and runs `image/sign-image.sh`.
   That script reads the image as files and never starts it. The job
   pushes the result by digest to the same name.
3. `publish` has no key. It pulls the signed digest and runs
   `image/verify-image.sh`. That script uses `sbverify` with the certificate
   from the tunaOS repository. The job builds the variant images on top and
   runs `image/verify-image.sh` on each of them. Then it pushes the public
   tags.

`tests/pytest/test_secure_boot_environment.py` holds `secure_boot_sign` to a
short list of steps. A job that reads the key must not run `just`,
BuildStream, chunkah or another container. It must not use an action other
than the pinned tunaOS checkout.

### The snakeoil signature

The junction of gnome-build-meta signs systemd-boot with its `VENDOR` key. That
key is a public test key, the snakeoil key: the private part is in the
gnome-build-meta repository. A signature from it proves nothing. Before
this change each published image had that signature.

`sign-image.sh` removes it before it signs. The check step gets
`--reject-cert` with the snakeoil certificate
(`tests/fixtures/secure-boot/`). The step fails when a boot file verifies
against that certificate.

A publish run with no key fails. The push, the cosign signature and the
promotion use the digest that has the layer.

The layer holds these files:

| File | Content |
|---|---|
| `/usr/lib/systemd/boot/efi/systemd-bootx64.efi.signed` | systemd-boot with the tunaOS signature |
| `/usr/lib/systemd/boot/efi/systemd-bootx64.efi` | systemd-boot with no signature |
| `/usr/lib/modules/<version>/vmlinuz` | the kernel with the tunaOS signature |
| `/usr/lib/tunaos/secure-boot/shimx64.efi`, `mmx64.efi` | the Fedora shim and MokManager |
| `/usr/lib/tunaos/secure-boot/tunaos-secure-boot.cer` | the public certificate |
| `/usr/lib/tunaos/secure-boot/keys/auto/` | the key bundle for systemd-boot |
| `/usr/lib/tunaos/secure-boot/mode` | the text `tunaos-key` |
| `/usr/lib/tunaos/secure-boot/provenance.toml` | the pin of the shim |
| `/usr/bin/tuna-secure-boot` | the helper for the installer |

## The shim

tunaOS builds no shim. The layer holds `shim-x64-16.1-7` from Fedora, byte
for byte. Dakota uses the same file. The pin is `image/shim.toml` in the
tunaOS repository: the Koji URL, the sha256, the source package and the
licence (BSD-3-Clause). The upstream is `rhboot/shim`.

## What has no signature

Be exact about the limits.

- **The initramfs and the kernel command line.** The image has no UKI. The
  boot entry names a kernel, an initramfs and a command line. Only the
  kernel has a signature. The command line holds the composefs digest of
  the root. A person who can write to the ESP can change the initramfs or
  the digest. Secure Boot does not stop that.
- **Kernel modules.** They still have the snakeoil `MODULES` signature from
  the junction. The kernel does not enforce module signatures. Change this
  before an image turns lockdown on.
- **The fallback workflow.** `build-and-publish-xfce-linux.yml` gets no key,
  so it cannot add the layer. A step there stops the push while the loader
  still has the snakeoil signature. Use it to build, not to publish.
- **The live ISO.** `xfce-linux/src/build-iso.sh` copies the systemd-boot
  with no signature. The ISO boots with Secure Boot off, as before.
- **The installed ESP.** bootc copies the signed systemd-boot only. A
  system from the old installer has no shim on its ESP. It boots with
  Secure Boot off, or with the tunaOS key in the firmware. The new
  installer daemon must copy shim (tuna-os/fisherman#521).

## Who can use the key

The key is the secret `TUNAOS_SB_KEY`. The certificate is the secret
`TUNAOS_SB_CERT`. One step of one job, `secure_boot_sign`, gets them, and
that job runs no code of this repository. A runner gives the secrets of a
job to every process of the job. The job is the boundary, not the step.
For this reason the build and the publish run in other jobs.

A pull request from a fork gets no secret.

### The target

The two secrets belong to the GitHub environment `secure-boot-signing` of
this repository. GitHub gives an environment secret only to a job that names
the environment. The branch policy of the environment admits `main`
only, and GitHub rejects a job that names the environment on any
other branch. A workflow on a branch thus cannot read the key.

The `secure_boot_sign` job in `build-multirunner.yml` names the environment
on `main` and `stable`. On any other ref the name is empty, so a branch dispatch still
builds, with no environment and no key.
`tests/pytest/test_secure_boot_environment.py` fails if a workflow reads the
two secrets in any other job.

### The state on 2026-11-25

- The environment exists in tuna-os/tunaOS, tuna-os/tromso and
  tuna-os/brussels, with the branch policy `main`.
- The environment holds no secret yet. `TUNAOS_SB_KEY` and `TUNAOS_SB_CERT`
  are still organisation secrets, and the three repositories can read them.
- A person with write access can still add a workflow on a branch. That
  workflow can read the key until the owner moves it.

### What the owner must do

GitHub does not give a secret back, so only a person who has the key file
can move it. The owner runs `tunaos-secure-boot-lockdown.sh` with the key
file from the backup. For each of the three repositories the script sets
the two secrets in the environment. Then it deletes the two organisation
secrets. After that step, make sure that the next publish run on `main`
passes the step `Add the Secure Boot layer`. The workflow needs no change,
because an environment secret has the same name.

### The limits that stay

- `promote-stable.yml` moves the branch `stable` and starts this build on
  it. The environment does not admit `stable`, so GitHub rejects
  `secure_boot_sign` there. This is safe: no branch `stable` exists on
  2026-11-25, and no ruleset protects that name. Before the first
  promotion, change `promote-stable.yml` to promote the tested digest with
  no second build, as Tromsø does. Do not admit `stable` again. A person
  with write access could create that branch and sign from it.
- The environment has no required reviewers. A change that merges to `main`
  can use the key with no second approval.
- The same key signs systemd-boot and the kernel. On a machine that gets
  the key bundle, that key is also the platform key. The key has no offline
  root.
- The key signs the systemd-boot and the kernel that the build gives it.
  The build takes parts from remote caches that tuna-os does not operate,
  and BuildStream checks no signature on them. The signature thus does not
  prove that a boot file came from its pinned source. See "Remote Build
  Caches" in [`SECURITY.md`](https://github.com/tuna-os/brussels/blob/main/SECURITY.md).

## What a test has shown

| Claim | State |
|---|---|
| `sign-image.sh` and `verify-image.sh` work on the published Brussels image | Shown with a throwaway key, on a local machine. See tuna-os/tunaOS#4963. |
| The publish job signs with the real key | Shown with the single-job layout: run 46641629516 (2026-12-01) passed `Add the Secure Boot layer`. The split into `secure_boot_sign` (#352) has not run yet. |
| The image boots with Secure Boot on | Not shown. |
| MokManager accepts the certificate on a PC | Not shown. |

### Image-installer runs, 2026-12-22

All of these runs of `image-installer.yml` had Secure Boot off.

- Runs 51035491053 and 51178249746 passed.
- Runs 51198760314 and 51199444044, which ran later, passed install and
  unlock. Then they found no user session after login. They ran after the
  greetd and regreet image of #424 was published.
- The tunaOS pin of the workflow has moved to the harness fix for that login
  (tuna-os/tunaOS#6082). No run has shown the fix yet.
- The published image can still preselect a session other than XFCE at the
  greeter (#481 is open). Until that changes, a green login stage does not by
  itself prove that XFCE started.
