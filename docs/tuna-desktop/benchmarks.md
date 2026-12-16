---
sidebar_position: 9
title: "benchmarks"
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
| `idle2` | nothing | 300 s |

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
| Desktop wakeups per second | voluntary context switches summed over every thread (`/proc/PID/task/*/status`): each voluntary sleep ends in one wakeup. Works on any kernel; GNOME OS has no tracefs hist triggers and no `perf` |
| powertop wakeups per second, desktop and whole system | `powertop --csv` over the middle of each idle phase where powertop is installed (GNOME OS has it), saved as `powertop-idle*.csv` |
| Presented frames (page flips) per overview transition and per phase | the kernel's `drm_vblank_event_delivered` tracepoint, read from the tracefs trace buffer: one event per completed page flip on any driver (virtio-gpu included), so GNOME and Tuna are counted the same way and a desktop that renders faster than the display rate shows it (#1542). `None` in `summary.json` where tracefs or the event is unavailable |
| Start-up | from the logind session's creation (GDM login) to `graphical-session.target` active in the user's manager; also each desktop unit's own time |
| Power (`--power`, hardware only) | `/sys/class/powercap/intel-rapl:*/energy_uj` (package, core, uncore, psys) and the battery's `power_now` (or `current_now × voltage_now`) and `energy_now`, every second |

The **desktop processes** are the ones that make up each desktop, matched by
executable among the session user's processes:

- **GNOME:** `gnome-shell`, its `Xwayland`, `mutter-x11-frames`,
  `gnome-shell-calendar-server`, `gnome-shell-portal-helper` and the `gjs`
  `org.gnome.Shell.*` services (Notifications, ScreenSaver).
- **Tuna:** every `tuna-*` process (`tuna-compositor`, `tuna-shell-gtk`,
  `tuna-shell-host`, `tuna-ibus-bridge`, `tuna-x11-frames`,
  `tuna-wallpaper-svg`) except `tuna-session` and `tuna-greeter`, and its
  `Xwayland`.

The session managers (`gnome-session*`, `tuna-session`) and ibus are kept in
groups of their own (`session_manager`, `ibus` in `summary.json`), so the
desktop groups compare the same roles. `processes.json` lists every process
of the session at the end of each phase, for audit.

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
`gnome-initial-setup-done`, after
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
  `gnome-initial-setup-done` and the same warm-up boot; each desktop's own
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

The latest VM results are in the job summary of the most recent
[bench-vs-gnome run](https://github.com/tuna-os/tuna-desktop/actions/workflows/bench-vs-gnome.yml);
real-hardware results are posted to
[#1518](https://github.com/tuna-os/tuna-desktop/issues/1518).
