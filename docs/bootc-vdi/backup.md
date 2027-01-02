---
sidebar_position: 3
title: "Back up home disks, and give one back"
---

Home disks are what a pool of new desktops has to keep. Everything else comes from the
image and from the fleet. [ADR-0001](https://github.com/tuna-os/bootc-vdi/blob/main/docs/adr/0001-user-state.md#backup) says why.

The commands here are the ones that `scripts/kind.sh desktop` runs on a cluster. They
need `kubectl`, `jq` and `corral`, and storage that can make snapshots.

**A snapshot alone is no backup.** It is often on the same storage as the disk, and is
gone with it. Let your backup program, such as Velero, copy the disks to another place.
Its own restore can do what is below, as long as the PVC keeps its name, its labels and
its annotations.

**The storage of the home disks must be able to make snapshots.** `corral bootc-vdi create`
puts them on the storage of `--storage-class`. `corral vdi pool create` takes the default
storage of the cluster, unless you name one with `--home-storage-class`. Choose before
people work there: a disk does not move later. `kubectl get volumesnapshotclass` must list
the driver that `kubectl get storageclass` shows for it.

## Save

Do it when the person has no desktop. A snapshot of a disk in use is like a computer that
lost its power.

```bash
NS=desks                                            # the namespace of the pool
CLASS=csi-snapclass                                 # kubectl get volumesnapshotclass
corral vdi -n "$NS" home list                       # whose disk is which
DISK=corral-home-1090e6414a63a1a768429e7a
```

```bash
# save
kubectl -n "$NS" get pvc "$DISK" -o json >"$DISK.json"
kubectl create -f - <<YAML
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata: {name: $DISK, namespace: $NS}
spec:
  volumeSnapshotClassName: $CLASS
  source: {persistentVolumeClaimName: $DISK}
YAML
kubectl -n "$NS" wait "volumesnapshot/$DISK" --for=jsonpath='{.status.readyToUse}'=true --timeout=15m
```

The file has the name that the person signs in with. Without the file you do not know
whose disk it is, so keep both.

## Give back

This puts the whole disk back to the time of the snapshot. What the person did after that
is gone.

1. The person gives their desktop back. `corral vdi -n "$NS" home list` then shows no
   desktop for the disk.
2. If the old disk is still there, look at it first: this deletes it for good.
   Corral refuses while a desktop has it.

   ```bash
   corral vdi -n "$NS" home delete "$DISK"
   ```

3. Make the disk again from the snapshot, for the same person:

```bash
# give back
jq '{apiVersion, kind,
  metadata: {
    name: .metadata.name, namespace: .metadata.namespace, labels: .metadata.labels,
    annotations: {
      "corral.dev/vdi-home-owner": .metadata.annotations["corral.dev/vdi-home-owner"],
      "corral.dev/vdi-home-member": ""}},
  spec: {
    accessModes: .spec.accessModes, volumeMode: .spec.volumeMode,
    storageClassName: .spec.storageClassName, resources: .spec.resources,
    dataSource: {apiGroup: "snapshot.storage.k8s.io", kind: "VolumeSnapshot", name: .metadata.name}}}' \
  "$DISK.json" | kubectl create -f -
```

The next desktop of that person has these files.

If the last command says `AlreadyExists`, the person was faster: they got a desktop after
step 2, and with it a new, empty disk. Begin again with step 1.
