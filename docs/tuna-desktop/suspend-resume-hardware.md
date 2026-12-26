---
sidebar_position: 65
title: "Suspend, resume and the locked session on real hardware"
---

This page is the daily-driver beta check for suspend/resume
([#1416](https://github.com/tuna-os/tuna-desktop/issues/1416), part of the
cutline proposed in [#1363](https://github.com/tuna-os/tuna-desktop/issues/1363)).
It says what the existing evidence proves, what it cannot, and how to
record a run on a physical machine.

## What is already proven

| Claim | Evidence |
|---|---|
| The session holds a logind `delay` inhibitor on `sleep` while unlocked | `V-SLEEP-DELAY-INHIBITOR` |
| The compositor locks on `PrepareForSleep(true)` and releases the inhibitor only after every lit output scanned out a locked frame | `V-SUSPEND-UNLOCKED`, `V-SUSPEND-LOCKED-FRAME`, unit tests in `crates/compositor/src/sleep.rs` |
| After a real S3 in a VM the first snapshot is locked, the frame is not the desktop and applications are intact (whether the lock mask repaints is logged, not gated) | `V-SUSPEND` |
| A password attempt in flight at suspend is refused and fresh authentication then works | `V-SLEEP-AUTH-FAIL-CLOSED`, `V-SLEEP-FRESH-AUTH` |
| A client repaints after wake and unlock | `V-SLEEP-CLIENT-REPAINT` |

The gates are defined in [vm-lifecycle.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/vm-lifecycle.md) and cited by
[P-LK-01](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-LK-01.md) and [P-SY-01](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-SY-01.md), so the
`parity-ledger` job fails unless every one of them passed. The lock
design is in [ADR 0011](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0011-lock-auth-and-capture-grant-lifecycle.md).

## What it cannot prove

QEMU's S3 does not exercise a physical GPU's scanout after resume, the
firmware, the lid switch, or a laptop's own wake sources. Those are the
reason this check is on the beta cutline. A pass here says nothing about
GPU qualification ([#1049](https://github.com/tuna-os/tuna-desktop/issues/1049)),
which is recorded separately.

## Running it on a machine

Use an installed Tuna Desktop session from the display manager, not a
nested one. Record the kernel, GPU, driver, firmware version and whether
the machine is on AC or battery.

1. Log in. Confirm the delay inhibitor:
   `systemd-inhibit --list | grep "Tuna Desktop"` shows a `delay` on
   `sleep`.
2. Open a few windows, one of them a terminal running `sleep 3600`
   (a process-identity canary).
3. **Unlocked suspend.** Run `systemctl suspend`. Wake the machine with a
   key or the power button. Pass: the first thing on screen is the lock
   screen, never the desktop or window contents, even for one frame.
4. Unlock with the password. Pass: the windows and the canary process are
   still there, and a window repaints after you type in it.
5. **Locked suspend.** Press Super+L, then `systemctl suspend` from another
   VT or over ssh. Wake and repeat the checks of steps 3 and 4.
6. **Lid.** If it is a laptop, close the lid with the session unlocked and
   repeat step 3. Open the lid.
7. **Wrong password.** Start typing a password, suspend before submitting,
   wake. Pass: the old attempt is not accepted; typing the correct password
   afresh unlocks.
8. Capture the evidence: `journalctl -b -u systemd-logind -g "suspend|sleep"`,
   the compositor's session-state snapshot
   ([session-operations.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/session-operations.md#session-state-snapshot)),
   and the `sleep_delay` record from it, which must show one release per
   sleep and no overrun of `InhibitDelayMaxUSec`.

## Recording a result

Add a comment on #1416 with the table below filled in per machine, and
attach the logs. One machine per GPU vendor matches the #1049 policy.

| Machine | GPU / driver | Kernel | Unlocked | Locked | Lid | Wrong password | Notes |
|---|---|---|---|---|---|---|---|
| | | | | | | | |

Fail on any of: a frame of unlocked content after wake, a missing or
unreleased inhibitor, a lost application, a black or frozen screen that
needs a VT switch to recover, or a lock that accepts the pre-sleep attempt.
A failure is a bug: file it with the logs and link it from #1416.
