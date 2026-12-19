import hashlib
import json

import pytest
from conftest import load_module

label_oci = load_module("label-oci.py", "label_oci")

SHA = "0123456789abcdef0123456789abcdef01234567"
SOURCE = "https://github.com/tuna-os/Tavern"


def _blob(layout, value):
    data = json.dumps(value).encode()
    digest = hashlib.sha256(data).hexdigest()
    path = layout / "blobs" / "sha256"
    path.mkdir(parents=True, exist_ok=True)
    (path / digest).write_bytes(data)
    return {"digest": f"sha256:{digest}", "size": len(data)}


def _layout(tmp_path):
    config = _blob(tmp_path, {"config": {"Labels": {"org.flatpak.ref": "app/x/x86_64/stable"}}})
    manifest = _blob(tmp_path, {"config": {"mediaType": "c", **config}, "layers": []})
    (tmp_path / "index.json").write_text(json.dumps({"manifests": [{"mediaType": "m", **manifest}]}))
    return tmp_path


def _raw(layout, digest):
    return (layout / "blobs" / "sha256" / digest.split(":", 1)[1]).read_bytes()


def test_adds_labels_and_keeps_layout_consistent(tmp_path):
    layout = _layout(tmp_path)
    label_oci.label_layout(layout, SHA, SOURCE)
    entry = json.loads((layout / "index.json").read_text())["manifests"][0]
    manifest_raw = _raw(layout, entry["digest"])
    assert entry["size"] == len(manifest_raw)
    assert hashlib.sha256(manifest_raw).hexdigest() == entry["digest"].split(":", 1)[1]
    config_ref = json.loads(manifest_raw)["config"]
    config_raw = _raw(layout, config_ref["digest"])
    assert config_ref["size"] == len(config_raw)
    assert hashlib.sha256(config_raw).hexdigest() == config_ref["digest"].split(":", 1)[1]
    labels = json.loads(config_raw)["config"]["Labels"]
    assert labels["org.opencontainers.image.revision"] == SHA
    assert labels["org.opencontainers.image.source"] == SOURCE
    assert labels["org.flatpak.ref"] == "app/x/x86_64/stable"
    assert len(list((layout / "blobs" / "sha256").iterdir())) == 2


@pytest.mark.parametrize("revision", ["main", "abc123", SHA.upper(), ""])
def test_rejects_non_sha_revision(tmp_path, revision):
    with pytest.raises(ValueError):
        label_oci.label_layout(_layout(tmp_path), revision, SOURCE)


def test_main_reports_missing_layout(tmp_path):
    assert label_oci.main(["--oci-dir", str(tmp_path), "--revision", SHA, "--source", SOURCE]) == 1
