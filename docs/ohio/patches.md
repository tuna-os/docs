---
sidebar_position: 12
title: "Patch management"
---

Patches apply in **alphabetical filename order**. Numbers in filenames control application order.

## Lifecycle

```text
Add patch → Upstream-Status header → track upstream PR →
upstream merges → junction bump includes fix → drop patch
```

Every patch is maintenance debt. The goal is an empty queue: send the fix to
the project that owns the bug, and drop the patch as soon as it's upstream. The
standing order in [AGENTS.md](https://github.com/tuna-os/ohio/blob/testing/AGENTS.md#standing-order-fix-it-upstream) covers
workarounds that are not patches too.

## Junction bumps

When bumping a junction: verify every patch in the relevant `patches/` directory still applies; update or drop any that target a `ref:` no longer in the new junction. Kernel patches (`patches/linux/`) apply against kernel source — verify against the new kernel version too.

## Required header

Every patch must have an `Upstream-Status:` header:

| Value | Meaning |
|---|---|
| `Submitted` | PR or MR opened upstream |
| `Accepted` | Upstream merged, waiting for junction bump |
| `Pending` | Not yet submitted |
| `Not-applicable` | Dakota-specific, will never go upstream |

Include upstream commit or PR link when backporting.

## Patches copied from tuna-desktop

tuna-desktop owns the session restore patches and proves them there. Ohio
builds the image with copies:

| Ohio | tuna-desktop |
|---|---|
| `patches/gtk/`, from 0002 on | `patches/gtk-session-restore/` |
| `patches/xdg-desktop-portal/` | `patches/xdg-desktop-portal-save-restore/` |

Change a patch in tuna-desktop first, then copy it here in the pull request
that moves the `tuna/tuna-desktop.bst` pin. A copy may differ only by its
`Upstream-Status:` paragraph. `scripts/session_patches.py` compares the copies
with the pinned commit, and the validate workflow runs it on every pull request.

## Exit conditions

Document the exit condition in the patch header:

```text
# Exit: Drop when fdsdk bumps to X.Y
# Exit: Drop after GBM gnome-51 reaches commit abc123
```

Ohio's current patch queue, inherited from Dakota, still carries a small set of downstream-only fixes for FSDK and GNOME Build Meta. Keep the headers updated as each patch is reviewed so it stays obvious whether the behavior is still pending upstream or has become part of the stock junction.
