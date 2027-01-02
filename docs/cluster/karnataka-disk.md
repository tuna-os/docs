---
sidebar_position: 4
title: "karnataka's disk"
---

`/var` (912 GB, also `/home`) is shared by the k3s server, rootless podman,
agent sessions and source checkouts. It reached 99% on 2027-01-01. This is
host configuration, so nothing here is applied by Flux: the files in
[karnataka-disk/](https://github.com/tuna-os/cluster/blob/main/docs/karnataka-disk) are copies of what runs on the host.

## One cleanup job

`disk-keeper.timer` (user unit of `james`, lingering on) runs `~/bin/disk-keeper`
every 10 minutes.

| When | What it removes |
|---|---|
| Every run | Cargo build output idle for 6 h (1 h on a disk that is low: `/var` under 120 GB free, scratch under 200 GB free), through `~/bin/prune-idle-targets`, which also moves the rest to the scratch disk while that keeps 200 GB free |
| Daily | Unused anonymous volumes and dangling `*-target` volumes; unused images older than 48 h (locally built: 7 days); files in `~/.cache` and `/var/tmp` not touched for a day |
| Under 100 GB free | The daily rules at once, and locally built images older than 48 h too |
| `/var` or scratch at 88% or more | One ntfy alert every 6 h (`~/.config/notify-failure.env`) |

It never removes running containers, other named volumes, VM disks, ISOs or
source trees. `DRY_RUN=1 ~/bin/disk-keeper` prints what it would do.

It replaced the `disk-cleanup` (system), `disk-alert`, `disk-usage-check` and
`prune-idle-targets` timers. Their units and scripts are backed up in
`~/repo-backups/disk-timers-20270101/`. `hive-lite-clean` and
`hive-lite-pod-gc` stay: they belong to hive-lite.

## Reserved blocks

`tune2fs -m 1 /dev/nvme0n1p3` on 2027-01-01 (ext4 default is 5%), which
returned about 37 GB. Undo with `-m 5`.

## Install

```bash
install -m755 docs/karnataka-disk/{disk-keeper,prune-idle-targets} ~/bin/
cp docs/karnataka-disk/disk-keeper.{service,timer} ~/.config/systemd/user/
systemctl --user daemon-reload && systemctl --user enable --now disk-keeper.timer
```

## Related limits

The kubelet's image GC and eviction thresholds are in karnataka's k3s
`config.yaml` (see [control-plane.md](https://github.com/tuna-os/cluster/blob/main/docs/control-plane.md)).

## Still large

Named podman volumes that no container uses (agent home directories among
them) and source checkouts are left for a person to decide.

## Session copies and screen captures

Added 2027-01-01, in the daily tier of `disk-keeper`:

- `session-copies` removes a copy under
  `llmman-migration/session-roots` once no process is in it and nothing changed
  for 7 days. It first saves unpushed commits, stashes, uncommitted and
  untracked files (ignored ones too) and loose files to
  `~/repo-backups/session-<name>-<date>/`. If a save fails, the copy stays.
  Files over 100 MB and build folders are not saved. Backups are never removed
  automatically.
- `*.ppm` captures older than 14 days are deleted from
  `~/dev/tuna-os/{.gotmp,.mokart,runs}`.

A copy with an open tmux session is kept: close the session to release it.
