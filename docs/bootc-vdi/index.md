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

This project connects the three: you change the image of a fleet, and people get it
the next time they sign in. Nothing restarts in front of a person.

**Status:** early. The plugin works in the test cluster below, and nobody runs it
for real yet that we know of.

## Which kind of pool

| | A new desktop for each session | A desktop that a person keeps |
|---|---|---|
| Make it with | `--ephemeral --accounts --home-size 20Gi` | none of these |
| Files | In the home folder, on a disk that follows the person | On the desktop |
| What a person installs in the system | Is gone at the next session | Stays |
| A new image comes | With the next session | In the desktop, while nobody uses it |
| In Flight Control | The fleet only, and no devices | Each desktop is a device |
| This project runs | `follow`, which builds the template | The controller |

**Begin with the first one.** Every session starts from the image that you tested, and a
broken desktop is repaired by signing in again. Take the second one for people who
change their system, such as developers.

## Use it

You need KubeVirt with snapshots, Flight Control 1.4 with Kubernetes sign-in in
the same cluster, and a Corral that is newer than 0.10.0: older ones have no `--allow`,
`--everybody` or `--accounts`.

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

   Then let it say what is missing in your cluster. It changes nothing, and you can run
   it again after each step:

   ```sh
   corral bootc-vdi check --ephemeral
   ```

   `flightctl login` signs you in to Flight Control, which the next steps need.

2. Let people get desktops in Corral's web page. Two settings of `corral web` do that,
   and both are off at first:

   - `CORRAL_VDI_BROKER=1` turns the desktops on.
   - `CORRAL_ADMINS` names the admins. **Without it, everybody is an admin**, and can
     open every screen. Pools with accounts do not work until it is set.

   People sign in through what is in front of Corral:
   [Corral's page](https://github.com/tuna-os/corral/blob/main/docs/vdi.md#self-service-broker)
   has the ways to do that.

3. Make the pool, and say who may use it: `--allow` names a login or a group, once for
   each. `--everybody` lets in everybody who signs in.

   ```sh
   corral bootc-vdi create office --image registry.example.com/desktop:2026-12-29 --size 25 \
     --ephemeral --accounts --home-size 20Gi --allow group:office
   ```

   It makes a fleet in Flight Control with this image, has Corral build a template and
   clone the desktops, and installs what gives the pool each new image of the fleet. If
   it stops half way, run the same command again. It makes nothing twice.

   `--accounts` signs each person in to GNOME with an account of their own. It needs an
   image with GDM, and is a
   [Preview](https://github.com/tuna-os/corral/blob/main/docs/vdi.md#accounts) in Corral.

After that you only change the image in the fleet, best from Git. Flight Control shows
no devices for this fleet, and that is right: these desktops live for hours and do not
join. `corral bootc-vdi status` shows them, with the image of each.

For desktops that people keep, do steps 1 and 2 and then
[this](#desktops-that-people-keep).

Do you keep fleets in Git? Then make this one there, and `create` takes it as it is:

```yaml
apiVersion: flightctl.io/v1beta1
kind: Fleet
metadata: {name: office}
spec:
  selector: {matchLabels: {corral.dev/pool: office, corral.dev/updates: "on"}}
  template:
    spec:
      os: {image: registry.example.com/desktop:2026-12-29}
```

## Commands

| Command | What it does |
|---|---|
| `corral bootc-vdi check [POOL --fleet FLEET]` | What is missing before a pool can work, and how to repair it |
| `corral bootc-vdi create POOL --image IMAGE` | Makes a pool that updates itself, or finishes one that is half made |
| `corral bootc-vdi status` | Each desktop, its image and what it waits for |
| `corral bootc-vdi follow POOL --fleet FLEET` | Gives a pool with [a new desktop for each session](#a-new-desktop-for-each-session) the image of the fleet |
| `corral bootc-vdi hours POOL "mon-fri 20:00-06:00 Europe/Berlin"` | Updates of the pool begin [in these hours](#when-updates-may-begin) only. `any` takes them away |
| `corral bootc-vdi update-now DESKTOP` | Updates a desktop although a person has it. It restarts |
| `corral bootc-vdi limit POOL 7d` | Updates of the pool wait for a person for 7 days at most. `none` takes the limit away |
| `corral bootc-vdi scan IMAGE` | Looks for [known vulnerabilities](#known-vulnerabilities-in-an-image) before a fleet gets the image |
| `corral bootc-vdi clean` | Removes the devices of deleted desktops from Flight Control |
| `corral bootc-vdi uninstall` | Takes the controller and its rights away |

`status` and `update-now` need no account in Flight Control. The controller
writes what it did to the ConfigMap `bootc-vdi-status` in its own namespace, and
`status` reads that. In that ConfigMap, a report about many desktops is compressed. All commands use `corral-vms`, or the namespace that you give
with `--namespace`.

The controller has health checks and metrics for Prometheus:
[docs/observability.md](https://github.com/tuna-os/bootc-vdi/blob/main/docs/observability.md) has them, and alerts to begin with.

Where the files of a person are, what a kiosk keeps, and what to back up:
[docs/adr/0001-user-state.md](https://github.com/tuna-os/bootc-vdi/blob/main/docs/adr/0001-user-state.md). To back up what people keep, see
[docs/backup.md](https://github.com/tuna-os/bootc-vdi/blob/main/docs/backup.md).

No internet in the cluster? Each release has `images.txt`: what to copy to your registry, and
the flag that takes the name of the copy. Copy with
`oras cp -r`, so that the signatures come along: `cosign copy` leaves them behind. Has your
registry a certificate of your own CA?
`create` and `follow --in-cluster` take it with `--registry-ca ca.pem`.

Windows desktops, and a site without internet: what works, and what we do not know, is in
[docs/adr/0002-windows-and-no-internet.md](https://github.com/tuna-os/bootc-vdi/blob/main/docs/adr/0002-windows-and-no-internet.md).

More than one team? [docs/tenants.md](https://github.com/tuna-os/bootc-vdi/blob/main/docs/tenants.md) says how to keep them apart, and where
to see who changed what.

Corral shows the same: the widget **Desktop updates** and the page **Desktop
images** come from this plugin. They also show pools with a new desktop for each
session, which have no controller. A person whose desktop has an update waiting sees
**Update** beside it. That button needs Corral 0.10.0; `update-now` does the same
without it.

## A new desktop for each session

```sh
corral bootc-vdi follow office --fleet office --in-cluster
```

- When the fleet has another image, Corral builds a new template from it. Then it
  makes the free desktops again. One that a person uses changes when they leave.
- If the build fails, the pool keeps its image and `corral bootc-vdi status` says why.
  `follow` tries that image again after an hour, and another one at once.
- An image can build and then not start. With `--try 10m`, Corral starts one VM from it
  first, which nobody can get. If its guest agent does not answer in that time, the pool
  keeps its image too. The image needs `qemu-guest-agent`. An image that starts and has
  no working desktop session passes. This needs a Corral newer than 0.10.0.
- Only the image counts. Other settings of the fleet do not reach these desktops, and
  its `updateSchedule` does not count either: no desktop restarts under a person.
- Give each image a tag or a digest of its own. `follow` does not see that a tag such as
  `latest` has moved.
- Corral does not delete the old template, so you can go back. Delete it when you do
  not need it.

**Its account is strong.** To build a template is to run a VM. So who has this account
can run any program in the namespace of the pools, and read the Secrets there. Keep
other things out of that namespace. In Flight Control the account can read fleets, and
nothing else. The controller does not get these rights, and this account cannot touch
a device. The command shows all of it and asks first; `--dry-run` prints the YAML.

Without `--in-cluster` it looks once, with your own accounts in Kubernetes and in Flight
Control. That is good for the pipeline that changes the fleet. `--every 5m` goes on
until you stop it.

## Desktops that people keep

The image needs Flight Control's agent, in the version of your service, and cloud-init.
`scripts/kind.sh` has such an image. If your registry needs a sign-in or has its own CA,
the image needs those too: each desktop pulls its updates itself.

1. Install the controller. Name the namespace of your pools:

   ```sh
   corral bootc-vdi install --namespace corral-vms
   ```

   The plugin knows the image of its own release. It finds Flight Control and copies its
   CA, shows what the controller may do, and asks. For GitOps, `--dry-run` prints the
   YAML, which is that of [`deploy/`](https://github.com/tuna-os/bootc-vdi/blob/main/deploy). For pools in more namespaces, name them
   all: `--namespace desks,labs`. Flags for the controller come after `--`, for example
   `-- --parallel=5`.

2. Make the pool:

   ```sh
   corral bootc-vdi create devs --image registry.example.com/desktop:1 --size 25 \
     --allow group:devs
   ```

   It makes the fleet and the desktops, and gets the credential with which they join. Do
   you have a pool already? Then get the credential yourself:

   ```sh
   flightctl certificate request --expiration 365d > agent.yaml
   corral bootc-vdi join devs --fleet devs --agent-config agent.yaml
   rm agent.yaml
   ```

The controller starts each free desktop, lets it in, gives it the fleet's version
and stops it. After that you only change the fleet.

`join` also prepares the template of the pool. So the pool can grow, by hand or by
itself, and new desktops join like the first ones. If `join` says that it could not
prepare the template, run it again after the pool grew: `status` shows desktops that
wait for it as **not joined**.

**The fleet looks empty in Flight Control most of the time.** A desktop is in it only
while it updates: that is how updates wait for people, and why the selector of the fleet
must have `corral.dev/updates: "on"`. To see all desktops of a pool there, look for the
label `corral.dev/pool`, or use `corral bootc-vdi status`.

### What happens to a desktop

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

### When updates may begin

A desktop updates as soon as nobody uses it, also at noon. To keep that out of the
working day, give the pool hours:

```sh
corral bootc-vdi hours devs "mon-fri 20:00-06:00 Europe/Berlin"
```

The days are those on which the hours begin. An update that began in the hours may end
after them. These do not wait: a new desktop that joins, a person who says yes, and a
desktop whose [last day](#a-last-day-for-updates) has come.

An `updateSchedule` in the fleet works too, and is stricter, because the agent in the
desktop goes by it: then a yes and a last day wait as well. Name its `timeZone`. A
person's desktop that starts its update and misses the schedule goes back to them, and
installs the update in the next one if it runs then. So use one of the two, and
take `hours` unless the fleet has other devices too.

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

### The credential of a pool ends

New desktops join with the credential of `create` or `join`, and it has an end date.
`status` and Corral's screens warn 30 days before. Make a new one and run `join`
with it: it replaces the old one. Desktops that have joined do not need it.

### Desktops that were deleted

Their devices stay in Flight Control, because the controller has no right to
delete a device. `status` shows them as **VM deleted**. `clean` removes them with
your own account: the sign-in of the `flightctl` command, or `--server` and
`--token-file`. It asks first. Before it removes a device, it looks again for the
VM, and it stops if it cannot tell. Does [more than one
cluster](https://github.com/tuna-os/bootc-vdi/blob/main/docs/design.md#one-flight-control-for-more-than-one-cluster) use your Flight Control? Then
update the controller in each of them first.

## Known vulnerabilities in an image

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
  attacks counts whatever its severity is. Ones without a fix only show as a number,
  beside the number for the image of today.
- `--allow 'CVE-2026-1:openssl@3.2.2-6=we do not use it'` lets one through, in that version
  of that package. Without the version, or without the package, it lets more through. A
  reason is needed.
- To see that your own pipeline built the image, add `--signer-identity` and
  `--signer-issuer`, as in `corral marketplace add` above. The scan then fails unless that
  identity signed the image with [cosign](https://github.com/sigstore/cosign), by the digest
  that was scanned. `--attestation spdxjson` also asks for its signed list of packages.
  Signatures with a key of your own are not checked: use `cosign verify --key` with the
  name that the scan prints.
- **If the scanner has no data for the system in the image, the scan fails.** Grype
  itself ends well then, and finds nothing in the packages of the system. New releases
  of Fedora can be like this. `--allow 'no-data=why'` goes on all the same.
- Grype refuses data that is older than 5 days. `--max-data-age 24h` asks for newer data.
  Where there is no internet, bring the data in a folder (`grype db`), and name it with
  `--grype-db-dir`: nothing is downloaded then. `--max-data-age 14d` gives you more time.
- **Signatures without internet:** cosign downloads the keys of Sigstore. Bring them as a
  file and name it with `--trusted-root`. After `cosign initialize` on another computer, it
  is `trusted_root.json` below `~/.sigstore`. The keys change now and then, so bring it again
  with each new image. The image in your registry needs its signature beside it:
  `cosign copy` takes both.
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

## Uninstall

`uninstall` removes what follows a fleet in the cluster, with its account. It lets the controller finish the updates that have begun, and then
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
scripts/kind.sh fresh   # a pool with a new desktop for each session
scripts/kind.sh desktop # the same with real GNOME desktops, accounts and home disks
scripts/kind.sh down
```

You need Linux with KVM, about 12 GB of memory, 100 GB of disk, and docker,
kubectl, kind, helm, jq, git, go, node and podman. The script uses `sudo` for podman
and for one line in `/etc/hosts`. It is for tests only. The `kind` workflow runs
the same script.

## Release

The `release` workflow releases `main` by itself, after `ci` and `kind` have
passed:

- at once, when notes for a new version land in `docs/releases/`, such as
  `v0.2.0.md`
- otherwise a week after the last release, as the next patch version, if something
  that it ships has changed

It publishes the images of the controller and of `follow --in-cluster`, the plugin for Linux and macOS on amd64 and
arm64, checksums, and an index for `corral marketplace add`. The workflow signs all
of them with Sigstore. To pause it, disable it in the Actions tab.

## License

[Apache-2.0](https://github.com/tuna-os/bootc-vdi/blob/main/LICENSE)
