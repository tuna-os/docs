---
sidebar_position: 9
title: "Testing Bar and Strategy"
---

This document sets the testing bar for `tuna-remote` (issue #12).
Remote desktop opens an authenticated control channel into a user's
session over the internet; tests exist to prove safety properties before
code merges, not after.

## Core rules

1. **No weakening assertions to get green.**
   If a test fails, fix the code (or fix a demonstrably buggy test), never
   relax an assertion, skip a security check, or mark a failing security
   test `#[ignore]` to make CI pass.
2. **Security-critical paths require tests before merge.**
   Code touching any of the following cannot merge without tests covering
   both the happy path and failure/tamper paths:
   - Pairing code generation, Crockford base32 parsing, BLAKE3/Argon2id
     derivation, and invitation encryption/expiry/single-use (`crates/tuna-remote-protocol`).
   - Bidirectional `session_key` proof (`crates/tuna-remote-protocol` and transport handshake).
   - Canonical CBOR `SessionEvent` signing, `prev` hash-chaining, and sequence verification.
   - Three-point consent enforcement (portal session, `p2panda-auth` group permission,
     daemon state machine `CONTROLLING` input gate).
   - Single-action revocation and post-revoke portal closure verification.
3. **Test revocation as hard as connection.**
   Every connect/consent test suite must pair with revocation and crash tests:
   - Revoking mid-view and mid-control closes the portal session, drops the
     iroh connection, appends `session.revoked`, and zeroizes session keys.
   - Failed portal closure verification produces a loud, visible error—never
     silent success.
   - Killing the daemon process mid-revoke leaves no surviving portal session
     or active network stream.
4. **Negative tests are mandatory.**
   Required negative cases:
   - Ambiguous/invalid characters (`I`, `L`, `O`, `U`), wrong code, expired
     code (>10 min), and replayed/reused invitation blob.
   - Topic-only guess without invitation decryption failing the session-key proof.
   - Single user-facing error (`"that code did not work"`) across missing,
     expired, and undecryptable discovery outcomes.
   - Input frames injected in `WAITING_FOR_SHARER`, `DISCOVERED`, `CONNECTED`,
     and `VIEWING` states are dropped and counted, never queued or forwarded.
   - Control requested before view consent, or granted when any of the 3
     enforcement points disagrees, fails closed.
   - Tampered payload, deleted event, reordered event, and forged signature
     in the audit log are detected.
   - Untrusted oversized/malformed frames or chat payloads rejected within
     strict allocation bounds.

## Coverage policy (#12, #13)

- **Tool:** `cargo-llvm-cov` (chosen over `cargo-tarpaulin` for native LLVM
  source-based coverage without ptrace/container issues).
- **Gate:**
  - `tuna-remote-protocol`: minimum **85% line coverage** enforced in CI.
  - Security state machine and consent/revocation logic in
    `tuna-remote-daemon`: covered by named unit and two-daemon integration tests.
- **Explicitly uncovered areas (listed, never hidden):**
  - Live Wayland compositor / `xdg-desktop-portal` GUI confirmation dialogs
    in unit tests (covered instead by the headless E2E harness in #11
    ([e2e-harness.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/e2e-harness.md)) and the hardware runbook in [manual-attended-flow.md](https://github.com/tuna-os/tuna-remote/blob/main/docs/manual-attended-flow.md)).
  - Hardware GPU VA-API / NVENC encoder paths when CI lacks GPU hardware
    (software H.264 / frame path runs in CI).
  - GTK4 widget event wiring requiring a live display server (app state
    controllers and formatting/sanitization logic are unit-tested natively).
    The exception is the helper viewer's input wiring, which
    `gtk_ui::viewer_input_tests` runs with synthetic input under its own `Xvfb`.
    That test is skipped when `Xvfb` is not installed, but fails instead if `CI` is set.

## Fuzzing

`wire_frames` feeds arbitrary bytes to two decoders of untrusted peer CBOR,
`decode_control_frame` and `decode_video_frame`. `handshake_proof` feeds them to
`decode_handshake_frame`, which reads what a peer sends before it has proven that
it knows the session key. `bootstrap_list` feeds arbitrary UTF-8-lossy input to
the parser for configured bootstrap peers. All need nightly Rust and `cargo-fuzz`
(`cargo install cargo-fuzz --locked`). CI does not run them. From
`crates/tuna-remote-protocol`:

```sh
cargo +nightly fuzz run wire_frames -- -runs=10000
cargo +nightly fuzz run handshake_proof -- -runs=10000
cargo +nightly fuzz run bootstrap_list -- -runs=10000
```

## Mutation testing

Line coverage does not show whether a test would notice a changed comparison or a
flipped boundary. `cargo-mutants` rewrites the security-critical code of
`tuna-remote-protocol` (`record.rs`, `pairing.rs`, `state.rs`, `wire.rs`) one
operator at a time and reruns the tests. A mutant that no test fails on has
"survived" and points at a missing assertion. CI does not run it. From the
workspace root:

```sh
cargo install cargo-mutants --version 27.1.0 --locked
cargo mutants -p tuna-remote-protocol --in-place -- --lib -- --skip p2panda_boundary
```

The scope is set in `.cargo/mutants.toml`. It leaves out `src/p2panda_boundary*`
and the `argon2_bench` example. The trailing arguments run only the unit tests of
the four files, without the live networking tests, which keeps a full run to about
half an hour on two cores. Tests use `Argon2Params::TEST_FAST`. The same command runs
from the manual `mutation-testing` workflow in the Actions tab, which is not a
required check. Both install `cargo-mutants` 27.1.0, the version the clean run
was made with. Raise the version in both places together.

The run must report no surviving mutants. A mutant that cannot be killed, because
it behaves identically to the original, goes into `exclude_re` in
`.cargo/mutants.toml` with a comment giving the reason. Otherwise add a test that
fails on it. Rerun this after changing the four files.

## PR merge checklist

A PR may merge only when:

- [ ] `cargo fmt --all -- --check` passes.
- [ ] `cargo clippy --workspace --all-targets -- -D warnings` passes.
- [ ] `cargo test --workspace` passes with zero ignored security tests.
- [ ] New or changed behavior includes named tests matching the security
      invariant or state transition it pins.
- [ ] `cargo audit` and `cargo deny check` pass (no disallowed licenses or
      unpatched advisories).
- [ ] Coverage gate and MSRV check pass.
