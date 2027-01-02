---
sidebar_position: 5
title: "Switching bihar and karnataka to Ohio, headless (plan)"
---

**This is a plan ([#226](https://github.com/tuna-os/cluster/issues/226)). Nothing here has been run on the hosts.
The switch is an operator's step.** Today's safety net is in [control-plane.md](https://github.com/tuna-os/cluster/blob/main/docs/control-plane.md).

## From Ohio's source

Read at [tuna-os/ohio `d14b209`](https://github.com/tuna-os/ohio/tree/d14b209). This describes the source, not a tested host.

| Finding | File |
|---|---|
| `tailscale`, `tailscale-setup`, `podman` and `distrobox` (the 2.x Go port) are in the image. A preset enables `tailscaled`. | `elements/bluefin/deps.bst`, `distrobox.bst`, `tailscale.bst` |
| `lvm2` and `openssh` are dependencies of libvirt, which the image includes. This says nothing about `sshd` being enabled. | `elements/bluefin/libvirt.bst`, `virtualization.bst` |
| No k3s in `elements/` or `files/`. | |
| `/usr/local` links to `/var/usrlocal`, `/opt` to `/var/opt`. | `elements/oci/layers/bluefin-stack.bst` |
| Secure Boot signed builds add `lockdown=integrity`. | `elements/bluefin/lockdown-kargs.bst`, `secure-boot.bst` |
| Kargs: `splash`, `bluetooth.disable_ertm=0`, `zswap.*`. `boot-splash-kargs.bst` (`rhgb quiet loglevel=3`) exists but is **not** included. | `elements/tuna/splash-kargs.bst`, `bluetooth-kargs.bst`, `elements/bluefin/zswap-config.bst` |
| Sets `vm.swappiness=100` in `/usr/lib/sysctl.d/60-zswap.conf`, and creates `/var/swap/swapfile` (up to 8 GiB). | `elements/bluefin/zswap-config.bst`, `swapfile.bst` |
| The kernel config enables SELinux, AppArmor and `HSA_AMD`. Which security module is active was not checked. | `files/linux/fdsdk-config.sh` |

**Secure Boot can stop a headless node from booting.** Ohio's `README.md` says that with Secure Boot on,
Ohio boots only after its own key is enrolled; a key enrolled for Bluefin does not count. On each node:

1. Run `mokutil --sb-state`.
2. Find out whether the disk is encrypted and how it unlocks: `lsblk -f; sudo cat /etc/crypttab /proc/cmdline`
   (`crypto_LUKS`; `tpm2` options). With TPM unlock, have the passphrase or recovery key in hand:
   changing Secure Boot can make the disk ask for it, and that stops a headless boot until someone types it.
3. If Secure Boot is on, **turn it off in firmware before switching** (step 4 of [Each node](#each-node-on-the-node-unless-it-says-kubectl)).

Turning it on again is optional and comes later, at the console, once Ohio is running: follow the README's
remaining steps (`ujust enroll-secure-boot-key`, reboot, MokManager, firmware). It adds `lockdown=integrity`,
so repeat the health gates afterwards.

**Image.** `README.md` documents `bootc switch` with `:stable` and `:testing`; the issue chose `:testing`.
Resolve the digest once, record it in the issue, and use it on **both** nodes:

```sh
skopeo inspect --format '{{.Digest}}' docker://ghcr.io/tuna-os/ohio:testing
IMG=ghcr.io/tuna-os/ohio@sha256:<digest>   # set this in each shell used below
cosign verify "$IMG" \
  --certificate-identity-regexp '^https://github\.com/tuna-os/ohio/\.github/workflows/build-ohio\.yml@refs/heads/testing$' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com   # cosign 3.0 or later (README.md)
```

## Checks not answered by the source

Run the host command on each node today and save the output. Keep it off GitHub: it holds addresses,
network names and account names. Run the image command where given, on karnataka (bihar's link is slow),
with `run() { sudo podman run --rm "$IMG" sh -c "$1"; }`. Repeat the host command after each node boots Ohio
(`rpm-ostree` is for today's system only).

| Check | Command | Pass |
|---|---|---|
| k3s location | Host: `command -v k3s; systemctl cat 'k3s*' \| grep -E '^# /\|^ExecStart'` | Binary under `/usr/local` or `/var`, units under `/etc`; nothing from Fedora's `/usr` |
| Layered packages | Host, today: `rpm-ostree status` | No layered or overridden package the node needs (they do not carry over, and `bootc switch` may refuse) |
| sshd | Host: `systemctl is-enabled sshd; systemctl is-active sshd`. Image: `run 'ls /usr/lib/systemd/system/sshd*'` | `enabled`, `active`; image has the same unit name |
| Network link | Host: `nmcli -f NAME,TYPE,DEVICE,AUTOCONNECT,FILENAME connection show --active`; for the uplink, `sudo nmcli -f connection.interface-name,connection.permissions,802-11-wireless-security.psk-flags,802-11-wireless.powersave connection show '<name>'` (Ethernet: only the `connection.` fields) | Profile under `/etc/NetworkManager/system-connections`, autoconnect, no user in `permissions`, `psk-flags` 0 (not in a user's keyring: nobody logs in). After boot: up without a login, same device name and address |
| Network driver | Host: `ethtool -i <dev>; modinfo -F firmware <driver>; sudo dmesg \| grep -i firmware`. Image: `run 'find /usr/lib/modules -name "<module>.ko*"; ls /usr/lib/firmware/<path>*; command -v NetworkManager wpa_supplicant iwd'` | Image has the same module, the firmware file the host loads and, for Wi-Fi, the supplicant in use today (`systemctl is-active wpa_supplicant iwd`) |
| Wi-Fi power saving (off on bihar) | Host: `iw dev <dev> get power_save; grep -rEi 'powersave\|power_save' /etc/NetworkManager /etc/modprobe.d /etc/udev/rules.d /etc/systemd/system`. Image: `run 'command -v iw'` if what sets it uses `iw` | Still `off` after boot, set by the same file |
| Names and DNS | Host: `hostnamectl --static; ls -l /etc/resolv.conf; resolvectl status; getent hosts github.com` | Same hostname (it is the k3s node name), names resolve. Ohio replaces `/etc/resolv.conf` with the `systemd-resolved` stub (`elements/bluefin/network.bst`) |
| Tailscale | Host: `systemctl is-enabled tailscaled; tailscale status; tailscale serve status` | `enabled`, node online, same serve entries |
| Disks, LVM, RAID | Host: `lsblk -f; cat /proc/mdstat; sudo vgs; sudo lvs`. Image: `run 'command -v lvm mdadm cryptsetup'` | Same volume groups and arrays, volumes active; the image has the tool for each layer in use |
| fstab | Host: `cat /etc/fstab; sudo findmnt --verify`, then `findmnt` on each target. Image: `run 'command -v mkfs.<type>'` per type | No errors, every entry mounted, etcd, containerd and kubelet bind mounts included |
| Firewall and netfilter | Host: `systemctl is-active firewalld nftables; iptables --version; sudo nft list ruleset \| head`. Image: `run 'command -v iptables nft conntrack firewall-cmd'` | Every tool and service in use today exists |
| Kernel for k3s and CNI | Host: `sudo k3s check-config` | No `missing` or `fail` that today's output lacks |
| SELinux | Host: `getenforce; cat /sys/kernel/security/lsm; grep -ri selinux /etc/rancher /etc/systemd/system/k3s*`. Image: `run 'command -v getenforce; ls /etc/selinux'` | Known whether Ohio enforces it. If not, no k3s option or unit requires it |
| Users and groups | Host: `getent passwd; getent group`. Image: `run 'cat /usr/lib/passwd /usr/lib/group /etc/passwd /etc/group'` | No name changes UID/GID, no UID/GID reused; files in `/etc` and `/var` keep their owners |
| Kargs | Host: `cat /proc/cmdline`; today also `rpm-ostree kargs`. Image: `run 'cat /usr/lib/bootc/kargs.d/*.toml'` | Every karg the node needs is present after boot |
| Sysctl and swap | Host: `sysctl vm.swappiness; swapon --show` | karnataka keeps `vm.swappiness=10` (add an `/etc/sysctl.d/99-*.conf` if needed) |
| I/O latency | Host: `systemctl show system.slice -p IODeviceLatencyTargetUSec; ls /etc/systemd/system.control/system.slice.d /etc/systemd/system/*.d; find /sys/fs/cgroup -maxdepth 2 -name io.latency` | Same drop-ins and target; `io.latency` files exist |
| User timers | Host, as James: `systemctl --user list-timers --all; loginctl show-user "$USER" -p Linger` | Same timers, `Linger=yes` |
| System timers | Host: `systemctl list-timers --all` | `cluster-observer-du` kept; note what `uupd` does |
| GPU (karnataka) | Host: `ls -l /dev/kfd /dev/dri; lsmod \| grep amdgpu` | Both devices present with usable permissions; `kubectl get node karnataka -o yaml \| grep amd.com/gpu` shows the same count |

## gufo

`apps/gufo/gufo.yaml` has `replicas: 0` because karnataka lacks memory for the model alongside its other
work. So **the OS switch alone cannot meet the issue's "gufo answers"**. Running gufo permanently is a
separate decision. For a temporary test, with CI paused and karnataka uncordoned: on Bluefin before its
drain, and on Ohio after its uncordon and before CI resumes.

Suspend the parent `flux-system` Kustomization first: it applies `clusters/home/apps.yaml`, which sets
`suspend: false` on `apps-gufo`, so suspending only `apps-gufo` is undone within 10 minutes and the pod stops.

```sh
flux suspend kustomization flux-system
flux suspend kustomization apps-gufo
kubectl -n gufo scale deploy/gufo --replicas=1
kubectl -n gufo rollout status deploy/gufo --timeout=10m
kubectl -n gufo logs deploy/gufo      # note the runtime used: ROCm or Vulkan
kubectl -n gufo port-forward svc/gufo 8737 & sleep 3; curl -f localhost:8737/ready; kill %1
```

Always finish with these, also when a step above fails: while `flux-system` is suspended, changes under
`clusters/home` are not applied.

```sh
kubectl -n gufo scale deploy/gufo --replicas=0
flux resume kustomization apps-gufo
flux resume kustomization flux-system
```

## Runbook

bihar first, then karnataka. **Stop at any failed check. Do not start karnataka until bihar has passed
every one.** etcd runs with `unsafe-no-fsync`, so a hang or power cycle during karnataka's reboot can
corrupt it: the fresh snapshot is required.

### Before either node: pause CI and hive-lite

```sh
for q in pipelines konflux; do kubectl patch clusterqueue $q --type=merge -p '{"spec":{"stopPolicy":"Hold"}}'; done
kubectl -n tuna-ci get autoscalingrunnersets -o custom-columns=NAME:.metadata.name,MAX:.spec.maxRunners  # record
kubectl -n tuna-ci patch autoscalingrunnerset <name> --type=merge -p '{"spec":{"maxRunners":0}}'          # each
kubectl -n hive-lite scale deploy/hive-lite-reef --replicas=0
kubectl get pipelineruns -A; kubectl -n tuna-ci get pods      # wait for running work to finish
```

Also stop James's hive-lite timers that start work (keep `hive-lite-etcd-offhost.timer`), and record which.

### Each node (on the node, unless it says `kubectl`)

1. Record `sudo bootc status`, `systemctl get-default` and the check outputs. On an ostree system, keep
   today's deployment: `sudo ostree admin pin 0` (confirm index 0 is booted). Have console access ready,
   with a local password that works. **For bihar this is required before its reboot** (console, or a wired
   link already tested on Bluefin): its uplink is Wi-Fi, and if that fails under Ohio there is no SSH,
   Tailscale or k3s agent.
2. karnataka only, immediately before the switch:
   - `sudo k3s etcd-snapshot save --name pre-ohio`
   - Copy it off: `systemctl --user start hive-lite-etcd-offhost.service`, then
     `ssh bihar sudo ls -l /var/backups/etcd-karnataka` must list the `pre-ohio` file with its full size.
   - Server token copy, without printing it:
     `sudo cat /var/lib/rancher/k3s/server/token | ssh bihar sudo cmp - /etc/rancher/k3s/join-token && echo same`
3. `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data`. With bihar drained, its
   pinned services (registry and build caches, hive-lite) are down.
4. If Secure Boot is on: at the console, `sudo systemctl reboot --firmware-setup`, turn it off and boot
   Bluefin again. Confirm the disk unlocks and the network comes up before going on. For karnataka, the API is down
   during this reboot too.
5. `sudo bootc switch "$IMG"`
6. `sudo systemctl set-default multi-user.target`
7. `sudo bootc status` shows `$IMG` staged. `sudo systemctl reboot`. For karnataka, expect the API to be down.
8. Health gates, all required:
   - `/etc/os-release` says Ohio; `systemctl get-default` says `multi-user.target`; `bootc status` shows the recorded digest.
   - `systemctl --failed` shows nothing new; the host checks above pass.
   - `kubectl get nodes` shows both Ready (bihar stays `SchedulingDisabled` until uncordoned).
   - `kubectl get --raw '/readyz?verbose' | grep etcd` is ok.
   - karnataka: WAL fsync p99 under 25 ms (see [control-plane.md](https://github.com/tuna-os/cluster/blob/main/docs/control-plane.md#health-gates)), `/var` at least 100G free.
9. `kubectl uncordon <node>`. On bihar, check `kubectl get pods -A -o wide` for its pinned services.

After karnataka, resume: set both `stopPolicy` values to `None`, restore each `maxRunners`, scale
`hive-lite-reef` to its earlier count and restart the timers. Then confirm a PipelineRun and an ARC job
pass, the off-node copy runs, and `flux get kustomizations` is ready. After bihar passes, the same resume
is safe if karnataka waits; pause again before switching it.

The nodes are pinned to a digest and get no updates. Once both are accepted, choose whether to run
`sudo bootc switch ghcr.io/tuna-os/ohio:testing`. A later update replaces the Bluefin rollback target
unless that deployment is pinned.

### Rollback

`sudo bootc rollback`, then `sudo systemctl reboot` (drain first if the node still answers). If it does not
come up, or has no network, do this at the console (or pick the previous deployment in the boot menu).
Afterwards restore the recorded default target, and check `/etc` and file labels: changes made under Ohio to `/etc` do not follow, and files
written to `/var` may lack SELinux labels. For lost etcd data, use
[Restore from a snapshot](https://github.com/tuna-os/cluster/blob/main/docs/control-plane.md#restore-from-a-snapshot).

## Then write into control-plane.md

Only once both nodes run Ohio:

- Both nodes run Ohio, headless, with the image reference and update policy.
- The tested switch and rollback steps, including Secure Boot.
- Where k3s is installed, and any host setting added for Ohio (kargs, sysctl, units).
- Whether SELinux is enforcing, and any change to the restore runbook.
- The measured WAL fsync p99, and gufo's test result.
