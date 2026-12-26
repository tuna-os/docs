---
sidebar_position: 4
title: "Internet pairing check (two machines)"
---

The live rendezvous (`P2pandaNetRendezvous`, issue #18) finds peers through
**bootstrap peers**. The project runs no public bootstrap host yet, so
`DEFAULT_BOOTSTRAP_PEERS` is empty; operators configure peers with the
`TUNA_REMOTE_BOOTSTRAP` environment variable. The rendezvous nodes and the
session endpoints both use the public iroh relays from `wire.rs`, so neither
computer needs an open port.

## What CI checks

`scripts/isolated-pairing.sh` puts a helper and a sharer in separate network
namespaces that can reach a local relay and bootstrap node but not each other.
It checks that pairing fails without a relay, works with one, and works when
the bootstrap node is known only by its relay. It runs as a normal user on most
distributions, needs no internet, and takes a minute or two after the build. It
does not cover real routers or the public relays.

The workflow `internet-pairing.yml` runs a helper, a sharer and a bootstrap
node on three separate GitHub-hosted machines. They meet over the real internet
through the public relays: the sharer looks up the code, dials the helper by its
endpoint ID, and both complete the authenticated handshake. It runs when the
code it exercises changes, or by hand. It does not cover:

- home routers;
- the GTK app in its Flatpak on two hosts. The
  [`flatpak-lab` workflow](https://github.com/tuna-os/tuna-remote/blob/main/docs/e2e-harness.md#two-flatpak-lane) covers two installed
  Flatpaks on one host.

## Format

`TUNA_REMOTE_BOOTSTRAP=<64-hex node id>@<address>[,<64-hex node id>@<address>...]`

An address is one of:

- `<ip:port>`, for a node with a public IP address;
- the `http://` or `https://` URL of the node's relay, for a node without one.
  See [bootstrap-node.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/bootstrap-node.md#without-a-public-ip-address).

Invalid hex, a node id that is not 32 bytes, or a bad address is rejected.

## Running the check

1. Start a bootstrap node as described
   in [bootstrap-node.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/bootstrap-node.md). It prints the
   `TUNA_REMOTE_BOOTSTRAP` value for the next steps.
2. On machine A (inside the Flatpak: `flatpak run --env=... <app-id>`, or via
   `flatpak run --command=sh`), run the sharer:

   ```sh
   TUNA_REMOTE_BOOTSTRAP=<id>@<address> TUNA_REMOTE_TEST_TOPIC=7K3Q-9F2M \
   TUNA_REMOTE_TEST_ROLE=share \
   cargo test -p tuna-remote-daemon internet_pairing_via_bootstrap -- --ignored --nocapture
   ```

3. On machine B, run the same command without `TUNA_REMOTE_TEST_ROLE`. It
   resolves the code through salted-topic (PSI) intersection and asserts the
   invitation matches.

The test skips with a message when `TUNA_REMOTE_BOOTSTRAP` or
`TUNA_REMOTE_TEST_TOPIC` is unset. Use a fresh code per run.

To check the session handshake too, run what the workflow runs: with
`TUNA_REMOTE_BOOTSTRAP` and `TUNA_REMOTE_PAIRING_CODE` set on both machines,
`cargo run -p tuna-remote-daemon --example internet_pairing -- helper` on one
and `... -- sharer` on the other.

Rate-limiting behaviour of the rendezvous is described under Q1 in
[security-model.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/security-model.md).
