---
sidebar_position: 1
sidebar_label: "bootc-vdi"
title: "bootc-vdi"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/bootc-vdi
---

Virtual desktops from one bootc image, that keep themselves up to date.

- [KubeVirt](https://kubevirt.io) runs the desktops.
- [Flight Control](https://github.com/flightctl/flightctl) gives them their image
  and updates them.
- [Corral](https://github.com/tuna-os/corral) knows who uses which desktop, and
  shows its screen.

This project connects the three: desktops join Flight Control by themselves, and
an update waits while a person uses the desktop.

**Status:** early. The plugin works in the test cluster below, and nobody runs it
for real yet that we know of.

## Use it

You need KubeVirt with snapshots, Flight Control 1.4 with Kubernetes sign-in in
the same cluster, and Corral. The image needs Flight Control's agent, in the
version of your service, and cloud-init. `scripts/kind.sh` has such an image.
If your registry needs a sign-in or has its own CA, the image needs those too:
each desktop pulls its updates itself.

1. Install the plugin. Corral then takes only files that this repository's release
   workflow has signed, also for updates:

   ```sh
   corral marketplace add tuna-os \
     https://github.com/tuna-os/bootc-vdi/releases/latest/download/marketplace-index.json \
     --signer-identity https://github.com/tuna-os/bootc-vdi/.github/workflows/release.yml@refs/heads/main \
     --signer-issuer https://token.actions.githubusercontent.com
   corral plugin info tuna-os/bootc-vdi    # what it may do
   corral plugin install tuna-os/bootc-vdi --accept-permissions
   ```

2. Install the controller. Name the namespace of your pools:

   ```sh
   corral bootc-vdi install --namespace corral-vms
   ```

   The plugin knows the image of its own release. It finds Flight Control and copies its CA, shows what the controller may do,
   and asks. For GitOps, `--dry-run` prints the YAML, which is that of
   [`deploy/`](https://github.com/tuna-os/bootc-vdi/blob/main/deploy). For pools in more namespaces, name them all:
   `--namespace desks,labs`. Flags for the controller come after `--`, for
   example `-- --parallel=5`.

3. Make a fleet in Flight Control with your image. Its selector must have both
   labels. The second one is how updates wait for people:

   ```yaml
   selector:
     matchLabels:
       corral.dev/pool: office
       corral.dev/updates: "on"
   ```

4. Make the pool, and let it join:

   ```sh
   corral vdi pool create office --image registry.example.com/desktop:stable --size 25
   flightctl certificate request --expiration 365d > agent.yaml
   corral bootc-vdi join office --fleet office --agent-config agent.yaml
   rm agent.yaml
   ```

The controller starts each free desktop, lets it in, gives it the fleet's version
and stops it. After that you only change the fleet.

| Command | What it does |
|---|---|
| `corral bootc-vdi status` | Each desktop, its image and what it waits for |
| `corral bootc-vdi update-now DESKTOP` | Updates a desktop although a person has it. It restarts |
| `corral bootc-vdi limit POOL 7d` | Updates of the pool wait for a person for 7 days at most. `none` takes the limit away |
| `corral bootc-vdi follow POOL --fleet FLEET` | Gives a pool with [a new desktop for each session](#a-new-desktop-for-each-session) the image of the fleet |
| `corral bootc-vdi scan IMAGE` | Looks for [known vulnerabilities](#known-vulnerabilities-in-an-image) before a fleet gets the image |
| `corral bootc-vdi clean` | Removes the devices of deleted desktops from Flight Control |
| `corral bootc-vdi uninstall` | Takes the controller and its rights away |

`status` and `update-now` need no account in Flight Control. The controller
writes what it did to the ConfigMap `bootc-vdi-status` in its own namespace, and
`status` reads that. All commands use `corral-vms`, or the namespace that you give
with `--namespace`.

Corral shows the same: the widget **Desktop updates** and the page **Desktop
images** come from this plugin. A person whose desktop has an update waiting sees
**Update** beside it. That button needs Corral 0.10.0; `update-now` does the same
without it.

What happens to a desktop:

- **Nobody has it:** the controller reserves it, updates it and gives it back. Two
  of a pool at a time (`--parallel`). Nobody can get it in that time.
- **A person uses it:** it stays as it is, until they agree or leave. If the pool
  has a [limit](#a-last-day-for-updates), it restarts after that time.
- **A person has it and is away:** Corral has stopped it at the end of their session and
  keeps it for them. The controller starts it, updates it and stops it again. Corral
  refuses a start in that time, normally some minutes. The person keeps the desktop
  and its files. This needs a Corral with the
  [broker](https://github.com/tuna-os/corral/blob/main/docs/vdi.md#sessions-and-reclaim).
- **The update fails:** Flight Control's agent goes back to the old version. That
  desktop stays reserved, no other desktop of the pool starts that version, and
  the next change of the fleet repairs it.

### A last day for updates

A person who never leaves never updates, also when the update closes a security
hole. `corral bootc-vdi limit office 7d` sets how long updates of a pool wait. No
pool has a limit unless you set one.

- The time begins when Corral first tells the person of an update. Corral then shows
  the date beside the desktop, and warns in an open console an hour, ten minutes and
  a minute before.
- After that, the desktop updates and restarts, also under the person. Not all of a
  pool begin at once, so it can take longer.
- A person's date never comes forward or moves, also if a newer version comes or you
  change the limit. `none` takes the dates away too.
- A free desktop tries the version first, if there is one. A version that failed on a
  desktop of the pool forces nobody.

This needs a Corral that is newer than 0.10.0. An older one shows no date, and
removes it from the claim, so nothing is forced.

### A new desktop for each session

The desktops of a pool made with `--ephemeral` live for hours, so they do not join
Flight Control. They get the image of a fleet another way:

```sh
corral bootc-vdi follow kiosk --fleet kiosk --every 5m
```

- When the fleet has another image, Corral builds a new template from it. Then it
  makes the free desktops again. One that a person uses changes when they leave.
- If the build fails, the pool keeps its image and `corral bootc-vdi status` says why.
  `follow` tries that image again after an hour, and another one at once.
- Without `--every` it looks once. That is good for the pipeline that changes the fleet.
- It runs with your accounts in Kubernetes and in Flight Control, until you stop it. The
  controller does not do this: it has no right to build images or make VMs.
- Only the image counts. Other settings of the fleet do not reach these desktops.
- Give each image a tag or a digest of its own. `follow` does not see that a tag such as
  `latest` has moved.
- Corral does not delete the old template, so you can go back. Delete it when you do
  not need it.

### Known vulnerabilities in an image

```sh
corral bootc-vdi scan registry.example.com/desktop:v2 --fleet office
```

It fails if the new image has a serious vulnerability with a fix that the image of the
fleet does not have. Nearly every image has some, so only what is new counts. Without
`--fleet` or `--than IMAGE`, all of them count.

- Run it as a check on the change of the fleet in Git. It never changes a fleet, and
  does not stop someone who changes the fleet without it.
- It needs the [Grype](https://github.com/anchore/grype) command, and scans two images,
  which takes some minutes.
- It prints the image by its digest. Use that name in the fleet, because a tag can name
  another image tomorrow.
- `--limit` is `high`, unless you give another one. A vulnerability that is used in
  attacks counts whatever its severity is. Ones without a fix only show as a number.
- `--allow 'CVE-2026-1=we do not use it'` lets one through. A reason is needed.
- **If the scanner has no data for the system in the image, the scan fails.** Grype
  itself ends well then, and finds nothing in the packages of the system. New releases
  of Fedora can be like this. `--allow 'no-data=why'` goes on all the same.
- For the image that people have now, run it each day with `--report FILE`. The file has
  all findings with a fix, the digest, the time, and the age of the data.
- With `--save`, `corral bootc-vdi status` shows how many serious ones the images have
  that desktops run, and says so when the last scan is older than a week.

What it misses, tried in December 2026 on bootc images:

- **CentOS Stream and AlmaLinux:** Grype takes the data of RHEL for both. Each had more
  than 1400 serious entries without a fix, most of them for the kernel. They do not count.
- **Fedora:** Grype had data for 43, and almost none of it for packages other than the
  kernel. It had none for 45, which Bluefin uses.
- What people install in their home folder, and Windows desktops.

[Trivy](https://trivy.dev) did not see which system is in any of the five images that we
tried, so it checked none of their system packages, and still ended well.

### The credential of a pool ends

New desktops join with the credential from step 4, and it has an end date.
`status` and Corral's screens warn 30 days before. Make a new one and run `join`
again: it replaces the old one. Desktops that have joined do not need it.

### Desktops that were deleted

Their devices stay in Flight Control, because the controller has no right to
delete a device. `status` shows them as **VM deleted**. `clean` removes them with
your own account: the sign-in of the `flightctl` command, or `--server` and
`--token-file`. It asks first. Before it removes a device, it looks again for the
VM, and it stops if it cannot tell.

### Uninstall

`uninstall` lets the controller finish the updates that have begun, and then
removes it and its rights. Desktops, claims and devices stay. A desktop whose
last update failed stays reserved, and the command says how to give it back.

## The computer on the desk

Any browser works. [client](https://github.com/tuna-os/bootc-vdi/blob/main/client/README.md) is a bootc image for a PC that only shows
desktops: it starts, a person signs in, and it forgets them afterwards.

## Try it on one machine

```sh
scripts/kind.sh up      # cluster, KubeVirt, Flight Control, a registry
scripts/kind.sh image   # a bootc desktop image with the agent
scripts/kind.sh pool    # Corral makes a pool from the image, and it joins
scripts/kind.sh test    # people come and go while the image changes, then uninstall
scripts/kind.sh down
```

You need Linux with KVM, about 12 GB of memory, 60 GB of disk, and docker,
kubectl, kind, helm, jq, git, go and podman. The script uses `sudo` for podman
and for one line in `/etc/hosts`. It is for tests only. The `kind` workflow runs
the same script.

## Release

The `release` workflow releases `main` by itself, after `ci` and `kind` have
passed:

- at once, when notes for a new version land in `docs/releases/`, such as
  `v0.2.0.md`
- otherwise a week after the last release, as the next patch version, if something
  that it ships has changed

It publishes the controller's image, the plugin for Linux and macOS on amd64 and
arm64, checksums, and an index for `corral marketplace add`. The workflow signs all
of them with Sigstore. To pause it, disable it in the Actions tab.

## License

[Apache-2.0](https://github.com/tuna-os/bootc-vdi/blob/main/LICENSE)
