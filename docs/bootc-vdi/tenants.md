---
sidebar_position: 6
title: "Tenants: keep teams apart"
---

Give each team a namespace of its own. The namespace is the wall: pools in one
namespace share it, and `--allow` on a pool only says who gets a desktop from it.

## What each layer keeps apart

| | Apart by namespace | Shared by all |
|---|---|---|
| Desktops, disks, Secrets | Yes, by the rights in Kubernetes | The machines they run on, if you do not set node pools |
| Network | Only with the [rules below](#network) | |
| People | Yes: each pool says who may use it | One sign-in, one address |
| Admins of Corral | **No**: who is in `CORRAL_ADMINS` is an admin of all pools | For admins of one team only, run a Corral for each team |
| The controller | It works in the namespaces that `install --namespace` names | One account with rights in all of them. Another `--controller-namespace` for each team keeps these apart too |
| Flight Control | **No**: its admins and the controller see the devices of all teams | |

## A team

```sh
kubectl create namespace design
kubectl -n design apply -f deploy/optional/desktops-network.yaml
corral bootc-vdi install --namespace design,labs    # name all of them, each time
corral bootc-vdi create studio -n design --image registry.example.com/studio:1 --size 10 --allow group:design
```

## People and groups

1. The identity provider puts the groups into a claim of the ID token.
2. `corral-auth --groups-claim groups --groups design,labs` passes on these groups and no
   others. The names must match exactly.
3. `--allow group:design` on the pool lets them in, and nobody else but admins.

**A pool without such a list is open to everybody who signs in,** also from other teams.
Making a pool asks for `--allow` or `--everybody` in a Corral newer than 0.10.0. Look at
the pools that you made before: `corral vdi pool show POOL`, and
`corral vdi pool set POOL --allow group:design`.

Give a group the name of its namespace, and one look shows who may use what. A change of
groups counts from the next sign-in, which can be 8 hours later. Corral's own list,
`corral vdi group add`, counts at once. See
[Corral's guide](https://github.com/tuna-os/corral/blob/main/docs/vdi.md#who-may-use-a-pool).

A person needs no rights in Kubernetes. Give `kubectl` rights only to who runs the pools:
a right to make VMs or Pods in a namespace is a right to all desktops in it.

## Network

[`deploy/optional/desktops-network.yaml`](https://github.com/tuna-os/bootc-vdi/blob/main/deploy/optional/desktops-network.yaml) closes
the desktops of a namespace. Only KubeVirt reaches them, which is the way of Corral's
screens, files and Remote Desktop. Desktops do not reach each other. They reach the
internet, names, Flight Control and Corral's cache of images, and nothing else in private
networks. An address of its own that Corral gives a VM in a tailnet does not work then. Add rules for your
registry and file servers.

**Put your own names in first.** The file expects KubeVirt in the namespace `kubevirt`, and
`kubectl get kubevirt -A` says where yours is. With a wrong name, Remote Desktop and all else
that uses the network of the desktop stops. The plain screen goes on.

**It does nothing without a network plugin that enforces NetworkPolicy.** Try it: from a
desktop, `nc` to port 22 of another one must fail.

It covers desktops on the network of the Pods. A desktop with a bridge to another network
(Multus) is open there.

## How much a team may use

```yaml
apiVersion: v1
kind: ResourceQuota
metadata: {name: desktops, namespace: design}
spec:
  hard:
    requests.cpu: "20"
    requests.memory: 90Gi        # 20 desktops with 4 GiB, and about 300 MiB for each VM itself
    requests.storage: 1500Gi
    persistentvolumeclaims: "70"
```

It counts desktops that run, so 20 of 50 desktops can be on at once. A desktop that has no
room does not start, also not for its update, so leave room for `--parallel` more. Storage
counts all desktops, home disks and templates. A new image needs room for one more template,
and a desktop that is made again needs its disk twice for a moment.

## Who did what

**Commands** write an Event in the namespace of the pool:

```console
$ kubectl -n design get events --field-selector source=corral-bootc-vdi
REASON      OBJECT        MESSAGE
LimitSet    pool/studio   oidc:alice: updates wait for a person for at most: 7d
UpdateNow   virtualmachine/studio-3   oidc:alice: update to version 12 now, although a person has it
```

The others are `CredentialSet`, `HoursSet` and `DeviceRemoved`, and in the namespace of the
controller `Installed` and `Uninstalled`. Kubernetes deletes Events after an hour, so send
them to your log system. They have the names that the cluster knows people by, which can be
mail addresses.

**The controller** logs each of its changes as JSON with `"msg":"audit"` and `action`, `vm`
or `device`, and `error` if it failed:

```sh
kubectl -n bootc-vdi logs deployment/bootc-vdi | jq 'select(.msg == "audit")'
```

It does not log when it renews its own reservation. It names desktops and not their people.

**Neither one is proof.** Who may write Events can write false ones, and `kubectl` changes a
pool without any. The audit log of Kubernetes has all requests with the real account:

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
  - level: Metadata
    verbs: [create, update, patch, delete]
    namespaces: [design, labs]
```

Corral acts with its own account for people on its pages, so this log shows Corral and not
the person. Who took, started or gave back a desktop is in
[Corral's task log](https://github.com/tuna-os/corral/blob/main/docs/vdi.md), at
`/api/tasklog`.
