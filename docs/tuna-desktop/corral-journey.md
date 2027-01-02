---
sidebar_position: 19
title: "Published-image journey through Corral"
---

`scripts/tuna-corral-journey` walks the daily-driver journey on a
published Tuna flavor in a real VM, the way a person would: at GDM, with
the keyboard and the pointer, through the VM's console. It complements
the [published-flavor nightly](https://github.com/tuna-os/tuna-desktop/blob/main/docs/marlin-tuna-nightly.md), which checks the
same image headlessly over QMP and SSH, by leaving a browsable set of
console frames for each step.

## What it does

1. `corral bootc create` installs the image, pinned by digest, into a
   KubeVirt VM: 4 vCPUs, 6 GiB, a 40 GiB disk, q35 with UEFI, a USB
   tablet for an absolute pointer, and KubeVirt's default display
   (bochs-drm at 1280x800, no GPU). The same command creates the
   `tuna-test` account (password `tuna`, the VM lane's public fixture
   account) in the installed system with `--user` and
   `--password-stdin`. The image itself is not changed. The run stops if
   the booted image differs from the requested digest. The
   `corral-bootc` plugin, not the `corral` binary, builds the disk, so
   the receipt records its path and SHA-256 under
   `provision.bootc_plugin` (`CORRAL_PLUGIN_DIR` selects another build).
2. `corral wait` holds the run until the boot is complete, GDM is
   active, its greeter session is on seat0, and the screen is painted.
   `corral info --json` gives the VM facts for the manifest.
3. `corral console` serves the VM's own console page on a free port and
   prints its URL. Playwright opens that page. The page shows the noVNC
   canvas at 1:1, so each frame is the canvas's own pixels. Five steps
   (greeter, session, desktop, ScreenCast and lock) also capture the same
   frame with `corral screenshot`, a fresh VNC session, as an independent
   check. They also read the guest's own KMS scanout as root with
   `ffmpeg -f kmsgrab` when the image ships ffmpeg, and compare it with the
   frame. The receipt records the virt-launcher's QEMU version under
   `vm.qemu`.
4. The journey: GDM user list, password, Tuna session (logind
   `gdm-password` session, `tuna-compositor` and `tuna-shell-gtk`
   running, no `gnome-shell`), overview, app grid, search and launch
   Files and Settings, Alt+Tab, Settings > Appearance dark style and
   background, quick settings and Night Light, the volume and brightness
   sliders, `notify-send` and a D-Bus `Notify`, the date menu, lock with
   Super+L, a refused wrong password, unlock, and log out back to GDM.
   Native portal requesters also check frontend availability, actual Screenshot
   delivery, and a ScreenCast PipeWire frame with caller isolation and bounded
   withdrawal on the actual Super+L lock; no candidate desktop binaries are copied.
   `tuna-test` is a fresh account that never chose a session, so its first
   login is the [#1050](https://github.com/tuna-os/tuna-desktop/issues/1050)
   fresh-account check (tunaOS#4055). Before login, the greeter step records
   GDM's version and `[daemon] FallbackSession`, both AccountsService
   templates and the account's own record. It requires that the account has
   no saved session of its own and that each template resolves to `tuna`:
   a non-empty template `Session`, or `FallbackSession=tuna` on GDM 51 and
   later. After login it requires that the account's saved session is
   `tuna` or empty. The receipt keeps both under `fresh_account`.
5. Every step writes its frame, its guest-side checks, and the `tuna-*`
   journal lines it caused to `manifest.json` with timestamps. A step's
   result is `pass`, `fail` or `not-exercised` (with the reason). Below a
   failed step's line, the job log names each failed check and shows what it
   observed, on one line cut at 300 characters. The guest password and key
   material are masked there. Then
   `corral delete --wait` removes the VM, its disks and any build
   leftovers, and `corral list` must no longer show the VM. Give `--keep`
   to keep the VM.

The script checks what the guest can report: processes, logind,
GSettings, D-Bus replies. It does not judge pixels. Whatever only a frame
can show, such as a tile's state or a banner covering a menu, needs a
person to look at the frame. Record that review next to the run.

## Running it

You need a qualified `corral` release with canonical-ID wait support and its
bootc plugin, the selected KubeVirt context, `kubectl`, and Playwright for
Python. `kubectl` reads only projected identity metadata and performs exact
UID-preconditioned cleanup; it does not read Secret payloads or dump configuration:

```sh
python3 -m venv ~/.cache/tuna-journey-venv
~/.cache/tuna-journey-venv/bin/pip install playwright pillow
~/.cache/tuna-journey-venv/bin/python -m playwright install chromium
~/.cache/tuna-journey-venv/bin/python scripts/tuna-corral-journey \
  --image ghcr.io/tuna-os/marlin@sha256:<index digest> \
  --node karnataka --vm tuna-q-variant-<unique-run> --out docs/marlin/<date>-corral-journey
```

Pass the image by digest; resolve the tag first with
`skopeo inspect docker://ghcr.io/tuna-os/marlin:tuna`. VM names must start with
`tuna-q-variant-` (default `tuna-q-variant-YYYYMMDD`) and fit the builder-label
length bound. An explicit node is required. The selected Corral alias and actual
Kubernetes context are retained before create. Existing exact resources cause
create to fail closed.

After create, every VM operation uses its unmodified canonical ID from actual
Corral inventory, with backend/context/namespace/name, node and expected VM UID
retained in `identity.json`. The UID is rechecked at lifecycle boundaries.
No bare-name fallback or synthesized canonical ID is used. Cleanup deletes
only this run's proven-created resources through exact Kubernetes API paths
with UID preconditions, never Corral's broad derived-name/label purge. Raw DELETE
responses are projected to safe identity/status fields before retention so
Secret payloads and last-applied annotations cannot enter receipts.

Use `--reuse --keep` to inspect a VM already built from the same digest:
adopting an identity does not authorize deletion of resources created by a
previous run. The exit status is nonzero when any step fails; successful code
checks or a readiness probe alone are not image qualification.

For the all-variant install/GDM/session/portal/lock/unlock/logout
subset, use `--qualification-only`; it omits the wider app/Settings/notification
tour and records `scope: qualification-core` in the manifest. The default
remains the full daily-driver journey. See the
[digest-pinned variant matrix](https://github.com/tuna-os/tuna-desktop/blob/main/docs/v1-variant-qualification.md) for sequential
orchestration and the distinction between portal availability and functional
capture/consent qualification.
For the upgrade, rollback and crash-recovery proof of the v1 safety-net
gate, add `--upgrade-to` with a second digest; it replaces the tour with the
steps in [upgrade-recovery.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/upgrade-recovery.md) and records
`scope: upgrade-recovery`.
For the installed session-restore proof (P-SY-08,
[session-restore.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/session-restore.md)), add `--session-restore`;
it stages the test-payload Wayland client (`scripts/lib/corral_session_restore_client.py`,
not shipped in `tuna-desktop`) inside systemd user scopes, moves and resizes
windows via real noVNC input, logs out and reboots from the power menu,
verifies window geometry restoration, checks a `--no-session` negative control,
kills the compositor with SIGKILL and checks the last recorded layout comes back
at the next login, and records reboot shutdown ordering under `session_restore` with
`scope: session-restore`. The order comes from the compositor's own journal lines
after `logind Reboot sent`: `window sessions saved at exit: N open windows` means
it went first and recorded them; `a client left its window session: N open windows
not recorded` before that means the apps went first and their latest layout is
lost. On an image from before those lines, the session's scope stopping first
in the journal also shows that the compositor went first. When such a journal
does not show the order, the stores read just before and after the reboot can:
if the first holds the session with the main window elsewhere and the second holds the layout on screen before the reboot,
the compositor recorded the open windows at its exit, before the client left.
`shutdown_ordering.basis` says which evidence decided, `journal` or `store`, and
the journal always wins; `store_before_reboot` and `store_after_reboot` keep both
stores. If neither shows it, the order is `unknown`, which fails the step.

The steps above run with `org.tuna.desktop.session restore-windows` off, so
that only the protocol brings windows back. Four last steps turn it on (#4012):
`sr-memory-enable` installs the same client, without a session, as the app
`org.tuna.WindowMemoryJourney` with a desktop file in the user's
`~/.local/share/applications`, and logs in again; `sr-memory-arrange` starts it
through that file, moves one window and maximizes the other;
`sr-memory-logout` and `sr-memory-reboot` log out from the power menu, and then,
after a new layout and more than the 5 s save interval, reboot from it. After
each login the journey starts nothing: the app must be back by itself, as one
process with two windows, at the same rectangles and states. The job summary
lists what each login found. No run has passed these four steps yet.

Each restore step needs what the steps before it produced: the arranged
windows, the logout, the reboot. When an earlier step failed before producing
it, the later step is `not-exercised` and its reason names that step. The run
still exits nonzero because of the failed step. The negative control needs only
a logged-in session and the staged client, so it runs even after a failed
restore step, and it ignores the client windows that are already open. If no
restored main rectangle is known, it cannot compare against one: its other
checks still count, and the step is `not-exercised`, never `pass`.
`session_restore.negative_control` records the rectangle it compared with.

### Session restore on a hosted runner

`--backend qemu` runs the `--session-restore` journey in a VM on this host
instead of KubeVirt; no other mode accepts it. The
[session-restore-journey](https://github.com/tuna-os/tuna-desktop/blob/main/.github/workflows/session-restore-journey.yml)
workflow runs it on a GitHub-hosted runner with KVM. Dispatch it by hand:

```sh
gh workflow run session-restore-journey.yml                        # newest marlin:tuna
gh workflow run session-restore-journey.yml -f digest=sha256:<64 hex digits>
```

The steps, the checks and the noVNC input are the same. What differs is in
`scripts/lib/corral_qemu.py`:

- Corral is the signed release that module pins, and `--corral-source` names a
  checkout of the same commit. Corral's own `LocalBuilder` installs the image
  from its digest, unchanged. The installed system gets a throwaway root SSH
  key, the `tuna-test` account and a serial console, all before the first boot
  and all recorded under `provision`. The private key stays outside the
  evidence directory and is deleted with the run.
- The published image ships sshd off. This path turns it on with the kernel
  argument `systemd.wants=sshd.service`, in the installed boot entry only; the
  image is not changed.
- If the VM does not become ready, the run stops and leaves a screenshot of
  it, `not-ready.png`. The manifest records the screenshot command and its
  result under `not_ready_capture`, also when the screenshot fails.
- The VM has 4 vCPUs, 6 GiB, UEFI, virtio video at 1280x800 and a USB tablet.
  Corral gives an amd64 VM no tablet, so the module adds one to the launch
  command Corral recorded. Another console size stops the run.
- `corral ssh` needs a Tailscale address, so guest commands use plain ssh to
  the loopback port Corral forwards. `corral wait`, `console` and
  `screenshot` work as on KubeVirt.
- `identity.json` holds the VM directory's inode, the process behind its QMP
  socket and the name QMP reports. A change in any of them stops the run, and
  cleanup deletes only that VM. `--node` and `--keep` are refused.

The artifact `session-restore-journey` holds `manifest.json`, the frames, the
serial log and the disk build log, also after a failure. The job summary lists
the restore steps and the shutdown order, with its basis, in separate sections:
an order neither the journal nor the stores show fails as `unknown`, and that is
not a lost layout.

### Portal requesters

The native Screenshot requester remains connected until the actual portal
Response and retains a returned PNG, without app-ID or consent bypass. Its
request-time console frame requires visual review; a successful PNG response
does not by itself prove a consent prompt, ScreenCast stream or revocation.
The separate ScreenCast requester consumes the real remote PipeWire stream and
holds it until the actual Super+L step. Its existing two-second withdrawal
observer is armed before the key, never replaced with explicit Session.Close.
The guest-side coordinator batches launch, ready/exit status and the initial
ScreenSaver state into one SSH exchange. After the host retains the prompt,
one further exchange checks that the same requester is still pending,
activates only its expected control (Screenshot Allow or ScreenCast Share),
and returns the helper tree, native status and response. For ScreenCast that
same guest operation observes the native active marker, checks unlocked state
and arms withdrawal. The very next host input is actual noVNC Super+L; PNGs
and per-step journals are collected afterwards. There are no intervening
SSH probes for exit, tree, active state, hashes or the revoke marker.
The native 60-second request/30-second grant hold and two-second withdrawal
bounds are unchanged, including arming the observer before the actual key.
The coordinator is frozen with the native requester sources, and receipts
retain their exact argv, source hashes, output and exit status. A failed or
expired requester never authorizes clicking a stale picker from another kind
of request; failure cleanup targets only its pinned, owned process group.

Capture probes require `org.gnome.ScreenSaver.GetActive=false` before the
request and after its response; both replies are retained in `session_state`.
Real pointer motion between slow guest probes keeps an unlocked session
active without changing any idle/lock setting or unlocking a locked session.
The external-capture AT-SPI helper checks ScreenSaver again immediately before
activating Allow/Share: a widget can report `STATE_SHOWING` while the compositor
lock curtain covers it. A locked or unreadable state fails the precondition,
not the capture-provider gate. No portal request, response or withdrawal
deadline is increased.

The [installed Yellowfin boundary receipts](https://github.com/tuna-os/tuna-desktop/blob/main/docs/variants/2026-10-31/unlocked-portals/README.md)
show why this distinction matters: the unchanged published payload returns
a real Screenshot URI and PipeWire frame when unlocked, but denies capture
when locked. GNOME's backend translates the locked Shell Screenshot
`(false, "")` into portal Response 0 with an empty URI; that is not an image
delivery. AT-SPI activation behind the curtain is not visible user consent.

Provisioning retains complete bootc builder stdout/stderr and exit status
(including partial output on the unchanged outer timeout), rather than only a
truncated exception. Console-start failure retains the complete Corral stderr;
long-lived console output is backed by a file, not an undrained stderr pipe.

## Limits

- The pointer coordinates in `POINTS` match the 1280x800 output and
  the Tuna Desktop 1.0.0-beta.2 layout, which beta.3 keeps (its Airplane
  Mode tile is not offered in the VM). Night Light is row 2, right.
  The beta.1 coordinate now hits Wired and disconnects the VM's network.
  The run fails at its first step when the console reports another size.
  A layout change means updating that table.
- The script needs a Corral that has `corral console`, `corral wait`,
  `corral delete --wait`, `corral info --json` and `bootc create --user`
  (tuna-os/corral main after
  [#627](https://github.com/tuna-os/corral/pull/627)). Install it with
  Corral's `scripts/install.sh`, then `corral plugin install bootc`.
- KubeVirt VMs have no sound card and no backlight. PipeWire offers its
  Dummy Output sink, so the sliders step fails on the backlight check.
- There is no GPU. These frames come from bochs-drm with software
  rendering, so they say nothing about GPU drivers, multiple outputs,
  hotplug or suspend.
