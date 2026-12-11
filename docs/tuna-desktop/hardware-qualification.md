---
sidebar_position: 25
title: "hardware qualification"
---

Every performance and lifecycle result Tuna Desktop has published so far was
measured in QEMU on a software renderer (llvmpipe) or on vkms. None of it says
anything about a physical GPU. [ADR 0008](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0008-v1-beta-track-and-release-scope.md)
accepts emulated evidence for v1; this page is how a person with a real
machine closes the gap ([#1049](https://github.com/tuna-os/tuna-desktop/issues/1049)).

## What is wanted

One run on each of: an **Intel** GPU, an **AMD** GPU, an **NVIDIA** GPU on the
proprietary driver, and the same NVIDIA GPU on **nouveau**. Run it on the
installed TunaOS image (Marlin) with both the GNOME and the Tuna Desktop
session available, on the machine's own display, not over SSH-only.

No "faster than GNOME" claim about GPUs is published until a paired run from
this runbook is posted on #1049 and a dated table is added under
[perf/](https://github.com/tuna-os/tuna-desktop/blob/main/docs/perf/README.md).

## Runbook

`scripts/tuna-hw-qualify` keeps the record. It needs only Python 3; install
`mesa-utils` (or `mesa-demos`) so the GL renderer is recorded.

1. **Record the machine** from a session on the GPU under test:

   ```sh
   scripts/tuna-hw-qualify init ~/tuna-hw-$(hostname)-$(date +%F)
   ```

   This captures the kernel, DMI vendor, product and BIOS version, each DRM
   card's PCI id, driver and driver version (`nvidia-smi` for NVIDIA), the GL
   renderer and every connector with its status and preferred mode.
2. **DRM smoke.** Log into the Tuna Desktop session on the physical seat, then
   record that it came up on the real card and output:
   `scripts/tuna-hw-qualify step DIR drm-smoke --result pass --note "..."`.
   `tuna-drm-smoke` itself drives vkms and is not a hardware test.
3. **Lifecycle checks.** Do each by hand and record the outcome. A step stores
   the connector topology before and after, so state the observation in
   `--note`.

   | Step | Do | Pass when |
   |---|---|---|
   | `vt-switch` | Ctrl+Alt+F3, log in, run a command, Ctrl+Alt+F2 (or the session's VT) | Desktop returns, windows and input intact, no compositor restart |
   | `suspend-resume` | `systemctl suspend`, wake | Session and lock screen restore, every output relit, no stuck frame |
   | `hotplug` | Unplug and replug a monitor (and a second one if present) | Windows re-home and return, outputs match `status` in `/sys/class/drm` |
   | `mixed-dpi` | Two outputs, one at scale 1 and one at 2 (or 1.5), drag a window across | Crisp on both, no tearing or wrong size |

   ```sh
   scripts/tuna-hw-qualify step DIR hotplug --result pass --note "DP-1 unplugged 3x"
   ```

4. **Paired performance.** Run the same workload under GNOME and then under
   Tuna Desktop, in that order, on the same boot-to-idle state. The workload
   is yours to choose but must be identical for both sessions and should
   follow [performance-baseline.yml](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/performance-baseline.yml)'s
   phases (idle, overview toggles, workspace switches, Alt+Tab, notifications).
   Wrap each in a command whose **last stdout line** is one JSON object of
   numeric metrics, with CPU and GPU time reported separately:

   ```sh
   scripts/tuna-hw-qualify step DIR perf-gnome -- ./my-workload gnome
   scripts/tuna-hw-qualify step DIR perf-tuna  -- ./my-workload tuna
   ```

   A command's output is kept in `DIR/<step>.log`; its exit status decides pass.
5. **Report.**

   ```sh
   scripts/tuna-hw-qualify report DIR
   ```

   `report` refuses a record that is incomplete, whose GL renderer is
   software (llvmpipe, softpipe, swrast, lavapipe) or whose DRM card is a
   virtual device (vkms, bochs, virtio_gpu, qxl and similar). Otherwise it
   writes `DIR/matrix-row.json` and prints one Markdown row.
6. **Post** the row and the `DIR` contents (record.json, step logs) as a
   comment on #1049. Do not edit the artifacts.

## Record format

`record.json` has `schema: "tuna-hw-qualification/1"`, `environment` (above)
and `steps`, a map of step name to `result` (`pass`, `fail`, `skip`), `note`,
`outputs_before`, `outputs_after` and, for commands, `command`, `exit` and
`metrics`. The matrix row carries GPU class (`intel`, `amd`,
`nvidia-proprietary`, `nvidia-nouveau`), PCI id, driver and version, kernel,
firmware, connected outputs, each step's result and the Tuna/GNOME ratio of
every metric both perf steps reported (below 1 means Tuna used less). This is
the row format the adoption tracker's
[#652](https://github.com/tuna-os/tuna-desktop/issues/652) support matrix
should adopt; it is defined here until that matrix has a schema.

A ratio from one machine is one data point: state the run count and do not
generalise to other GPUs.
