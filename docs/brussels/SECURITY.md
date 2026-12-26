---
sidebar_position: 4
title: "Security"
---

## Supported Versions

Only the latest release is actively supported.

| Version | Status |
|---|---|
| Latest release | ✅ Supported |
| Older releases | ❌ Unsupported — upgrade to latest |
| `main` branch | ⚠️ Best effort (development) |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Instead, report them privately via GitHub Security Advisory.

1. Go to the repository's **Security** tab
2. Click **Report a vulnerability**
3. Fill out the form with details of the issue

You can expect an acknowledgement within 48 hours and a resolution within 90 days.

## Image Signatures

CI signs the OCI images with cosign and no key. See
[`docs/signing.md`](https://github.com/tuna-os/brussels/blob/main/docs/signing.md) for the check and its limits. An
installed system does not enforce this signature.

## Secure Boot Signing Key

The tunaOS Secure Boot key signs systemd-boot and the kernel in the publish
job. The secrets are `TUNAOS_SB_KEY` and `TUNAOS_SB_CERT`.

- The key belongs in the GitHub environment `secure-boot-signing`. The
  branch policy of that environment admits `main` only. A workflow on any other branch cannot read an environment secret.
- Only the `secure_boot_sign` job of `build-multirunner.yml` names that
  environment. It checks out only the pinned tunaOS tooling. It runs no
  code of this repository, no BuildStream and no chunkah. It never starts
  the image. The build (`build_final`) and the publish (`publish`) have no
  key. A test fails if another job reads the two secrets. It also fails if
  the Secure Boot job runs a step outside its short list.
- State on 2026-11-25: the environment exists, but the two secrets are still
  organisation secrets. The owner must run `tunaos-secure-boot-lockdown.sh`
  with the key file. The script sets the environment secrets and deletes the
  organisation secrets. Until then, a workflow on a branch can read the key.

See [`docs/secure-boot.md`](https://github.com/tuna-os/brussels/blob/main/docs/secure-boot.md) for the details and the
limits.

## Remote Build Caches

The publish build does not make each part of the image from source.
BuildStream asks a remote cache for a part by its cache key, and builds the
part only when no cache has it. `buildstream-ci.conf` and `project.conf`
name the servers:

- `cache.projectbluefin.io`, the cache of projectbluefin/dakota
- `gbm.gnome.org`, the cache of gnome-build-meta
- `cache.freedesktop-sdk.io`, the cache of freedesktop-sdk

Know these limits before you trust an image:

- BuildStream checks no signature on a part from a cache, and the build does
  not make that part again. A person who can write to one of these servers
  can thus change files in the image. No commit in this repository changes.
- tuna-os operates none of these servers. This repository has no record of
  who can write to them.
- The parts are not small. In run 47690150471, 570 parts came from
  `cache.projectbluefin.io`. The compiler, the C library, sudo, polkit and
  the display manager were among them.
- The cosign signature and the Secure Boot signature cover the image that
  the build made, with these parts in it. They do not prove that a part came
  from its pinned source.

The multirunner build only reads from these servers.
`tests/pytest/test_remote_cache_trust.py` fails when the build configuration
names a server that this section does not.

## Disclosure Policy

- Report vulnerabilities to the maintainers through a private channel first.
- The maintainers prepare a fix before public disclosure.
- The maintainers disclose the issue after they release a fix or after 90 days,
  whichever is sooner.
