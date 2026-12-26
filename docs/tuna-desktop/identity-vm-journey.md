---
sidebar_position: 33
title: "Identity journey on three VMs through Corral"
---

`scripts/tuna-corral-identity-journey` drives the exit criterion of
accounts phase 2
([#1547](https://github.com/tuna-os/tuna-desktop/issues/1547),
[design](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/accounts-collab-office.md#2-tuna-identityd)) on real Ohio
VMs: two people, with real Online Accounts sign-ins, the real keyring, and
emoji verification (SAS) done by a person in an ordinary Matrix client.

**No run has been recorded yet.** Ohio must ship `tuna-identityd` first:
its binary, `/usr/bin/tuna-identityd`, and its D-Bus activation file. On an
image without them the journey stops at preflight and says so. Until a run
is recorded, the evidence for `org.tunaos.Identity1` is what
[P-EX-IDENTITY](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-EX-IDENTITY.md) lists, with stand-ins for Online
Accounts and the keyring.

## What it checks

The VMs are A (Alice), B (Bob) and A2 (Alice's second machine). A step whose
prerequisite failed is recorded as `not-exercised`, never as a pass.

| Step | Passes when |
|---|---|
| preflight | Every VM ships the daemon, reaches the homeserver, and holds one Matrix account in Online Accounts, for the expected user. A and A2 are different devices. The booted image digests are recorded |
| keys | After `UseRecoveryKey`, `WhoAmI` on A and B reports `device-signed`, `cross-signed` and `backed-up` |
| unpublished | Alice and Bob share a room, Alice's `published` is false, and B's `ResolveUser` returns no keys |
| unverified | After `SetPublished(true)` on A, B's `ResolveUser` and `ResolveKey` give Alice's key with `verified=false` |
| verified | A person verifies Alice and Bob by emoji, and both calls then say `verified=true` |
| tampered | With another key in Alice's profile field on the server, B gets no keys and cannot resolve her real one. With the original put back, she is verified again |
| restored | On A2, `WhoAmI` first fails with `RestoreNeeded`, `UseRecoveryKey` returns `restored`, and the key is the same as A's |

The script never signs anyone's key itself. The guest side,
`scripts/lib/identity_guest.py`, calls `org.tunaos.Identity1` on the user's
session bus. The script reads recovery keys from files and passes them to
the guest on stdin. Passwords, recovery keys and access tokens are not
recorded.

## Running it

Use throwaway accounts on a throwaway server only. The script refuses any
homeserver that is not plain `http` on `127.0.0.1`. Do these in order.

1. **Start the homeserver.** Run Synapse with the Matrix Authentication
   Service (MAS) on this host's loopback, configured as in the
   [evidence of 2026-12-09](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accounts/2026-12-09-matrix-journey/README.md#the-vm-and-the-servers).
   The commands below use its ports: Synapse on 18109, MAS on 18180.
2. **Create fresh Alice and Bob** with `mas-cli manage register-user`, each
   with a random password in a 0600 file. Accounts from an earlier run do
   not work: Bob has already verified Alice there.
3. **Set up encryption for each** in an ordinary Matrix client on this host,
   such as Element, with a separate profile per person. Turn on recovery,
   which also sets up cross-signing, and save each recovery key in a 0600
   file. Stay signed in, and do not verify Alice and Bob with each other
   yet.
4. **Create three VMs** from one Ohio image, pinned by digest, that ships
   `tuna-identityd`. Create and start each one as in the
   [accounts journey](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accounts-matrix-journey.md#running-it).
5. **Sign in on each VM** with the accounts journey and `--keep-account`,
   which leaves out its `remove` step: Alice on A and A2, Bob on B. Give
   each run its own `--label`. The input for MAS's pages is in the
   evidence README:

   ```sh
   scripts/tuna-corral-accounts-journey --keep-account --vm tuna-q-identity-a --label identity-a \
     --kube-context karnataka-k3s --image ghcr.io/tuna-os/ohio@sha256:<digest> \
     --homeserver http://127.0.0.1:18109 --login-api http://127.0.0.1:18180 \
     --tunnel-port 18109 --tunnel-port 18180 --matrix-id http://127.0.0.1:18109 \
     --username alice --password-file <file> <provider and browser input> --out <directory>
   ```

   Leave the VMs running and logged in. Do not call
   `org.tunaos.Identity1` on A2 before the journey does: before A's key is
   backed up, the daemon there would make a second key.
6. **Run the journey:**

   ```sh
   scripts/tuna-corral-identity-journey --kube-context karnataka-k3s \
     --vm-a tuna-q-identity-a --vm-b tuna-q-identity-b --vm-a2 tuna-q-identity-a2 \
     --image ghcr.io/tuna-os/ohio@sha256:<digest> \
     --homeserver http://127.0.0.1:18109 --login-api http://127.0.0.1:18180 \
     --tunnel-port 18109 --tunnel-port 18180 \
     --username-a alice --password-file-a <file> --recovery-key-file-a <file> \
     --username-b bob --password-file-b <file> --recovery-key-file-b <file> \
     --out docs/accounts/<date>-identity-journey
   ```

7. **Verify by emoji when it asks.** Start the verification from Bob's
   client, accept it in Alice's, compare the emoji and confirm in both. The
   script waits 15 minutes; `--sas-timeout` changes that.
8. **Commit the manifest**, `manifest.json`, under
   `docs/accounts/<date>-identity-journey/`, with a README that names the
   image, the servers and the Matrix client used. Then update
   [P-EX-IDENTITY](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-EX-IDENTITY.md) and this page.

The script exits 0 only if every step passed. It logs out its own sessions
on the server and closes its tunnels, also after a failure. It does not
delete the VMs, the accounts or the server.

## Limits

- This is a run by hand, not a CI gate. CI tests the script against a fake
  homeserver and fake VMs (`scripts/tests/test_corral_identity_journey.py`).
- That SAS was done in a client is what the person running it attests. The
  script sees only its result, the cross-signing signature.
