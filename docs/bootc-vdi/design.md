---
sidebar_position: 4
title: "Virtual desktops from bootc images, with Flight Control"
---

**Status:** Steps 1 to 4 are built. The rest is not built.
**Date:** 2026-12-24
**Builds on:** [RFC-0001](https://github.com/tuna-os/corral/blob/main/docs/rfc/0001-vdi-plugin.md) (desktop pools),
[RFC-0005](https://github.com/tuna-os/corral/blob/main/docs/rfc/0005-integrated-display.md) (the display), both in
[Corral](https://github.com/tuna-os/corral)

This began as an RFC in Corral. It has its own project so that Corral stays a VM
manager. Where this page says that Corral does something with Flight Control, a
Corral plugin from this repository does it.

## Summary

A company describes its desktop as one bootc image. Each person gets a VM with
it on KubeVirt, opens it in a browser or an app, and it stays up to date by
itself. An update that fails goes back by itself.

Three projects do one job each:

| Project | Job |
|---|---|
| KubeVirt | Runs the VMs |
| [Flight Control](https://github.com/flightctl/flightctl) | Decides which image and settings each desktop has, updates them in steps, and reports their health |
| Corral | Pools, who has which desktop, the screen, and when a desktop is free |

Corral does not get its own update system. Flight Control does not learn about
users and sessions.

## What each side has today

Corral has pools, claims, a self-service page, one-click connect, and reclaim
on KubeVirt ([docs/vdi.md](https://github.com/tuna-os/corral/blob/main/docs/vdi.md)). It builds a VM disk from a bootc image
in the cluster. It has no link to Flight Control.

Flight Control has the following, from its
[documentation](https://github.com/flightctl/flightctl/tree/main/docs/user)
as read on 2026-12-24 (release 1.4.2, Apache-2.0):

- An agent in the image. The device asks to join, and a person
  [lets it in](https://github.com/flightctl/flightctl/blob/v1.4.2/docs/user/using/managing-devices.md).
- [Fleets](https://github.com/flightctl/flightctl/blob/main/docs/user/using/managing-fleets.md):
  devices with a label get the same image, in batches, and a batch must do well
  before the next one starts.
- Return to the last good system, with
  [greenboot](https://github.com/flightctl/flightctl/blob/main/docs/user/installing/configuring-device-greenboot.md).
- For KubeVirt, the way in is
  [cloud-init](https://github.com/flightctl/flightctl/blob/main/docs/user/using/provisioning-devices.md):
  the image has no credential, and the VM gets it at its first start.

Two things that its tutorial does not stress, found with the kind cluster below:
the agent in the image must have the service's version (its package repository
has release candidates too, and a 1.4.2 service refuses the 1.5.0-rc1 agent),
and a CentOS bootc image does not start cloud-init until the image links
`cloud-init.target`.

It says nothing about pools, clones, people, or sessions. Those are the gaps
that this project fills.

## Four problems to solve

### 1. Clones must not share an identity

The agent makes its private key at its first start, and that key is the device.
Today `corral vdi pool create` clones a golden VM that has already run. If its
agent ran too, all clones would be the same device. The same is true of the
machine ID and the SSH host keys, which Corral does not reset today.

So a pool for Flight Control starts from a **disk that never ran**: Corral
builds it from the bootc image and clones that. There is no golden VM to change
by hand. What people would change there goes in the Containerfile.

The plugin cannot see whether a golden VM of the old kind has run. But the agents
of its clones would all be one device, and the plugin lets a device in once only.

### 2. Nobody approves a hundred desktops by hand

Flight Control 1.4 wants a yes for each device that asks to join. (Its newer
documentation has an `EnrollmentApprovalPolicy`, which 1.4.2 does not have.)
The plugin's controller can say that yes itself, and better than a policy can:
the request has the UUID of the board, and KubeVirt sets that UUID. So it knows
which VM asks:

1. An admin gets one enrollment credential for each pool, with an end date.
   `corral bootc-vdi join` puts it in a Secret beside the pool's VMs, and writes
   the end date on the VMs. The controller may not read Secrets, but it reads the
   VMs already. After that date it starts no desktop to join, and says why.
2. The controller starts a free VM, and its agent asks to join.
3. The controller looks for a VM of the pool with that UUID which has not joined
   yet. Only then it approves. It sets the labels, among them the UID of the VM,
   and drops the labels that the agent asked for, so a VM cannot move itself to
   another fleet. From then on the label says which VM a device is, and not what
   the device reports.

If two devices ask with one UUID, or two VMs have one UUID, none is let in.

A person who is root on a desktop can read the credential and can claim any
UUID. If that desktop has joined, the controller refuses and logs it. If it has
not joined yet, a machine that knows its UUID could take its place. The UUID is
random and only the cluster's admins and the desktop itself can read it.

Flight Control can demand a TPM, but its documentation lists makers of real
chips only. Whether it can trust KubeVirt's virtual TPM is open.

### 3. An update must not restart a desktop that someone uses

This is the largest gap. A fleet restarts its devices when their batch comes.
Flight Control can wait for a time of day, but does not know about people.

A hook in the guest looks like the answer and is not. The agent runs
`beforeUpdating` before it changes anything, but when the hook says no, the
agent marks that version as failed and does not try it again
([`IsRetryable`](https://github.com/flightctl/flightctl/blob/v1.4.2/internal/agent/device/errors/errors.go),
read in 1.4.2). `beforeRebooting` fails into a rollback. Both say "this update
is broken", not "wait".

So the decision is made outside the desktop. The fleet takes only desktops with the
label `corral.dev/updates=on`, and a device that leaves a fleet keeps what it
has. Corral knows from its claims who uses which desktop.

The label alone is not enough. If it is on for all free desktops, a person can
get a desktop in the moment when its update has begun, and it restarts in front
of them. So the label is off almost always, and the controller uses the same lock
that Corral uses. In Corral a claim is a Lease in Kubernetes, and the first
writer wins:

- **A free desktop:** the controller takes the claim itself, then starts the VM
  and sets the label on. When the desktop runs the fleet's version, it sets the
  label off, stops the VM and gives the claim back. Corral gives people the other
  desktops in that time. Corral needed no change for this.
- **A desktop in use:** the person has the claim, so the controller cannot take
  it. It takes it after the person gives it back. `corral bootc-vdi update-now` is for a
  person who does not want to wait. The controller writes the version that waits
  on the person's claim, Corral shows a button, and the yes goes on the claim
  too. So it ends when the person leaves, and counts for that version only. The
  contract is in
  [Corral's documentation](https://github.com/tuna-os/corral/blob/main/docs/vdi.md),
  and another update system can use it.
- **A desktop whose person is away:** at the end of a session, Corral stops a desktop
  and leaves the claim to its person. If it waited until they give it back, most
  desktops would never update. So the controller borrows it: it writes the mark on
  the claim that Corral uses for its own stops (`corral.dev/vdi-release`), with the
  word `update`. While
  that is there, Corral does not start the desktop or give it to anybody. After 30
  seconds the controller looks again. If the person was faster, it takes the mark
  away. Else it updates the desktop, stops it and takes the mark away. The mark has
  an end, so when the controller dies, Corral stops the desktop and the person can have
  it. A free desktop of the pool tries each version first. In a pool without a free
  one, a version that fails does so on one person's desktop. It keeps its old image,
  and restarts once after their next start.
- **A version that fails:** the desktop keeps the claim, and no other desktop of
  the pool starts that version. A new version of the fleet repairs it.

Only a few desktops of a pool update at once.

An admin can set an end of patience for a pool. The controller then writes a date on
the person's claim, together with the version that waits, and Corral shows it. When
the date has come, the controller acts as if the person had said yes. The date does
not move, because the person may have planned with it. If the
version fails on any desktop of the pool, the controller takes the offer back,
with its date. The next version starts with a new one.

An admin can also set the hours in which updates of a pool may begin. The controller
looks at them before it takes a desktop. The `updateSchedule` of the fleet is another
matter, because the agent goes by it too: a desktop that is started outside it would
wait for hours, and nobody could get it. So the controller goes by the same rule as the
agent, and starts no desktop that its agent would leave as it is.

A pool can grow. Corral makes new desktops as clones of the template, so `join` prepares
the template like the desktops, and marks it with the name of the pool. A template of
two pools is left alone, because the desktops of the other one would join too.

The controller keeps nothing in memory that it needs: the Lease and the labels of
the device say where it was, so it can restart at any time.

Two controllers run, and one of them works: it holds the Lease `bootc-vdi` in their
namespace. When it cannot renew that for 20 seconds, it stops. Another one takes over
after 30 at the earliest, so there are never two at work, which would let too many desktops update.

If Flight Control does not answer, the controller gives back each desktop that it
borrowed and did not start yet, so nobody waits for a server that is away. An
update that has begun goes on when Flight Control answers again. Until then its
person cannot start the desktop, for an hour at most: then Corral stops it, and
they can.

A controller that goes away must not leave a desktop in the middle of this.
`corral bootc-vdi uninstall` first tells it to finish what it has begun and to
take no more desktops, and removes it when the labels are off and the claims are
back.

### 4. A desktop that is made new each time

Some pools give a fresh desktop for each session. Such a VM lives for hours. If
each joined Flight Control, the list would fill with devices that are gone, and
each would update itself for nobody.

These do not join. Corral makes them from the image that the fleet has now. When
the fleet's image changes, Corral builds the new disk first, and the next
session starts from it. An update then takes no time that anyone sees.

This is the kind of pool to begin with: people know it from other products, and an
update cannot go wrong on a desktop that somebody uses.

`corral bootc-vdi follow` does this. It runs once with the account of a person or a
pipeline, or in the cluster with `--in-cluster`, as a Deployment for each pool. Who may
build images in the namespace of the desktops can run any program in there and read its
Secrets. So the controller does not get that right: `follow` has an account of its own,
which can read fleets in Flight Control and nothing else. Nobody has both.

| | Own desktop | Fresh desktop |
|---|---|---|
| Joins Flight Control | Yes, each VM | No, `follow` reads the fleet's image |
| Update | In the VM, when it is free | The next session |
| Files of the person | On the VM's own disk | On a home disk of the person |
| Good for | People who change their system, such as developers | Everybody else |

Corral gives such a pool home disks with `corral vdi pool create --ephemeral --home-size 20Gi`.

## How it looks for an admin

```sh
corral vdi pool create office --image registry.example.com/desktop:2026-12-29 --size 25 \
  --ephemeral --accounts --home-size 20Gi --allow group:office
corral bootc-vdi follow office --fleet office --in-cluster
```

The first command is Corral's own and builds the disk and the pool. The second is
this project's plugin. For desktops that people keep, it is `join` in place of `follow`. After that, the admin changes the image in the fleet, best
from Git, as Flight Control intends. The plugin never writes to a fleet.

In the dashboard, the plugin's page **Desktop images** shows for each desktop its
image and what it waits for, failures first. The controller writes that to a
ConfigMap, so neither Corral nor its users need an account in Flight Control.
Pools with a new desktop for each session have no controller. The page and the widget
read their VMs instead, with the rights that `corral web` has in the cluster. If those are not
enough, the page says what it does not show.

A deleted VM leaves its device in Flight Control. The controller finds it by the
UID of the VM in the device's label, and has no right to delete it. An admin does
that with `corral bootc-vdi clean` and their own account. The command takes only
devices that the controller of the same cluster has reported. With a kubeconfig
for another cluster, all desktops would look deleted.

## One Flight Control for more than one cluster

Two clusters can have the same namespace with VMs of the same names. So:

- **A device belongs to a VM by the UID of the VM,** which no other cluster has. The names
  on the device are for people.
- **A device names its cluster** in the label `corral.dev/cluster`. That is the UID of the
  namespace `kube-system`. `install` reads it and gives it to the controller. Devices that
  joined earlier get the label too, 50 in each round.
- **A device of another cluster is never "deleted" here.** A device without the label can be
  of any cluster. `clean` says so and asks.
- **Update the controllers of all clusters before you run `clean`.** An older one does not
  write the label.
- **A desktop is let in by the UUID of its board.** If you set that UUID yourself in the VMs,
  do not use the same one in two clusters.
- **Pools with the same name** are in the same fleet, because its selector has only the
  name of the pool. Give them other names, or add `corral.dev/cluster` to the selector.

`install` finds Flight Control only in its own cluster, and the controller signs in with the
account that this cluster gives it. For another cluster you have to give `run` the address, the
CA and a token yourself. That was not tried.

## The computers on the desks

The computer that shows the desktop can also be a bootc image in a fleet: it
starts, a person signs in, and their desktop is there. Then one system keeps both
ends up to date. [client](https://github.com/tuna-os/bootc-vdi/blob/main/client/README.md) is that image. It shows Corral in a
browser and not in Corral's GNOME app: the app connects with a token of the server,
and the broker gives a desktop to persons only.

## Steps

1. **Try it.** `scripts/kind.sh` puts Flight Control, KubeVirt and Corral in one
   kind cluster. The `kind` workflow runs it, and it runs on a Linux machine too.
   Built.
2. **Pools from an image.** `corral vdi pool create --image`, without Flight
   Control. Also good on its own: no golden VM, and each clone has its own
   identity. Built.
3. **Join.** The credential, the approval by UUID, and `status`, also in
   Corral's dashboard. Built.
4. **Updates that wait for people.** Built, with a button in Corral.
5. **Fresh desktops** from the fleet's image, with home disks. Built. `scripts/kind.sh
   desktop` tests it with GNOME, where people have accounts.
6. **The computers on the desks.** The [image](https://github.com/tuna-os/bootc-vdi/blob/main/client/README.md) starts, shows
   the page and updates with a fleet, in a VM. It has not run on a real PC yet.

The screen matters for all of them. Corral's
[integrated display](https://github.com/tuna-os/corral/blob/main/display/README.md) is a prototype. One-click connect
opens it without a second sign-in.

## What others build

Read on 2026-12-24. None of these is about desktops that people use.

- [image-mode-fleet](https://github.com/raffaelespazzoli/image-mode-fleet) runs
  bootc servers on OpenShift Virtualization with Flight Control. It also lets a
  VM in only if its hardware UUID is that of a VM that runs, so two projects came
  to the same check. It changes the OS by making the VMs again from a new disk.
  It has no license that we found, so we use no code of it.
- [box1](https://github.com/box1-org/box1-docs/issues/46) updated a bootc VM on
  KubeVirt in place. The image needed a tag that moves, the registry's sign-in
  and its CA.
- [KubeVirt's request for bootc disks](https://github.com/kubevirt/kubevirt/issues/13212)
  is closed without a design, so Corral builds the disk.

## Not in this project

- Windows desktops. bootc and Flight Control's agent are for Linux. Windows
  pools stay as they are.
- A copy of Flight Control's pages in Corral. Corral shows the state and links
  to them.
- To install Flight Control. It has a
  [Helm chart](https://github.com/flightctl/flightctl/blob/main/docs/user/installing/installing-service-on-kubernetes.md).
  Its page asks for Kubernetes 1.35 or newer.

## Open questions

- The plugin's account can approve devices, list them and patch them
  ([the Role](https://github.com/tuna-os/bootc-vdi/blob/main/deploy/flightctl-role.yaml)). It needs the patch for labels
  only, but Flight Control has no smaller right. A patch could also change the
  settings of a device that no fleet owns, and that is most desktops most of the
  time. Would Flight Control take a right for labels alone?
- Who may restart a desktop to update it: the person only, or also an admin?
- Is one Flight Control for many clusters the normal case? Then Corral needs its
  address for each cluster.
