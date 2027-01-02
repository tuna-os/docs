---
sidebar_position: 3
title: "Control plane: karnataka's k3s server and embedded etcd"
---

karnataka is the only k3s server; etcd runs inside `k3s.service`. Losing its
etcd data loses the cluster. This page is the state of the safety net and how
to restore. Host files named here live on the node, not in this repository.

## Layout

| What | Where |
|---|---|
| etcd data | `/var/lib/rancher/k3s/server/db/etcd`, bind mount (`/etc/fstab`) of `/var/lib/tuna-ci-scratch/k3s-etcd` on vg1/tuna_ci_scratch = nvme1n1 (Crucial P3, QLC). `k3s.service.d/10-etcd-mount.conf` stops k3s starting on an empty dir. |
| Shares that disk | containerd (`/var/lib/rancher/k3s/agent/containerd`) and the kubelet (`/var/lib/kubelet`), both bind mounts from it. CI scratch on purpose: the ARC `tuna-ci-scratch` pool slots (`/var/lib/tuna-ci-scratch/pool`; `disk_pool_gib` in the cluster report once karnataka has the current report script and du unit, see `infrastructure/cluster-observer/README.md` "Host data"), k3s `local-path` volumes on karnataka, the `konflux-scratch` second path, other host data. |
| Local snapshots | `/var/lib/rancher/k3s/server/db/snapshots` (root NVMe, a different disk): `etcd-snapshot-schedule-cron: "7 * * * *"`, retention 48 (two days). |
| Off-node copies | bihar `/var/backups/etcd-karnataka` (0700, files 0600), kept 3 days. Copied hourly at :20 by James's user timer `hive-lite-etcd-offhost.timer` → `~/.local/share/hive-lite/etcd-offhost.sh`; log `~/.local/state/hive-lite/etcd-offhost.log`. |
| Server token | karnataka `/var/lib/rancher/k3s/server/token` (root 0600). The same full token is on bihar as `/etc/rancher/k3s/join-token` (root 0600), so a snapshot plus bihar is enough to rebuild. Never print it. |

Snapshots hold every Secret in the cluster: treat them like the token.

## Disk stalls (2026-12-21)

k3s exited five times between 20:11Z and 21:30Z with `leaderelection lost for k3s`
while CI and hive-lite builds saturated etcd's NVMe (slowest etcd request: 9.8 s).
Host settings since then, none of them managed by Flux:

- `/etc/rancher/k3s/config.yaml`: `etcd-arg: unsafe-no-fsync=true`. etcd no longer
  waits for the disk. Data survives k3s crashes and clean reboots. **A power cut or
  kernel crash can corrupt it:** restore the newest snapshot (below), which loses up
  to an hour of cluster state. Undo with `config.yaml.pre-nofsync`.
- `/etc/systemd/system/k3s.service.d/20-disk-stalls.conf` and
  `system.slice.d/20-etcd-latency.conf`: I/O latency targets that favour k3s, and a
  180 s / 150 s lease for k3s's own leader election.

The Konflux CR (`konflux`, also outside this repository) gives the build-service and
integration-service controllers 512Mi: at 128Mi each re-read its binary from disk at
about 36 MB/s.

2026-12-22, 03:30Z: k3s lost its leader lease again after slow etcd writes and
was back about a minute later. hive-lite's Rust builds had just been allowed
more parallel pull requests, the likely cause. Their limits were lowered, and
`hive-lite-trim-cargo.timer` (James's user timer on karnataka, every 5 min) now
trims idle units from the shared Cargo cache when `/var` has under 100G free.

## Health gates

- etcd WAL fsync p99 under 25 ms: `curl -s 127.0.0.1:2381/metrics | grep etcd_disk_wal_fsync_duration_seconds_bucket`
  (diff two samples for a window). Normal is ≤ 8 ms; a synthetic 2.2 GB/s
  writer on nvme1n1 raised it to ≤ 16 ms (2026-12-21).
- Both nodes Ready; `kubectl get --raw '/readyz?verbose' | grep etcd`.
- karnataka `/var` at least 100G free: `df -h /var` on the host. The kubelet and
  cluster-observer do not see this disk (their "root" is the scratch disk); host
  timers watch it (`hive-lite-headroom`, `hive-lite-trim-cargo`), and
  cluster-observer files `var/karnataka` from what `hive-lite-headroom` logged.

Before moving a sustained heavy writer onto nvme1n1, measure the fsync p99
under it. `system.slice` has an io.latency target of 5 ms on nvme1n1
(`systemctl set-property system.slice IODeviceLatencyTargetSec="/dev/nvme1n1 5ms"`,
drop-in in `/etc/systemd/system.control/system.slice.d/`): when etcd's
average latency there passes 5 ms, the kernel throttles `kubepods.slice` and
`user.slice` on that disk. Do not change the etcd heartbeat/election timeouts.

## Restore from a snapshot

1. Pick a snapshot: `sudo k3s etcd-snapshot list` on karnataka, or the newest
   file in bihar's `/var/backups/etcd-karnataka`. Copy one back with
   `ssh bihar cat /var/backups/etcd-karnataka/<file> | sudo tee /var/lib/rancher/k3s/server/db/snapshots/<file> >/dev/null`
   (then `sudo chmod 600` it).
2. Stop the server: `sudo systemctl stop k3s`. Pods keep running.
3. Check the etcd bind mount is there: `findmnt /var/lib/rancher/k3s/server/db/etcd`.
   On a rebuilt disk, recreate `/var/lib/tuna-ci-scratch/k3s-etcd` and mount it first.
4. Reset and restore:
   `sudo k3s server --cluster-reset --cluster-reset-restore-path=/var/lib/rancher/k3s/server/db/snapshots/<file>`
   On a freshly installed karnataka, add `--token-file` pointing at a root
   0600 copy of bihar's `/etc/rancher/k3s/join-token`: the snapshot's bootstrap
   data is encrypted with that token. The rest of the flags come from
   `/etc/rancher/k3s/config.yaml`.
5. When it logs that membership was reset and asks to restart without
   `--cluster-reset`, start the service: `sudo systemctl start k3s`.
6. Verify the health gates above, then `flux get kustomizations`: Flux
   reapplies anything newer than the snapshot from `main`.
7. If bihar stays NotReady: `ssh bihar sudo systemctl restart k3s-agent`.

`k3s` moves the old data dir to `db/etcd-old-<timestamp>` (on the same
mount); delete it once the cluster is healthy.

Defrag only when `etcd_mvcc_db_total_size_in_bytes` is far above
`..._in_use_in_bytes` (2026-12-21: 435 MB allocated, 295 MB in use; no defrag).

## Kubelet reservations and image GC

Set as `kubelet-arg` in each node's `/etc/rancher/k3s/config.yaml`
(change needs a k3s restart):

| Node | Reserved | Image GC high/low |
|---|---|---|
| karnataka | `kube-reserved=memory=8Gi`, `system-reserved=memory=6Gi`; CPU is `reserved-cpus=0,1,16,17` (static CPU manager, supersedes CPU in the two flags) | 87 / 84, of the scratch disk (nvme1n1), where images live. Neither image GC nor kubelet eviction protects `/var` |
| bihar | `kube-reserved=cpu=1,memory=2Gi`, `system-reserved=cpu=500m,memory=2Gi` | 90 / 85 |

Measured 2026-12-21: karnataka `k3s.service` 5.7G anon (k3s-server RSS 5.4G),
0.5-1 core; rest of `system.slice` under 1G; `user.slice` 2.6G anon. bihar
`k3s-agent` 0.6G anon, 0.25 core; `system.slice` 0.7G.

Images under `localhost/` carry `io.cri-containerd.pinned=pinned`, which the
kubelet GC skips. Re-import them with that label
(`k3s ctr -n k8s.io images import --label io.cri-containerd.pinned=pinned`)
or GC can remove them.

Swap: karnataka's 8G swap file is full of parked pages, `vm.swappiness=10`,
no swap-in/out under load (2026-12-21). Leave it.
