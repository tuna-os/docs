---
sidebar_position: 13
title: "Benchmarks: Tuna against GNOME Shell"
---

How much memory, CPU time, wakeups and (on real hardware) power Tuna Desktop
uses compared with GNOME Shell 51, measured the same way on both. Real-hardware
runs are tracked in [#1518](https://github.com/tuna-os/tuna-desktop/issues/1518).

Two benchmarks share one workload:

| | VM A/B | Real hardware |
|---|---|---|
| Script | [`scripts/bench-vs-gnome`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/bench-vs-gnome) | [`scripts/himachal-bench.sh`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/himachal-bench.sh) |
| GNOME | Dakota (`ghcr.io/projectbluefin/dakota:stable`), with default extensions and with extensions disabled | Utah (GNOME 51 on Fedora) |
| Tuna | Ohio (`ghcr.io/tuna-os/ohio:stable`) | Ohio |
| What differs | only the desktop: Ohio is Dakota with GNOME Shell replaced by Tuna | the whole OS (kernel, Mesa, power tooling) |
| Measures | RAM, CPU, wakeups, start-up | the same, plus RAPL and battery power |
| Runs | CI ([`bench-vs-gnome.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/bench-vs-gnome.yml)) on every release, or locally | by hand, on battery |

Both run [`scripts/lib/bench_workload.py`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/lib/bench_workload.py)
as root on the measured machine. It is standard-library Python, so one file
runs on GNOME OS, Fedora and anywhere else.

## Workload

The workload drives the logged-in session through a uinput keyboard and mouse
(virtual devices, so both compositors receive them through libinput like real
hardware). It starts its own GTK 4 / libadwaita windows in the session through
the user's systemd manager, so no flatpak or app version differs between
desktops. Phases, in order:

| Phase | What happens | Length |
|---|---|---|
| settle | wait 120 s after `graphical-session.target`, then until the desktop uses &lt; 3% of a CPU for 10 s (at most 180 s more) | ≈ 2–5 min, not measured |
| `idle1` | nothing | 300 s |
| `overview` | 50 × (Super, 1 s, Super, 1 s): overview open and close | ≈ 105 s |
| `windows` | 10 GTK windows (a header bar and a 60-row list each) opened 1.5 s apart, 5 s shown, closed 1 s apart | ≈ 33 s |
| `appgrid` | 5 × (Super+A, wheel 4 notches down and up, Page Down ×2, Page Up ×2, Super+A) | ≈ 35 s |
| `typing` | a maximised GTK text editor; click into it; type a fixed English text at about 12 characters a second | 60 s |
| `spinner` | one small window whose text spinner changes ten times a second, as a terminal spinner does | 60 s |
| `scroll` | a fullscreen window scrolls lines of blocks by 8 px a frame, damaging all of it | 30 s |
| `repaint` | a fullscreen window changes every pixel each frame (close greys, so nothing flashes) | 30 s |
| `small_damage` | the control: the same window changes only a 60×60 patch in its middle | 30 s |
| `idle2` | nothing | 300 s |

The last three before `idle2` use the workload's own `wl_shm` client
(`bench_workload.py --client`), not GTK, so the damage is exactly what the
table says. It commits a frame, waits for that frame's callback and commits
the next, so a desktop that is slow to let it draw shows as fewer updates.
Its buffer has the window's logical size (scale 1) on both desktops.
`summary.json` records the size and whether the window was fullscreen. The
report shows the size, and leaves out a paint phase whose window did not map or
was not fullscreen, or whose screen blanked. The
method (updates, callback latency and CPU per update under scrolling and full
repaint) follows the one [Strata Shell](https://github.com/GlitchSlayed/Strata-Shell)
published; the code is our own.

Every phase starts from the desktop with the overview closed: GNOME without
Dakota's extensions and Tuna both open the overview at login, while Dakota
with its extensions does not, so before each phase the workload presses
Escape twice, a second apart (from the app grid, the first goes back to the
window picker; on the desktop, Escape does nothing). The host takes a
`start-<phase>` screendump right after, and `org.gnome.Shell.OverviewActive`
(which GNOME Shell and Tuna both export) is recorded before every phase.

Both desktops use the same keys: Tuna implements GNOME's overlay key and
`toggle-application-view` from the same gsettings. An idle and suspend
inhibitor (`org.gnome.SessionManager.Inhibit`, flags 4|8, implemented by
gnome-session on GNOME and by the compositor on Tuna) is held for the whole run
so neither desktop blanks, locks or suspends during the five-minute idle
phases; `org.gnome.ScreenSaver.GetActive` is recorded after each phase to
check it.

The workload checks itself: the number of windows that mapped and the number
of characters the editor received (against the number typed) are in
`summary.json` and in the report's *Workload checks* table. In the VM the host
also takes a screendump at fixed moments (overview open, app grid open and
scrolled, windows open, end of typing) into `measured/shots/`.

## Metrics

Per phase, in `summary.json`:

| Metric | Source |
|---|---|
| Desktop memory: PSS, RSS, USS (private clean + dirty) at the end of the phase, and peak PSS | `/proc/PID/smaps_rollup`, every 5 s |
| Desktop CPU-seconds (utime + stime) and context switches | `/proc/PID/stat` and `status`, every second; a process that exits counts up to its last sample |
| Session memory: PSS of every process of the user | `smaps_rollup` |
| System: MemAvailable, used memory (MemTotal − MemAvailable), busy CPU-seconds and utilisation, interrupts and context switches per second | `/proc/meminfo`, `/proc/stat` |
| Per-process and per-thread attribution | CPU time and voluntary switches by desktop process and thread name in idle1, overview and appgrid (`summary.json`); `bench_parity.py` prints Tuna's largest as `TOP` lines |
| Acknowledged updates per second, frame callback p95 and desktop CPU ms per update (`scroll`, `repaint`, `small_damage`): `workload.updates_per_s`, `frame_callback_p95_ms`, `desktop_cpu_ms_per_update` | the client's own commit and frame callback times (`CLOCK_MONOTONIC`); desktop CPU time between two samples taken around the same window, divided by the updates in it |
| Desktop wakeups per second | voluntary context switches summed over every thread (`/proc/PID/task/*/status`): each voluntary sleep ends in one wakeup. Works on any kernel; GNOME OS has no tracefs hist triggers and no `perf` |
| powertop wakeups per second, desktop and whole system | `powertop --csv` over the middle of each idle phase where powertop is installed (GNOME OS has it), saved as `powertop-idle*.csv` |
| Presented frames (page flips) per overview transition and per phase | the kernel's `drm_vblank_event_delivered` tracepoint, read from the tracefs trace buffer: one event per completed page flip on any driver (virtio-gpu included), so GNOME and Tuna are counted the same way and a desktop that renders faster than the display rate shows it (#1542). `None` in `summary.json` where tracefs or the event is unavailable |
| Start-up | from the logind session's creation (GDM login) to `graphical-session.target` active in the user's manager; also each desktop unit's own time |
| Power (`--power`, hardware only) | `/sys/class/powercap/intel-rapl:*/energy_uj` (package, core, uncore, psys) and the battery's `power_now` (or `current_now × voltage_now`) and `energy_now`, every second |
| Package C-states (`--power`): `power_states.package_cstates`, the counts each state gained in the phase, and `deepest_package_cstate`, the deepest one that gained any (0, shown as `none`, when the package entered none) | `/sys/kernel/debug/pmc_core/package_cstate_show`, at the start and end of the phase |
| Frame buffer compression and panel self refresh (`--power`): `power_states.i915_fbc_status` and `i915_edp_psr_status` | `/sys/kernel/debug/dri/*/`, 5 s into the phase (in `typing` and `spinner`, 5 s after the window is up) and every 30 s after (reading them wakes the GPU); the latest is kept |

A `power_states` value is `unreadable` where debugfs or the file is absent
(not an Intel GPU, the `xe` driver without these files, or kernel lockdown
under Secure Boot). The FBC and PSR status is `not sampled` when a phase's load
ran for less than 5 s.

The **desktop processes** are the ones that make up each desktop, matched by
executable among the session user's processes:

- **GNOME:** `gnome-shell`, its `Xwayland`, `mutter-x11-frames`,
  `gnome-shell-calendar-server`, `gnome-shell-portal-helper` and the `gjs`
  `org.gnome.Shell.*` services (Notifications, ScreenSaver).
- **Tuna:** its shell (`runa-tuna`, or `tuna-shell-gtk` where Runa can't
  draw) and every other `tuna-*` process (`tuna-compositor`,
  `tuna-ibus-bridge`, `tuna-x11-frames`,
  `tuna-wallpaper-svg`) except `tuna-session` and `tuna-greeter`, and its
  `Xwayland`.

The session managers (`gnome-session*`, `tuna-session`) and ibus are kept in
groups of their own (`session_manager`, `ibus` in `summary.json`), so the
desktop groups compare the same roles. `processes.json` lists every process
of the session at the end of each phase, for audit.

A Tuna run in which a phase had no shell fails, as its figures would leave out
the shell's cost. Which shell ran is `meta.tuna_shell` in `summary.json`, a
column of *Workload checks*, and `tuna_shell=` in the parity check's `SUMMARY`
line. A run also fails if a first-run assistant (`gnome-initial-setup` or
`tuna-setup`) is open once the session has settled: its window would be in the
overview of one desktop only. Runa became the default on 2026-12-30: of the runs recorded under
[Results](#results), only [VM, 2026-12-30, Runa](#vm-2026-12-30-runa) measured
it, and the others the GTK shell.

## VM A/B

```sh
scripts/bench-vs-gnome all /var/tmp/bench-results     # install both, 3 runs each, report
scripts/bench-vs-gnome report /var/tmp/bench-results  # re-print the tables
```

`all` installs each published image with its own `bootc install to-disk`
(composefs, systemd-boot, btrfs: the flags of Ohio's
`just generate-bootable-image`), run through
[`bcvk to-disk`](https://github.com/bootc-dev/bcvk) inside a throwaway KVM
guest booted from that image's own kernel, so both images install the same
way whatever the host kernel is (`INSTALL_VIA=podman` installs on the host
instead). It then, offline, adds the `bench` user,
GDM automatic login for it, sshd with a generated root key and
`gnome-initial-setup-done`, with the assistant's user service masked, after
[Ohio's desktop-proof preparation](https://github.com/tuna-os/ohio/blob/testing/scripts/desktop-proof-prepare.sh).
Every run boots a fresh copy-on-write overlay of that disk twice in the same
QEMU configuration:

1. **Warm-up boot:** first-boot work happens here. Waits for the session,
   then 120 s. For `dakota-noext` it sets
   `org.gnome.shell disable-user-extensions true` (and records the extension
   state of every variant in `warmup/extensions.txt`), then powers off.
2. **Measured boot:** GDM logs `bench` in; the workload runs; results,
   journal and screendumps are copied out.

Runs are interleaved (Dakota, Dakota without extensions, Ohio, then again),
so drift on the host lands on every variant alike.

| QEMU setting | Value |
|---|---|
| Machine | `q35`, KVM, `-cpu host` |
| vCPUs, RAM | 4, 8 GiB (`VM_CPUS`, `VM_MEM`) |
| GPU | `virtio-vga` at 1920×1080, no virgl (`BENCH_GPU=virgl` uses `virtio-vga-gl` with `egl-headless` where the host has a GPU) |
| Firmware | OVMF, no Secure Boot |
| Network | user-mode with `restrict=on`: only the forwarded ssh port; no updates, flatpak installs or NTP during runs |
| Input | none from QEMU; only the workload's uinput keyboard and mouse |

CI: [`bench-vs-gnome.yml`](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/bench-vs-gnome.yml) runs on
GitHub-hosted `ubuntu-26.04` (4 vCPUs, 16 GiB) with KVM, with bcvk
v0.22.0 downloaded and checked against a pinned SHA-256. Locally it needs
KVM, podman, virtiofsd and bcvk.
Every published release and every dispatch runs the full benchmark (about
four hours); a pull request labelled `bench-full` does too. Other pull
requests touching the benchmark run one short pass of each variant to show
the wiring works. The job summary has the report; the artifact
`bench-vs-gnome-<run id>` has every `summary.json`, `samples.csv`,
`processes.json`, journal, serial log and screendump.

## Real hardware (himachal)

[`scripts/himachal-bench.sh`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/himachal-bench.sh), as root in the
desktop session to measure (log in fresh first so start-up is meaningful):

```sh
sudo ./himachal-bench.sh --check   # preflight only, changes nothing
sudo ./himachal-bench.sh           # 3 runs, about an hour
```

It stops unless the laptop is on battery with enough charge, RAPL is
readable and Wi-Fi is on, and warns about open applications or load. It fixes
the backlight (40% by default) and restores it on exit or Ctrl-C; changes
nothing else on the system; and never reboots. Results go to
`~/bench/<desktop>-<timestamp>/` (`summary.json`, `samples.csv` with a row a
second, `processes.json`, `run.log`), and `~/bench/report.md` aggregates every
run so far, so running it under Ohio and then under Utah gives the comparison.

### Every release

It is a release checklist step, run by hand on the same laptop with the same
brightness:

1. Keep the last release's results: `mv ~/bench ~/bench-<last release>`.
2. `sudo ./himachal-bench.sh --previous ~/bench-<last release>`.
3. Read *Against the previous release* in `~/bench/report.md`, and post it to
   [#1518](https://github.com/tuna-os/tuna-desktop/issues/1518).

A `REGRESSION` line means that, between the medians of the two releases, idle
package or battery watts (`idle1`, `idle2`, `spinner`) rose by more than 10%
and 0.1 W, or the deepest package C-state of `idle1` or `idle2` became
shallower; entering no package state at all is the shallowest. The report then
exits 3; it exits 2 when nothing could be compared.

A phase that did not measure its load is left out of the comparison: the screen
was blanked, the spinner window was not mapped, or, for battery watts, the run
started on AC power. `not compared` and `left out` lines name them;
`himachal-bench.sh` prints them too. Read them before calling a release clean.

**Unattended runs: not recommended for now.** A dedicated laptop would need
something to recharge it and cut the power again before each run, automatic
login with nothing else running (a CI runner agent on it would itself wake the
package), and root for a job started by a public repository. The workload is
already hands-off once started, so this can be revisited.

## Package sleep (C-states)

[`scripts/tuna-package-sleep`](https://github.com/tuna-os/tuna-desktop/blob/main/scripts/tuna-package-sleep) finds what keeps
the CPU package out of deep sleep
([#2923](https://github.com/tuna-os/tuna-desktop/issues/2923)). It is separate
from the benchmark above: one phase takes under a minute, and it lets the
screen blank. It waits 8 s, then records over 30 s the residency of each
package state, RAPL package watts, i915 interrupts per second, AC or battery,
the USB devices and the powered PCH blocks. At the end of the window it also
reads the display state, to pair the depth with the ten-bit scanout issue
([#2924](https://github.com/tuna-os/tuna-desktop/issues/2924)): the i915 FBC
and eDP PSR status (`i915_fbc_status`, `i915_edp_psr_status` in
`/sys/kernel/debug/dri/*/`, read by the benchmark's own `display_status`) and
the pixel format of the visible primary plane from `i915_display_info`, with
its bits per channel (`XR30` is ten bits, `XR24` eight). A source it cannot
read is shown as `unreadable`; the JSON keeps the FBC and PSR text whole.

Run the phases in this order, on battery, from one directory (results go to
`./package-sleep/`). Change only what the step names.

1. **Display off, nothing on USB.** Unplug every USB device. In a terminal in
   the Tuna session, then leave the keyboard and pointer alone for a minute:

   ```sh
   display() { busctl --user set-property org.gnome.Mutter.DisplayConfig /org/gnome/Mutter/DisplayConfig org.gnome.Mutter.DisplayConfig PowerSaveMode i "$1"; }
   sudo -v && { display 3; sudo scripts/tuna-package-sleep measure no-usb; display 0; }
   ```

2. **If C3 or deeper appeared:** plug devices back one at a time, and repeat
   step 1's last line after each, with a new label (`hub`, `ethernet`,
   `phone`).
3. **Otherwise, a text console:** stop the graphical session
   (`sudo systemctl isolate multi-user.target`), log in on the console, `cd` to
   the same directory, then (each command blanks the console and turns it back
   on when the measurement ends):

   ```sh
   sudo sh -c 'echo 4 > /sys/class/graphics/fb0/blank; scripts/tuna-package-sleep measure console; echo 0 > /sys/class/graphics/fb0/blank'
   ```

4. **Wi-Fi off**, still on the console:

   ```sh
   nmcli radio wifi off
   sudo sh -c 'echo 4 > /sys/class/graphics/fb0/blank; scripts/tuna-package-sleep measure console-wifi-off; echo 0 > /sys/class/graphics/fb0/blank'
   ```

   Then `nmcli radio wifi on`.
5. **GNOME 51** on the same laptop. If you stopped the graphical session, start
   it again first (`sudo systemctl isolate graphical.target`). Under GNOME,
   repeat the phases that mattered, with labels such as `gnome-no-usb`.

Then print the phases side by side:

```sh
scripts/tuna-package-sleep compare package-sleep
```

It names the deepest state each phase reached (at least 1 % of the window) and,
right under it, each phase's FBC, PSR and scanout format, so a change in depth
can be read against them. Display state is a second thing that can differ
between two phases: when a step changes the format (ten-bit to eight-bit, say),
FBC and PSR may change with it, so read the step's verdict with those rows. It judges each step from one phase
to the next, in the order measured. A change is called a blocker only when the
deepest state differs across it. A step is not comparable if the power source
changed. Where a step changed more than one
thing (another desktop, say), pass just the two files to compare.

## Confounders

Read the numbers with these in mind:

- **VM and software rendering.** CI guests have no GPU: both compositors
  render with llvmpipe (`compositor_maps_llvm` in `summary.json` confirms it).
  Rendering cost lands in the compositor's CPU time and is far higher than on
  a GPU, so the CPU numbers of phases that animate (overview, app grid) mostly
  measure how much each desktop draws, not how it would cost on hardware.
  Memory and idle wakeups are less affected.
- **Shared host.** GitHub-hosted runners are VMs on shared hosts, and the
  4-vCPU guest runs on a 4-vCPU runner. Interleaving and three runs bound
  this; the spread is in every cell.
- **Tuna's wallpaper renders black in the VM.** `tuna-compositor` decodes
  Dakota's wallpaper (its journal says so) but draws black under llvmpipe, so
  Tuna composites no wallpaper there while GNOME composites the full image
  (and, with extensions, blur-my-shell's blurred copies). That favours Tuna's
  rendering CPU and memory a little; it is likely a Tuna bug to fix on
  software GL.
- **Extensions.** Dakota enables GNOME Shell extensions by default (its
  extension state per run is in `warmup/extensions.txt` and
  `measured/extensions.txt`); Ohio ships Tuna's own ports instead. Both GNOME
  rows are reported.
- **Initial setup and first boot.** Both images get the same user, the same
  `gnome-initial-setup-done`, the same mask of its service and the same
  warm-up boot. Until 2026-12-30 the service was not masked, and Ohio's images
  start it again for pages that have stamps of their own (AI Assistant, Online
  Accounts), so Ohio's runs just before that very likely had its window open. Each desktop's own
  first-login work (for example GNOME's welcome tour or Tuna's) can still
  differ. The journal of every measured boot is kept.
- **Image versions.** `:stable` of each image is pulled at run time; the
  digests are in each run's `image.txt`. The two images are built at
  different times, so the shared parts can differ slightly.
- **Start-up time** is from logind session creation to
  `graphical-session.target`. Each desktop reaches that target at a different
  point of its own start-up, so the per-unit times are recorded too.
- **Real hardware: different OS.** Utah is Fedora; Ohio is GNOME OS. Kernel,
  Mesa, firmware settings and power daemons differ, so the hardware results
  compare whole systems; the VM A/B isolates the desktop.

## Results

The runs of 2026-12-25 and earlier compared an animating Tuna with a GNOME
whose animations were inhibited: GNOME Shell turns them off under software
rendering, which both VM guests use. A Tuna DRM session now does the same
unless `TUNA_FORCE_ANIMATIONS=1` is set, which the bench does not set (#1542).
The 2026-12-30 run below is the first recorded here with it: Ohio's journal says
`software rendering: animations are off`.

Since 2026-12-31 such a session also blurs nothing
([dock-and-blur.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/dock-and-blur.md)); the runs recorded above and before that
date have Tuna's blur on. A later VM run's figures say nothing about what blur
costs on a graphics card. `TUNA_FORCE_BLUR=1` keeps it.

### VM, 2026-12-05

Run [47489491938](https://github.com/tuna-os/tuna-desktop/actions/runs/47489491938)
(artifact `bench-vs-gnome-47489491938`): three interleaved runs of each
variant, KVM on GitHub-hosted ubuntu-26.04, 4 vCPUs and 8 GiB, llvmpipe at
1920×1080. Images `ghcr.io/projectbluefin/dakota@sha256:648cb3bc…` and
`ghcr.io/tuna-os/ohio@sha256:93729f20…`. Median (min–max); every run mapped
10/10 windows, the editor received 580/580 typed characters, and every
phase started with the overview closed.

| | Dakota GNOME (default extensions) | Dakota GNOME (no extensions) | Ohio Tuna |
|---|---|---|---|
| Start-up s | 2.11 (1.99–2.17) | 2.14 (2.09–2.32) | 1.06 (1.04–1.15) |
| Desktop PSS MiB (idle) | 480 (479–483) | 405 (404–406) | 264 (264–267) |
| Desktop RSS MiB | 663 (661–666) | 583 (582–584) | 310 (310–314) |
| Desktop USS MiB | 427 (426–430) | 350 (349–351) | 255 (255–258) |
| Desktop PSS after workload MiB | 487 (486–488) | 410 (408–411) | 333 (328–333) |
| Session PSS MiB | 811 (810–814) | 710 (708–710) | 471 (467–472) |
| System used MiB | 1716 (1711–1744) | 1604 (1599–1610) | 1391 (1388–1393) |
| Desktop CPU-s, idle1 (300 s) | 0.13 (0.12–0.13) | 0.20 (0.19–0.20) | 1.30 (1.26–1.31) |
| Desktop CPU-s, overview (50 cycles) | 17.35 (17.12–17.38) | 9.85 (9.83–9.90) | 38.83 (37.78–38.92) |
| Desktop CPU-s, windows (10) | 3.70 (3.68–3.75) | 2.01 (1.97–2.02) | 3.03 (2.95–3.10) |
| Desktop CPU-s, app grid (5 cycles) | 1.60 (1.57–1.62) | 1.81 (1.79–1.82) | 5.04 (5.02–5.20) |
| Desktop CPU-s, typing (60 s) | 4.23 (4.09–4.40) | 3.15 (2.98–3.27) | 4.15 (4.02–4.18) |
| Desktop CPU-s, idle2 (300 s) | 0.26 (0.24–0.27) | 0.20 (0.19–0.20) | 1.66 (1.63–1.72) |
| Desktop wakeups/s, idle1 | 1.8 (1.0–2.1) | 1.7 (1.7–1.7) | 9.4 (9.3–9.4) |
| powertop system wakeups/s, idle1 | 73 (72–73) | 72 (72–72) | 73 (73–74) |

The full report, with system CPU per phase and wakeups in every phase, is in
that run's job summary.

### VM, 2026-12-25

Run [51767084603](https://github.com/tuna-os/tuna-desktop/actions/runs/51767084603)
(artifact `bench-vs-gnome-51767084603`), the same setup as above. Images
`ghcr.io/projectbluefin/dakota@sha256:bd4383ec1da5…` and
`ghcr.io/tuna-os/ohio@sha256:10300bc3a55a…`. Median; Tuna is over the 1.5x
budget of #1542 on all four budgeted figures.

| | Dakota GNOME (default extensions) | Dakota GNOME (no extensions) | Ohio Tuna |
|---|---|---|---|
| Desktop CPU-s, idle1 (300 s) | 0.17 | 0.12 | 1.67 |
| Desktop wakeups/s, idle1 | 1.89 | 1.65 | 25.39 |
| Desktop CPU-s, overview (50 cycles) | 13.61 | 8.09 | 135.41 |
| Desktop CPU-s, app grid (5 cycles) | 1.29 | 1.35 | 16.29 |
| Flips per overview transition | 2 | 2 | 9 |

What the artifact shows about Tuna:

- `tuna-compositor` uses nearly all the overview CPU (about 133 of 135 s,
  from each phase's cumulative figures in `processes.json`); the shell about
  2 s. No desktop process restarted.
- At idle powertop ranks `tuna-ext-tailscale` (2.9/s) and `tuna-ext-valent`
  (1.4/s) above the compositor and shell (0.4/s each). Their loops polled
  every 100 ms and 250 ms; both now sleep until there is work.
- Rendering is llvmpipe (LLVM 22.1.8), and the image enables Blur my Shell,
  whose panel, dash and overview blur Tuna draws. Whether the blur is what
  made the overview dearer than on 2026-12-05 is not established.
- The artifact does not name the tuna-desktop commit in the image.
- A live blur of a bar or dock samples twice the radius past it, too short an
  area to be downscaled, and both passes covered all of it. They now cover only
  what is read, with the same pixels. On a 2-core llvmpipe host a 1920x32 bar
  at radius 60 fell from about 130 to 30 ms a frame, and a 220x84 dock from 39
  to 11 ms. Not yet measured on the bench VM.
- The bar's static blur may not have been in use: the journal reports no
  `static blur:`. Why is not established.
- Full runs now repeat Tuna's overview cycles with the shell blur off
  (`org.tuna.shell.blur enabled`, and Blur my Shell where the user's own
  extension list has it) and print them as `CONTROL`, outside the budget.

### VM, 2026-12-30

Run [52675531790](https://github.com/tuna-os/tuna-desktop/actions/runs/52675531790)
(artifact `bench-vs-gnome-52675531790`), the same setup as above: three runs of
each variant. Images
`ghcr.io/projectbluefin/dakota@sha256:bd4383ec1da54bde2422eeed5c7a0e726565ff80834adc4895e4cb13fb98da90`
and
`ghcr.io/tuna-os/ohio@sha256:cf0506bc6f9bb34140d790c16199741832e2075642af75d210576830a27ba0d3`.
Every run mapped 10/10 windows and the spinner, the editor received 579/579
typed characters, and every phase started with the overview closed.

The first results for the fullscreen paint phases. Median (min–max); every run's
client window was 1920×1080 and fullscreen, and no run was left out.

| Phase | Desktop | Window | Acknowledged updates/s | Frame callback p95 ms | Desktop CPU ms per update |
|---|---|---|---|---|---|
| `scroll` | Dakota GNOME (default extensions) | 1920×1080 | 47.4 (46.5–51.2) | 26.7 (26.7–26.8) | 33.02 (32.84–33.45) |
| `scroll` | Dakota GNOME (no extensions) | 1920×1080 | 50.7 (49.9–52.4) | 26.0 (25.7–26.1) | 32.53 (32.19–32.64) |
| `scroll` | Ohio Tuna | 1920×1080 | 74.9 (74.9–75.0) | 12.0 (11.8–12.0) | 21.17 (21.04–21.22) |
| `repaint` | Dakota GNOME (default extensions) | 1920×1080 | 47.9 (46.6–49.8) | 26.7 (26.7–26.7) | 32.84 (32.75–33.57) |
| `repaint` | Dakota GNOME (no extensions) | 1920×1080 | 42.3 (42.1–54.7) | 25.5 (25.5–25.8) | 36.64 (31.85–36.90) |
| `repaint` | Ohio Tuna | 1920×1080 | 74.9 (74.8–74.9) | 11.9 (11.9–12.0) | 21.00 (20.91–21.04) |
| `small_damage` | Dakota GNOME (default extensions) | 1920×1080 | 74.9 (74.8–74.9) | 14.7 (14.7–14.9) | 2.69 (2.65–2.78) |
| `small_damage` | Dakota GNOME (no extensions) | 1920×1080 | 75.0 (75.0–75.0) | 13.7 (13.7–13.8) | 2.00 (1.94–2.07) |
| `small_damage` | Ohio Tuna | 1920×1080 | 75.0 (75.0–75.0) | 13.4 (13.4–13.4) | 1.48 (1.47–1.52) |

The budgeted figures of #1542. **Tuna was over the 1.5x budget on idle wakeups/s
(5.86x GNOME with default extensions) and app grid CPU-s (2.33x)** in this run,
so the run failed at its parity budget step, after uploading the artifact.

| | Dakota GNOME (default extensions) | Dakota GNOME (no extensions) | Ohio Tuna |
|---|---|---|---|
| Desktop CPU-s, idle1 (300 s) | 0.24 (0.22–0.66) | 0.53 (0.19–0.54) | 0.29 (0.29–0.30) |
| Desktop wakeups/s, idle1 | 2.0 (1.6–4.2) | 1.8 (1.6–1.9) | 11.6 (11.2–11.6) |
| Desktop CPU-s, overview (50 cycles) | 24.01 (23.54–24.03) | 12.06 (11.87–12.21) | 28.33 (28.14–28.60) |
| Desktop CPU-s, app grid (5 cycles) | 2.07 (2.00–2.10) | 2.05 (1.98–2.12) | 4.83 (4.70–4.90) |
| Flips per overview transition | 2 (2–2) | 2 (2–2) | 3 (3–3) |

### VM, 2026-12-30, Runa

Run [52815636525](https://github.com/tuna-os/tuna-desktop/actions/runs/52815636525),
the same setup, three runs of each variant, the first-run assistant masked. The
GNOME image is as above; Ohio is
`ghcr.io/tuna-os/ohio@sha256:d09efbbd8a37fd31b899507988cf4298b82dcd2931faba6a83d24667fb3942f1`
(`testing-20261230`). Every Ohio run had `runa-tuna` as its shell and mapped
10/10 windows.

| | Dakota GNOME (default extensions) | Dakota GNOME (no extensions) | Ohio Tuna | Tuna / GNOME |
|---|---|---|---|---|
| Desktop CPU-s, idle1 (300 s) | 0.18 | 0.14 | 0.16 | 0.89x |
| Desktop wakeups/s, idle1 | 1.6 | 1.7 | 5.2 | 3.25x |
| Desktop CPU-s, overview (50 cycles) | 15.56 | 8.96 | 45.44 | 2.92x |
| Desktop CPU-s, app grid (5 cycles) | 1.49 | 1.54 | 13.99 | 9.39x |
| Flips per overview transition | 2 | 2 | 16 | |
| PSS MiB at idle | 479 | 405 | 452 | 0.94x |
| Session PSS MiB | 820 | 711 | 674 | 0.82x |

- **Over the 1.5x budget:** idle wakeups, overview CPU and app grid CPU.
- With the shell blur off, the overview took 6.69 CPU-s instead of 45.44, and
  492 flips instead of 1065. `tuna-compositor`'s llvmpipe threads used 40 of
  the 42 CPU-s it spent with blur on. Why the overview still presents 16 frames
  per transition with animations off is not established.
- An earlier run on the same image,
  [52768651545](https://github.com/tuna-os/tuna-desktop/actions/runs/52768651545),
  had the first-run assistant `tuna-setup` open. It reported 6.35x idle
  wakeups, 3.08x overview, 5.83x app grid and 18.40 CPU-s with blur off. Don't
  compare against it. The app grid's rise in the second run is not explained.
- GNOME's own overview figure is 24.01 CPU-s in the run above and 14.90 to
  15.56 in these two, on the same image, so compare ratios within a run, not
  CPU seconds across runs.
- The nightly-style measurement of Runa
  ([52769080722](https://github.com/tuna-os/tuna-desktop/actions/runs/52769080722))
  is not comparable: blur off, 1280×800, animations forced on for Tuna and app
  windows open.

The latest VM results are in the job summary of the most recent
[bench-vs-gnome run](https://github.com/tuna-os/tuna-desktop/actions/workflows/bench-vs-gnome.yml);
real-hardware results are posted to
[#1518](https://github.com/tuna-os/tuna-desktop/issues/1518).
