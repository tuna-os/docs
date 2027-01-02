---
sidebar_position: 33
title: "Bare-metal hardware qualification"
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

## Touchpad gestures (optional)

For a machine with a touchpad, in the installed Tuna Desktop session with
default settings. CI proves these gestures through libinput on an emulated
clickpad only (`D-TOUCHPAD-SWIPE`, `D-TOUCHPAD-PINCH-HOLD` and, on the
installed image, `V-TOUCHPAD-SWIPE`). Ledger row
[P-IN-02](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-IN-02.md) passes on that emulated clickpad; a run on a
physical touchpad is a follow-up tracked on
[#2825](https://github.com/tuna-os/tuna-desktop/issues/2825).

| Do | Pass when |
|---|---|
| Three fingers up, then down | The overview follows the fingers and opens, then closes |
| Three fingers left, then right | The workspaces follow the fingers to the next one, then back |
| Three fingers up slowly, stop short of half way, rest, lift | The overview settles back closed |
| A short, quick three-finger flick up | The overview opens |
| Two-finger pinch in an application that zooms, such as Image Viewer | The content zooms with the fingers |
| Two-finger scroll in a long page, lift, then rest two fingers while it coasts | The scroll stops |

Post each result, failures included, on
[#2825](https://github.com/tuna-os/tuna-desktop/issues/2825) with the
touchpad's name from `libinput list-devices`, the kernel (`uname -r`), the
libinput version (`libinput --version`) and the image digest.
`scripts/tuna-hw-qualify` has no step for this, and `report` does not need it.

## Real-time clock (optional)

For any machine with a hardware clock, in the installed Tuna Desktop session.
CI proves only that the clock is kept in UTC (`G-DATETIME-RTC`) and that a
time zone survives a restart (`V-DATETIME-PERSIST`), both in a VM; how well a
physical clock keeps time while the machine is off is what ledger row
[P-ST-07](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-ST-07.md) lacks.

1. With the network connected, run `timedatectl show`. It must say
   `NTPSynchronized=yes` and `LocalRTC=no`.
2. Compare the hardware clock with the system clock and record both numbers:

   ```sh
   cat /sys/class/rtc/rtc0/since_epoch; date +%s
   ```

3. In Settings, Date & Time, choose a time zone other than the current one and
   turn on Seconds, so that the panel clock can be read to the second.
4. Disconnect the network so that it stays off at the next boot (unplug the
   cable, turn Wi-Fi off). Otherwise NTP corrects the clock before you read it.
5. Power off fully, not suspend, for at least 8 hours.
6. Boot with the network still disconnected and log in. Compare the panel
   clock with an independent reference, such as a phone on network time.
   Record the offset in seconds and the hours powered off.
7. Run `timedatectl show` again, before you reconnect. `NTPSynchronized=yes`
   now means that NTP corrected the clock, and the run does not count.

It passes when the chosen zone is kept, `LocalRTC` is still `no` and the
offset is at most 5 s. The 5 s threshold is this project's own choice, not a
GNOME requirement.

Post each result, failures included, on
[#1049](https://github.com/tuna-os/tuna-desktop/issues/1049) with the machine
model and the image version. `scripts/tuna-hw-qualify` has no step for this,
and `report` does not need it.

## GPU reset recovery (amdgpu)

An optional, attended run for
[#2295](https://github.com/tuna-os/tuna-desktop/issues/2295): does the session
survive a real GPU reset? It is the evidence that ledger row
[P-SY-18](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-SY-18.md) lacks. A virtual GPU does not count, and neither
does the proof that injects a reset status (`D-GPU-RESET`): no GL call fails
in either.

1. Save all work. Use a machine whose session, and at worst whose uptime, may
   be lost.
2. Have ssh access to it, with root, from a second machine. The recorder runs
   there, so it outlives the session.
3. Log into the installed Tuna Desktop session on the physical seat.
4. From that session, record the machine:

   ```sh
   scripts/tuna-hw-qualify init DIR
   ```

   `record.json` lists each card and its driver; note the `amdgpu` card that
   drives the display (`cardN`), and the session user's `id -u`.
5. Open at least two native Wayland windows and one X11 window, with content
   you will recognise.
6. **Unlocked reset**, as root over ssh:

   ```sh
   scripts/tuna-hw-qualify gpu-reset DIR --state unlocked --card cardN --uid UID --yes
   ```

   It triggers one reset, waits up to 30 s for the recovery line and a few
   seconds more for a second one, and saves the compositor and kernel logs.
7. Look at the screen before you touch anything: are all the windows there?
   Then use each one: does it draw again? Record it, naming every surface that
   stayed blank until its next change:

   ```sh
   scripts/tuna-hw-qualify gpu-reset DIR --state unlocked --observed pass --note "..."
   ```

   X11 windows, cursors, drag icons and non-reactive popups are the surfaces
   P-SY-18 already expects to stay blank until they change. List them too.
8. Lock the session with Super+L and wait for the lock screen.
9. **Locked reset**, as root over ssh, while you watch the screen:

   ```sh
   scripts/tuna-hw-qualify gpu-reset DIR --state locked --card cardN --uid UID --yes
   ```

10. Check that the lock screen stays up and that no window content is seen at
    any moment. Unlock, check the windows as in step 7, and record it with
    `--state locked --observed pass|fail --note "..."`.
11. Check that `kernel` and `mesa` are filled in for both steps in
    `record.json`; the recorder says so when it could not read the Mesa
    version. Fill in only that by hand.
12. Attach `DIR` to #2295, failures included. `report` needs the other steps
    of the runbook above, so it is not required here.

It is a **fail** when any of these happens:

- there is no recovery line, or more than one, for one reset;
- the compositor panics, exits or is restarted (its PID changes);
- a window is gone, or stays blank after it has drawn new content;
- the session unlocks, the lock screen does not come back, or any window
  content shows while it is locked.

The recorder decides the first two. The others are yours: until you record an
observation, `report` shows the step as `unobserved`, not as a pass. A step is
recorded once; for another attempt, `init` a new directory and keep the old
one. If the machine hangs, the step stays recorded as a fail.

The recorder refuses, and resets nothing, without `--yes`, without root, on a
card whose driver is not `amdgpu`, when
`/sys/kernel/debug/dri/N/amdgpu_gpu_recover` does not exist, or when the user
does not have exactly one running compositor. No other subcommand resets a GPU.

## Cursor under memory pressure (#1931)

An optional, attended run for
[#1931](https://github.com/tuna-os/tuna-desktop/issues/1931), slice (d)(iii)
of [ADR 0015](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0015-off-main-loop-hardware-cursor.md): does the pointer keep
following the hand while the compositor's main loop stalls? The proofs on vkms
and in QEMU cannot answer it, because they have no real memory or I/O
pressure.

1. Use a machine with a physical GPU and a mouse or touchpad. Set
   `TUNA_HW_CURSOR=1` and `TUNA_COMPOSITOR_STATE=/run/user/<uid>/tuna-compositor-state.json`
   (an absolute path, with your numeric uid) in the environment of
   `tuna-compositor` ([where they are read](https://github.com/tuna-os/tuna-desktop/blob/main/docs/environment.md)), then log into
   the installed Tuna Desktop session on the physical seat. The state file is
   opt-in and not set in an ordinary session, so without the second variable
   step 2 has nothing to read. Save all work first.
2. Confirm the flag took effect. In a terminal:

   ```sh
   ps -L -p "$(pidof tuna-compositor)" -o comm= | grep -x tuna-input
   jq '.cursor_planes' "/run/user/$(id -u)/tuna-compositor-state.json"
   ```

   The first command must print `tuna-input`. In the second, at least one
   entry should have `"in_use": true` while the pointer is over the desktop.
   An entry with a `fallback` reason is an output that kept the composited
   cursor; record the reason.
3. Open several windows, one of them a video or an animation, so a lagging
   frame is visible.
4. Put the machine under heavy memory and I/O pressure, for example two
   parallel `cargo` builds, or `stress-ng --vm 4 --vm-bytes 90% --hdd 2`, until
   memory PSI (`cat /proc/pressure/memory`) shows `some avg10` above 50. Keep
   a second machine on ssh to stop the load.
5. For at least a minute, sweep the pointer across the screen and over the
   windows. Windows may lag. Record whether the pointer ever stops, jumps
   back or disappears, and for how long, from a phone video of the screen if
   needed.
6. With the load still running, check that the main loop is stalling at all:
   `ps -L -o tid,stat,comm -p "$(pidof tuna-compositor)"` shows the
   compositor's main thread in state `D` between frames, and `journalctl -b`
   shows libinput's `event processing lagging behind` lines. Without them the
   pressure was too light to count.
7. Stop the load and log out. The flag is read when the compositor starts,
   so log in again with `TUNA_HW_CURSOR` unset (keep
   `TUNA_COMPOSITOR_STATE`), and repeat steps 3 to 6, including the load of
   step 4, so the main loop stalls again. Note the difference.

Record, for the flag on and off: the `tuna-input` thread (present or not),
`cursor_planes` (`in_use` and any `fallback`), memory and I/O pressure
(`/proc/pressure/*`), the longest time the pointer stood still, the longest a
window lagged, and the machine and image version. Post the result on #1931,
failures included. It is a **pass** when the pointer follows the hand
throughout with the flag on while windows lag, and a **fail** when it stops
for longer than a frame or two while the main thread is in `D`.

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

The optional steps `gpu-reset-unlocked` and `gpu-reset-locked` hold the
recorder's `result` and `reason`, `recovery_count`, `recoveries` (each line's
`status` and `robust`), `pid_before`, `pids_after`, `kernel`, `mesa`, `notes`
and the operator's `observation` (`result` and `note`, or null). A record
without them is complete.

A ratio from one machine is one data point: state the run count and do not
generalise to other GPUs.
