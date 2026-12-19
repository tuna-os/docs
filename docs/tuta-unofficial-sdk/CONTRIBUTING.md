---
sidebar_position: 2
title: "Contributing"
---

## Setup

```sh
git clone --recursive https://github.com/tuna-os/tuta-unofficial-sdk
cd tuta-unofficial-sdk
sh prepare.sh
```

For an existing clone, run `git submodule update --init --recursive` first.
You need stable Rust (1.88 or newer), a C compiler, Python 3 and git.
`prepare.sh` is a quick no-op when `prepared/` is current.

## Changing the SDK patches

The `upstream` submodule (tutabridge, with tutanota inside) is source only.
Our changes to the Tuta SDK live in `sdk-patches/` as numbered `.patch` files,
applied in name order by `prepare.sh` onto a copy in `prepared/`.

1. Add or edit a patch in `sdk-patches/` (next free `NN-` number; plain file,
   name made of letters, digits, `_`, `.`, `-`).
2. Run `sh prepare.sh`. It fails if a patch does not apply.
3. Never edit `upstream/` or `prepared/` by hand.

A patch may expose SDK internals; it must not add cryptography of its own.
See the security model in `README.md`.

## Before opening a PR

Run what CI runs: `cargo fmt ... --check`, `cargo clippy --workspace
--all-targets --locked --offline -- -D warnings`, `cargo test --workspace
--locked --offline` and `cargo-deny`. After any `Cargo.lock` change run
`scripts/cargo-sources.sh`. For `android/` changes run
`./gradlew :tuta-sdk-jvm:test` there. Add a `CHANGELOG.md` entry for
user-visible changes and reference the issue in the PR.
