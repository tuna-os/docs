---
sidebar_position: 73
title: "Running tests locally"
---

How to run, on your own machine, the checks the `ci` workflow
(`.github/workflows/ci.yml`) runs. For what each
verification layer must prove, see [the test strategy](https://github.com/tuna-os/tuna-desktop/blob/main/docs/test-strategy.md).
Install the packages listed under [Prerequisites](https://github.com/tuna-os/tuna-desktop/blob/main/docs/development.md#prerequisites)
first; each proof names anything extra it needs.

Most lanes run on self-hosted runners for this repository's own branches
and on GitHub-hosted runners for forks; the steps and assertions are the
same on both. See [CI runners](https://github.com/tuna-os/tuna-desktop/blob/main/docs/ci-runners.md) for what runs where and the
switch back to GitHub-hosted runners.

Each section lives in one of four topic files. Add a new section to the file
it belongs to, and list it here under its own anchor.

## CI lanes and local checks

Lane selection, the `just` recipes, the pull request checklist, and reading a
failed run.

- <a id="which-lanes-a-pull-request-runs"></a>[Which lanes a pull request runs](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#which-lanes-a-pull-request-runs)
  - <a id="merge-queue"></a>[Merge queue](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#merge-queue)
  - <a id="workflows-ci-calls-on-a-pull-request"></a>[Workflows `ci` calls on a pull request](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#workflows-ci-calls-on-a-pull-request)
  - <a id="where-coverage-and-visual-capture-run"></a>[Where coverage and visual-capture run](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#where-coverage-and-visual-capture-run)
  - <a id="runas-unit-tests-in-the-merge-group"></a>[Runa's unit tests in the merge group](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#runas-unit-tests-in-the-merge-group)
- <a id="before-opening-a-pr"></a>[Before opening a PR](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#before-opening-a-pr)
- <a id="local-iteration-with-just"></a>[Local iteration with `just`](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#local-iteration-with-just)
- <a id="dependency-caches"></a>[Dependency caches](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#dependency-caches)
- <a id="proof-shards"></a>[Proof shards](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#proof-shards)
- <a id="parity-ledger-check"></a>[Parity ledger check](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#parity-ledger-check)
- <a id="when-a-run-fails"></a>[When a run fails](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#when-a-run-fails)
  - <a id="why-ci-gate-looked-flaky"></a>[Why ci-gate looked flaky](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/ci-lanes.md#why-ci-gate-looked-flaky)

## Nested proofs, stress and fuzzing

The proofs that run the compositor and shell in a nested session, how to
write settings in them, and the stress and fuzzing suites.

- <a id="nested-proofs"></a>[Nested proofs](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#nested-proofs)
- <a id="measuring-direct-scanout-on-a-physical-gpu"></a>[Measuring direct scanout on a physical GPU](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#measuring-direct-scanout-on-a-physical-gpu)
- <a id="settings-writes-in-proofs"></a>[Settings writes in proofs](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#settings-writes-in-proofs)
- <a id="settings-bindings-in-unit-tests"></a>[Settings bindings in unit tests](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#settings-bindings-in-unit-tests)
- <a id="shell-state-across-session-transitions"></a>[Shell state across session transitions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#shell-state-across-session-transitions)
- <a id="pointer-motion-barriers-and-input-aids"></a>[Pointer motion barriers and input aids](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#pointer-motion-barriers-and-input-aids)
- <a id="slideshow-paint-identities"></a>[Slideshow paint identities](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#slideshow-paint-identities)
- <a id="slideshow-receipt-identity"></a>[Slideshow receipt identity](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#slideshow-receipt-identity)
- <a id="native-orca-speech-proof"></a>[Native Orca speech proof](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#native-orca-speech-proof)
- <a id="dictation-input-method"></a>[Dictation input method](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#dictation-input-method)
- <a id="one-ibus-daemon-owner"></a>[One IBus daemon owner](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#one-ibus-daemon-owner)
- <a id="nested-stress-and-torture-suite"></a>[Nested stress and torture suite](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#nested-stress-and-torture-suite)
- <a id="control-decoder-fuzzing"></a>[Control decoder fuzzing](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#control-decoder-fuzzing)
- <a id="extension-request-sequence-fuzzing"></a>[Extension request-sequence fuzzing](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/nested-proofs.md#extension-request-sequence-fuzzing)

## VM, installed-image and hotplug proofs

The lanes that boot an image or drive real DRM connectors through vkms.

- <a id="marlin-vm-lane"></a>[Marlin VM lane](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md#marlin-vm-lane)
- <a id="gnome-core-applications-installed-image-evidence"></a>[GNOME Core applications: installed-image evidence](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md#gnome-core-applications-installed-image-evidence)
- <a id="gtk-office-suite-qualification-lane"></a>[gtk-office-suite qualification lane](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md#gtk-office-suite-qualification-lane)
- <a id="output-hotplug-storm"></a>[Output hotplug storm](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/vm-proofs.md#output-hotplug-storm)

## Parity, animation and frame cost

Captures compared with GNOME 51, the animation clock they use, and frame cost.

- <a id="pixel-parity-capture-not-in-ci"></a>[Pixel parity capture (not in CI)](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#pixel-parity-capture-not-in-ci)
- <a id="runa-against-the-gtk-shell"></a>[Runa against the GTK shell](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#runa-against-the-gtk-shell)
- <a id="rounded-background-blur-parity"></a>[Rounded background blur parity](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#rounded-background-blur-parity)
  - <a id="background-effect-lifetime"></a>[Background-effect lifetime](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#background-effect-lifetime)
- <a id="animation-clock-and-motion-policy"></a>[Animation clock and motion policy](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#animation-clock-and-motion-policy)
- <a id="frame-cost"></a>[Frame cost](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#frame-cost)
- <a id="release-screenshots"></a>[Release screenshots](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing/parity-and-performance.md#release-screenshots)
