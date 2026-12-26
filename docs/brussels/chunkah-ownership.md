---
sidebar_position: 9
title: "Chunkah component ownership"
---

Chunkah splits the image into layers. It puts the files of one component
into one layer, so an update changes only the layers of the components that
changed. Chunkah reads the component of a file from the `user.component`
xattr. Brussels writes these xattrs from an ownership manifest before
Chunkah runs.

This flow is a copy of the flow in projectbluefin/dakota (branch
`testing`) and tuna-os/ohio.

## Why the old flow did not work

`scripts/gen-filemap.py` read the element list from
`bst show --deps run oci/layers/xfce-linux.bst`. That compose element has
only build dependencies, so the list had one element in it. The result was
0 components, and Chunkah split the image by size only (run 47989162624:
196836 unclaimed files, 2.9 GiB). The stack elements were also not
always in the CAS of the final CI job (run 36805045437).

## The new flow

1. `elements/oci/chunkah/xfce-linux.bst` (kind `chunkah-ownership`) reads
   the exact `oci/layers/xfce-linux.bst` artifact. It also reads the file
   lists of the stack elements and gcc, the inputs of the two composes. It
   writes `ownership/basis.json`: one owner for each file and symlink in
   the layer. A file without an element owner gets `dakota.integration`.
2. `oci/xfce-linux.bst` runs `ownership_metadata.py verify-basis` on the
   staged layer. The basis must match the layer path for path.
3. After `build-oci`, `ownership_metadata.py finalize-oci` reads the OCI
   archive (the image has one layer). It writes
   `.dakota/ownership-final.json` next to the OCI layout. This file is not
   in the image.
4. `just export` squashes the image. It sets `VERSION_ID` and removes the
   GNOME session files. Then `ownership_metadata.py rebind-exported`
   compares the squashed root with the sidecar and binds the result to
   the final image ID. The output goes to
   `.build-ownership/<image-id>/fakecap-manifest.tsv`.
5. `just chunkify` runs `scripts/chunkify.sh` of tuna-os/bst-ci at the
   commit in `bst_ci_rev` (`just/local-cache.just`). It uses only a
   manifest bound to the image ID. It applies the xattrs on an overlay
   with `files/fakecap/fakecap-restore`. Then it runs Chunkah v0.6.0 with
   `--max-layers 128`.

The CI job does not need the CAS after step 3. The sidecar is part of the
artifact that the job checks out before it deletes the CAS.

## The GNOME session files

The GNOME session files came from the gnomeos parent image, which the image
no longer has. `just export` still removes them, so an element that brings one
back cannot put a GNOME session in the image. `rebind-exported` accepts no change other than the
`os-release` version lines. Thus `scripts/ownership_export_removals.py`
removes the same paths from the sidecar first. One list,
`XFCE_ONLY_REMOVE` in `just/buildstream.just`, controls the two steps.
The export keeps the old mtime of each directory that it changes.

## Shared files

These files are copies of the Dakota files. Do not change them here.
`follow-dakota.yml` keeps them identical to Dakota:

- `plugins/chunkah-ownership.py`
- `plugins/chunkah-ownership.yaml`
- `scripts/ownership_metadata.py`
- `files/fakecap/fakecap-restore.c` (chunkify.sh compiles it; git ignores
  the binary)

The plugin sets the update interval from the element name. Its list knows
`bluefin/` and not `xfce-linux/`, so XFCE components get `monthly`. Before,
they had `weekly`. A change to that list must go to Dakota first.

## Tests

- `python3 -m pytest scripts/test_ownership_*.py` runs the Dakota tests.
  Use umask 022, because one test compares the modes of files.
- `tests/pytest/test_ownership_export_removals.py` tests the Brussels step.
- `DAKOTA_OWNERSHIP_REAL_BST=1 python3 -m unittest scripts.test_ownership_buildstream`
  builds a small project with the plugin in the bst2 container.
