#!/usr/bin/env python3
"""Record which app commit an exported Flatpak OCI image was built from.

`flatpak build-bundle --oci` labels the image with the Flatpak metadata but
not with the source commit, so nobody can go from a published image to the
app commit it holds. This script adds two labels to the image config of an
OCI layout directory:

  org.opencontainers.image.revision  the checked-out SHA of the app repository
  org.opencontainers.image.source    the app repository URL

It rewrites the config blob, the manifest that names it, and index.json, and
removes the blobs it replaced.
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

SHA_RE = re.compile(r"^[0-9a-f]{40}$")


def _blob_path(layout, digest):
    return layout / "blobs" / "sha256" / digest.split(":", 1)[1]


def _read_blob(layout, digest):
    return json.loads(_blob_path(layout, digest).read_bytes())


def _write_blob(layout, value):
    data = json.dumps(value, separators=(",", ":")).encode()
    hexdigest = hashlib.sha256(data).hexdigest()
    (layout / "blobs" / "sha256" / hexdigest).write_bytes(data)
    return {"digest": f"sha256:{hexdigest}", "size": len(data)}


def _drop_blob(layout, digest, keep):
    if digest != keep:
        _blob_path(layout, digest).unlink(missing_ok=True)


def label_layout(layout, revision, source):
    """Add the labels to every image in the layout. Returns the new labels."""
    layout = Path(layout)
    if not SHA_RE.match(revision):
        raise ValueError(f"revision must be a full 40-character commit SHA, got {revision!r}")
    added = {
        "org.opencontainers.image.revision": revision,
        "org.opencontainers.image.source": source,
    }
    index_path = layout / "index.json"
    index = json.loads(index_path.read_text())
    if not index.get("manifests"):
        raise ValueError(f"{index_path} lists no manifests")
    for entry in index["manifests"]:
        manifest = _read_blob(layout, entry["digest"])
        old_config = manifest["config"]["digest"]
        config = _read_blob(layout, old_config)
        config.setdefault("config", {}).setdefault("Labels", {}).update(added)
        new_config = _write_blob(layout, config)
        manifest["config"].update(new_config)
        new_manifest = _write_blob(layout, manifest)
        old_manifest = entry["digest"]
        entry.update(new_manifest)
        _drop_blob(layout, old_config, new_config["digest"])
        _drop_blob(layout, old_manifest, new_manifest["digest"])
    index_path.write_text(json.dumps(index))
    return added


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--oci-dir", required=True)
    parser.add_argument("--revision", required=True, help="full commit SHA of the app repository")
    parser.add_argument("--source", required=True, help="app repository URL")
    args = parser.parse_args(argv)
    try:
        added = label_layout(args.oci_dir, args.revision, args.source)
    except (ValueError, OSError, KeyError) as error:
        print(f"label-oci: {error}", file=sys.stderr)
        return 1
    for key, value in added.items():
        print(f"{key}={value}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
