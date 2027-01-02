---
sidebar_position: 35
title: "RFC 011 Phase 3 — runtime gate ledger"
---

Phase 3 provides the 12 gate types that queue manifests declare
(counted in [TIDEFORGE-READINESS.md](https://github.com/tuna-os/tunaos-packages/blob/main/docs/TIDEFORGE-READINESS.md)) for the
unified factory — once, for every family. Its gate, per the RFC: the
"not covered" set **shrinks monotonically**, and each row's removal cites
the run that covered it. This ledger is that record.

Two different claims live near each other; do not confuse them:

- a recipe declaration for a gate (`gates:` in `packages/*/package.yaml` —
  #445 added COSMIC's install and smoke declarations) states the promotion
  contract;
- a workflow implementation of a gate type means CI evaluates it.
  A declared gate without implementation is a contract that nothing checks.
  [TIDEFORGE-READINESS.md](https://github.com/tuna-os/tunaos-packages/blob/main/docs/TIDEFORGE-READINESS.md) flagged this condition:
  no recipe is legal for promotion without runtime gates.

| gate type | declared (×) | implemented in CI | evidence / next step |
|---|---:|---|---|
| container-build | 15 | ✅ | factory build matrix |
| mock-build | 10 | ✅ | factory build matrix (mock buildroots) |
| rpm-md-stage-install | 13 | partial | `Clean-install` jobs; per-family coverage not yet universal |
| apt-stage-install | 9 | partial | same |
| pacman-stage-install | 3 | partial | same |
| greetd-login | 12 | partial | Debian Sid amd64 niri only; green in [run 51540079503](https://github.com/tuna-os/tunaos-packages/actions/runs/51540079503): `greetd-login-gate.yml` boots a VM with the published niri/DMS debs, logs a test user in through greetd with a password, and fails unless niri stays up in that logind session on a KMS output. It does not cover arm64, the other families, or the DMS greeter and shell UI. Next step: add payloads as further callers of `vm-boot-and-judge.yml` |
| cosmic-session-smoke | 6 | partial | deb publish only, and no green CI run yet: `scripts/deb-cosmic-session-smoke.sh` starts the installed session headless in the publisher's `verify` container when a wave carries `cosmic-session`. It covers neither the RPM targets nor a real login; the VM version comes after greetd-login (shares the boot harness) |
| niri-session-smoke | 7 | partial | deb publish only; green for the Debian Sid debs on amd64 and arm64 in [run 51427048156](https://github.com/tuna-os/tunaos-packages/actions/runs/51427048156): `scripts/deb-niri-session-smoke.sh` starts the installed compositor headless in the publisher's `verify` container when a wave carries `niri`, and runs an X11 client when `xwayland-satellite` is installed. It does not cover the RPM and Arch targets, a real login or the DMS shell; the VM version comes after greetd-login (same) |
| xfce-wayland-session-smoke | 5 | ❌ | same harness, xfce session target |
| gnome-session-smoke | 5 | ❌ | `build-gnome50-verify.yml` did this for native GNOME until #430 retired it; port it from history, don't reinvent |
| plasma-session-smoke | 2 | ❌ | same harness, plasma session target |
| selinux-enforcing | 3 | ❌ | boots the stage-install VM with enforcing=1 and asserts no denials for the payload's scriptlets |

Counts come from the measurement in [TIDEFORGE-READINESS.md](https://github.com/tuna-os/tunaos-packages/blob/main/docs/TIDEFORGE-READINESS.md).
Recount when queue manifests change. Do not edit numbers from memory.

## Implementation order and the shared harness

Every ❌ row above is a *session* gate. They share one need (the container
smoke for COSMIC debs does not replace it): boot a
VM, reach a session or login manager, and judge it. The retired workflow
`build-gnome50-verify.yml` is the worked example (Lima VM, wait for GDM, verify
`gnome-shell` stability, scan journal for crash signatures). #430 removed it
from `.github/workflows/`; read its last version with
`git show ea532698^:.github/workflows/build-gnome50-verify.yml`.

The reusable form is `.github/workflows/vm-boot-and-judge.yml`. A caller names
the image, the packages, a provision script and a judge script; the judge's
exit status is the verdict, and the guest's journal is always an artifact.
`.github/workflows/greetd-login-gate.yml` is the first caller. The harness
(`scripts/vm/boot-and-judge.sh`) starts QEMU itself instead of Lima, because
niri refuses a software EGL device: the guest needs a virgl GPU, which the
host's llvmpipe draws. A new session gate adds a judge script and a caller job.

## Rules

- A row flips to ✅ only with a linked green run for a real
  payload. Record that run here in the same PR.
- Declared counts may grow as new recipes declare gates. The implemented
  column must never silently regress. Removal of a gate implementation
  needs edits to this ledger in the same PR.
- Automated promotion stays out of scope for Phase 3. It
  needs its own RFC with incident safeguards
  (`INCIDENT-repo-wipe-gnome.md`).
