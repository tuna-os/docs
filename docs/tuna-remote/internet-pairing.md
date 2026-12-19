---
sidebar_position: 3
title: "internet pairing"
---

The live rendezvous (`P2pandaNetRendezvous`, issue #18) finds peers through
**bootstrap peers**. The project runs no public bootstrap host yet, so
`DEFAULT_BOOTSTRAP_PEERS` is empty; operators configure peers with the
`TUNA_REMOTE_BOOTSTRAP` environment variable. Connections between peers use
the public iroh relays from `wire.rs`.

## Format

`TUNA_REMOTE_BOOTSTRAP=<64-hex node id>@<ip:port>[,<64-hex node id>@<ip:port>...]`

Invalid hex, a node id that is not 32 bytes, or a bad address is rejected.

## Running the check

1. On a machine with a reachable address, run any daemon node and note its
   node id (`LiveRendezvousNode::node_id`) and bound address; this is the
   bootstrap peer. Open its UDP port.
2. On machine A (inside the Flatpak: `flatpak run --env=... <app-id>`, or via
   `flatpak run --command=sh`), run the sharer:

   ```sh
   TUNA_REMOTE_BOOTSTRAP=<id>@<ip:port> TUNA_REMOTE_TEST_TOPIC=7K3Q-9F2M \
   TUNA_REMOTE_TEST_ROLE=share \
   cargo test -p tuna-remote-daemon internet_pairing_via_bootstrap -- --ignored --nocapture
   ```

3. On machine B, run the same command without `TUNA_REMOTE_TEST_ROLE`. It
   resolves the code through salted-topic (PSI) intersection and asserts the
   invitation matches.

The test skips with a message when `TUNA_REMOTE_BOOTSTRAP` or
`TUNA_REMOTE_TEST_TOPIC` is unset. Use a fresh code per run. The real
two-Flatpak internet verification remains open on #18.

Rate-limiting behaviour of the rendezvous is described under Q1 in
[security-model.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/security-model.md).
