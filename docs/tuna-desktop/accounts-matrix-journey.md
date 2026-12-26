---
sidebar_position: 7
title: "Matrix account journey through Corral"
---

`scripts/tuna-corral-accounts-journey` adds a Matrix account in a real
Ohio VM the way a person would, then checks what apps see. It covers the
exit criterion of accounts phase 1
([#1546](https://github.com/tuna-os/tuna-desktop/issues/1546),
[design](https://github.com/tuna-os/tuna-desktop/blob/main/docs/design/accounts-collab-office.md)). In Settings > Online
Accounts, the person picks Matrix, types a homeserver, signs in on the
server's page in the browser, and gets back an account. Apps then see the
account on D-Bus, `GetAccessToken` refreshes it, and removing it signs
the device out on the server. Like the [daily-driver
journey](https://github.com/tuna-os/tuna-desktop/blob/main/docs/corral-journey.md), it uses the VM's own keyboard and pointer
and leaves a frame and a list of checks for each step.

One run covers one homeserver. Run it once against Spindle's built-in
OAuth provider and once against Synapse with the Matrix Authentication
Service (MAS). The run of 2026-12-09 is in
[accounts/2026-12-09-matrix-journey](https://github.com/tuna-os/tuna-desktop/blob/main/docs/accounts/2026-12-09-matrix-journey/README.md).

## What it does

1. **Tunnel.** The homeserver is a throwaway one on the host's loopback.
   `virtctl ssh -R` publishes each of its ports on the guest's loopback,
   so the guest reaches it at the same `http://127.0.0.1:PORT` as the
   host. Loopback is the only plain-http address that the provider
   accepts (Ohio's `0004` patch), and it is the only address that is the
   same on both sides.
2. **preflight.** From the guest, `auth_metadata` answers. The server
   offers OAuth 2.0 sign-in. A separate password session for the same
   user (device `OBSERVER`) can read the server's device list. GOA holds
   no Matrix account yet. The receipt records the booted image digest.
3. **session.** Logs in at GDM, or unlocks, with the keyboard. Turns off
   the idle lock for this test account, because the journey is slow
   through the console. Checks that `tuna-shell-gtk` and `goa-daemon`
   are running.
4. **settings.** Starts `gnome-control-center online-accounts` in the
   user's service manager. No browser is running yet.
5. **provider.** Clicks the provider's row under Connect an Account.
6. **sign-in.** Types the homeserver address and presses Enter. The
   browser must open the authorization endpoint that the server
   advertises.
7. **browser.** Fills the server's sign-in page and any consent page with
   the keyboard and pointer. GOA must then hold exactly one Matrix
   account.
8. **account.** Closes the browser tab. The account carries
   `org.gnome.OnlineAccounts.Matrix`, with `UserId` set to the signed-in
   user, `HomeserverUrl`, a `DeviceId` that is in the server's device
   list, and `AccountManagementUrl` set to the server's
   `account_management_uri`. It also carries Chat and OAuth2Based, and
   needs no attention. The frame shows the account under Your Accounts.
9. **token.** `OAuth2Based.GetAccessToken` returns a token. `whoami`
   with that token gives the same user and device. A second call returns
   the same token.
10. **refresh.** Sets the stored token's expiry to the past in the
    keyring item that goa-daemon reads (`goa-identity`
    `matrix:gen0:<account>`), as the passing of time would. Then:
    - `GetAccessToken` returns a new token, and that token works for the
      same device;
    - the stored refresh token has changed;
    - the old refresh token, replayed at the token endpoint, is refused;
    - `Account.EnsureCredentials` succeeds.
11. **remove.** Clicks the account, Remove…, and Remove in Settings. The
    account leaves GOA, the device leaves the server's device list, and
    both access tokens get 401 from `whoami`.

The guest side, `scripts/lib/goa_matrix_guest.py`, uses GoaClient and
libsecret on the user's session bus, as an app does. Tokens leave the
guest only so that the host can test them against the server. The
manifest records only the first 16 hex digits of each token's SHA-256.
Each step writes `manifest-<label>.json` with its checks and observed
values, the goa, Settings and browser journal lines it caused, and its
frame (`corral screenshot`) with the frame's hash.

## Running it

You need the VM, the homeservers and two runs.

**The VM** is a KubeVirt VM from `corral bootc create`, with the USB
tablet that `corral pointer` needs. Create it with the image pinned by
digest:

```sh
echo tuna | corral bootc create tuna-q-accounts-<run> --node karnataka \
  --image ghcr.io/tuna-os/ohio@sha256:<digest> --cpu 4 --mem 6G --disk 40Gi \
  --user tuna-test --password-stdin
corral start tuna-q-accounts-<run>
corral wait tuna-q-accounts-<run> --boot-complete --unit gdm.service --paint
```

**The homeservers** are throwaway ones on loopback ports, each with a
test user that has a random password kept in a 0600 file:

- Spindle (`ghcr.io/tuna-os/spindle`, v0.1.9 or later for loopback
  redirects with any port) runs with `[auth] builtin_oidc = true` and
  `[federation] enabled = false`.
- Synapse runs with `matrix_authentication_service` pointing at MAS,
  and MAS (`ghcr.io/element-hq/matrix-authentication-service`) runs with
  Postgres. MAS needs a `policy.data.client_registration` that allows
  `http` loopback URIs. The observer session logs in through MAS's
  compatibility API (`--login-api`).

The evidence README gives the exact configurations. Never point the
journey at a real server or a real account. It signs devices in and out.

**The runs** pass the screen positions and the browser input in order.
Each input item is one of:

- keys joined by `+`;
- `type:TEXT`, with `{user}` and `{password}` filled in;
- `click:X,Y`;
- `sleep:S`.

The positions are guest pixels on the 1280x800 console. Escape first
leaves the overview, which Tuna shows after login. The sign-in form is
filled by clicking an empty part of the page and tabbing to the first
field. Accept Firefox's first-run terms dialog (`click:640,358`) before
this on a fresh VM:

```sh
scripts/tuna-corral-accounts-journey --vm tuna-q-accounts-<run> --kube-context karnataka-k3s \
  --image ghcr.io/tuna-os/ohio@sha256:<digest> --label spindle \
  --homeserver http://127.0.0.1:18108 --tunnel-port 18108 --matrix-id http://127.0.0.1:18108 \
  --username alice --password-file <file> \
  --provider-input esc --provider-input sleep:2 --provider-input click:760,662 \
  --browser-input click:1100,700 --browser-input tab --browser-input 'type:{user}' \
  --browser-input tab --browser-input 'type:{password}' --browser-input ret \
  --after-browser-input sleep:3 --after-browser-input esc --after-browser-input ctrl+w \
  --remove-input click:760,278 --remove-input sleep:2 --remove-input click:640,612 \
  --remove-input sleep:2 --remove-input click:723,478 \
  --out docs/accounts/<date>-matrix-journey
```

The Synapse+MAS run tunnels Synapse and MAS (`--tunnel-port 18109
--tunnel-port 18180`) and passes `--login-api http://127.0.0.1:18180`.
Its browser input clicks MAS's username field, fills the form, closes
Firefox's save-password prompt and accepts MAS's consent page. The
evidence README has the full command.

Use `--keep-account` to leave out the `remove` step, so the VM stays signed
in for the [identity journey](https://github.com/tuna-os/tuna-desktop/blob/main/docs/identity-vm-journey.md). The receipt then
says `account_kept`.

Use `--manual-browser` to do the browser part by hand in `corral viewer`
while the script waits, for a server whose pages the input list does not
cover.

## Limits

- The positions match Ohio's GNOME Settings 51.1 and Firefox at
  1280x800, with no other account. Matrix's row is the last one, titled
  "Other" (see below). With an account present, the rows move down.
- Settings titles any provider that it has no strings for "Other", with
  no description. The Matrix row under Connect an Account therefore
  reads "Other", while the provider dialog and the account row say
  "Matrix". The fix is a GNOME Settings patch, recorded in the evidence
  README.
- The provider and browser steps have no D-Bus side to check. Their
  frames are the evidence, along with what follows: the browser opens on
  the server's endpoint, and an account appears.
- The refresh is forced by moving the stored expiry, not by waiting. MAS
  access tokens last five minutes and Spindle's last an hour. Moving the
  expiry exercises the same `GetAccessToken` path that an expired token
  takes.
- This is a KubeVirt run. The tunnel and the guest shell use `virtctl
  ssh`, because Corral's own `corral ssh` looks up the whole fleet on
  every call, which takes about 25 s on this cluster. Input and frames
  go through Corral, retried when Corral fails before it acts (cluster
  lookup, console proxy not ready, or a hang).
