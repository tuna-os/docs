---
sidebar_position: 6
title: "Test plan: tuna-auth beside SSSD (FreeIPA and Active Directory)"
---

Issue: tuna-os/tuna-auth#60 (split from #2). Status: **no live run done yet**;
see the results table. Part of both sides runs in CI, in containers: see
[Samba AD](#in-ci-samba-ad) and [FreeIPA](#in-ci-freeipa). Both have a VM client
too: see [Samba AD, VM client](#in-ci-samba-ad-with-a-vm-client) and
[FreeIPA, VM client](#in-ci-freeipa-with-a-vm-client).

## Scope and design

Owner's requirement: "Tuna-desktop should support open standards and protocols
for SSO and ideally freeipa and sssd (AD) too".

Design: the "Coexistence with SSSD" section of tuna-os/tuna-desktop
`docs/design/auth-primitives.md` (tuna-os/tuna-desktop#1694), and
[SECURITY.md](https://github.com/tuna-os/tuna-auth/blob/main/SECURITY.md) item 11: users served by SSSD are not the
broker's, and the broker answers `UserUnknown` so the stack falls through to
`pam_sss`.

Properties:

| ID | Property |
|----|----------|
| C1 | Directory logins work through the shared PAM stack. |
| C2 | `pam_tuna` answers "unknown user" at once and without network traffic. |
| C3 | A broker that is down or broken does not block directory logins. |
| C4 | No name or UID collisions. |
| C5 | One owner per domain. |
| C6 | Kerberos SSO through KCM and SPNEGO. |
| C7 | SSSD's GDM JSON prompts are kept as golden files for tuna-greeter. |
| C8 | Both user databases resolve. |

## Environment

Throwaway realms and accounts only. Never join a real domain.

- **Servers.** Neither needs a VM for what CI covers: `tests/container/sssd-ad.sh`
  and `tests/container/sssd-ipa.sh` run a throwaway server in a container, on a
  GitHub-hosted runner. A live run with a VM client still needs servers that it
  can reach. karnataka has room for FreeIPA (about 2 GB RAM); punjab's disk has
  not.
  - FreeIPA: realm `IPA.TUNATEST.LAN`, domain `ipa.tunatest.lan`, user `ipauser`,
    `ipadenied`, whom no HBAC rule lets in, `ipaotp`, who needs password plus
    OTP, `ipaidp` and `ipaidpwrong`, who sign in at an external identity
    provider (a mock in CI), `ipapk`, who has a passkey and no password, and
    `ipasc`, who has a smartcard too.
  - Samba AD DC: realm `AD.TUNATEST.LAN`, domain `ad.tunatest.lan`, user `aduser`,
    `adpk`, who has a passkey too, and `adsc`, who has a smartcard too.
  - Each DC gets a fixed IP on a private libvirt network; the client uses the
    DCs as its DNS.
- **Client:** a Fedora 45 VM or container until Ohio ships the packages
  (tuna-os/ohio#116); an Ohio VM after that. Install `sssd`, `sssd-ipa`,
  `sssd-ad`, `realmd`, `adcli`, `freeipa-client`, `pamtester`, `krb5-workstation`,
  `curl`, `tcpdump`, `systemd` (for `userdbctl`) and the tuna-auth build
  (`pam_tuna.so`, `tuna-idbroker`).
- PAM stack under test (the stack in `tests/container/pamtester-inner.sh`,
  `tuna-unix`, with `pam_sss` added after the broker):

  ```
  auth    [success=done user_unknown=ignore authinfo_unavail=ignore default=die] pam_tuna.so
  auth    sufficient pam_sss.so forward_pass
  auth    sufficient pam_unix.so nullok
  auth    required   pam_deny.so
  account [success=done user_unknown=ignore authinfo_unavail=ignore default=die] pam_tuna.so
  account required   pam_unix.so
  account sufficient pam_localuser.so
  account [success=ok user_unknown=ignore default=bad] pam_sss.so
  ```

  (Without `account` lines Linux-PAM uses `/etc/pam.d/other`, which denies, so
  `acct_mgmt` would always fail.) The first runs against a Samba AD DC changed
  two things here:
  - `forward_pass`: without it `pam_sss` keeps the password to itself and a
    local user is asked for it twice.
  - `account`: `pam_sss` used to have `default=ignore`, which let in a user whom
    the directory's access policy refuses. Now its refusal counts.
    `pam_unix` accepts directory users, so it can come first, and
    `pam_localuser` lets local users in when SSSD is down.

  Put it in `/etc/pam.d/tuna-sssd` for pamtester runs, and use the real
  `gdm-password` / `login` stacks for C1's second half.

Join the client:

```sh
# FreeIPA
ipa-client-install --unattended --domain ipa.tunatest.lan --realm IPA.TUNATEST.LAN \
  --principal admin --password "$IPA_ADMIN_PW" --mkhomedir
# Active Directory
realm join --user=Administrator ad.tunatest.lan   # password from stdin
```

A client is joined to one directory at a time unless a row says otherwise;
`realm leave` / `ipa-client-install --uninstall` between runs.

## In CI: Samba AD

`.github/workflows/sssd.yml` runs `tests/container/sssd-ad.sh` weekly, by hand,
and on pull requests that touch `pam_tuna`, `tuna-idbroker`, the protocol or policy
crate, the SSSD golden files, or `tests/container`. It provisions a Samba AD DC in one Fedora container, joins a
second one to it with `adcli`, and runs SSSD, the real `pam_tuna.so` and the
stack above there. It needs podman or docker and removes everything at exit.
Every step has a time limit; when one is hit, the run fails and prints the logs
of both containers (`tests/container/sssd-ad-limits-test.sh` tests that).

With the test broker `scripted_broker`, which can sign users in, it covers:

- C1: `aduser` through `pam_sss`, a broker user, a local user; wrong passwords;
  a user refused by SSSD's access policy. pamtester only.
- C2: `pam_tuna` alone refuses `aduser` as unknown, and the broker's log shows
  `UserUnknown`.
- C3: `aduser` logs in with the broker stopped, and fails closed when it hangs up.
- C4 and C8, the SSSD half: `aduser` resolves with the broker up and stopped,
  and no name or UID appears twice. The broker's own user database is not there.

With the real `tuna-idbroker` and a provider for `example.org`, before the client
joins the domain and SSSD starts:

- C2: `pam_tuna` alone refuses `aduser` as unknown, in under 2 seconds, the
  broker's log shows `UserUnknown`, and a packet capture of the call is empty. A
  control packet to the DC proves that the capture works.

Later, with SSSD running and `tuna-idbroker` again:

- C1: `aduser` logs in, a wrong password fails, and the broker's log shows
  `UserUnknown` for `aduser`.
- C1, real ssh logins: OpenSSH's `ssh` and `sshd` in the client container
  (`tests/container/sssd-ssh.sh`), with a fresh `tuna-idbroker`. `aduser` logs in
  with the methods `password` and `keyboard-interactive`, which run PAM in
  different processes of sshd, and `id -un` prints the full name. A wrong password
  gets `Permission denied` with both. The local user `bob` logs in, and the
  broker's log shows `UserUnknown` for `aduser`. The container's
  `/etc/pam.d/sshd` takes its `auth` and `account` lines from the stack above, not
  from Fedora's `password-auth`, and its `session` part is only `pam_unix` and
  `pam_sss`: no SELinux, systemd, keyring or loginuid. No home directory is made.
- C1, real console logins: util-linux's `login` on a pseudo-terminal in the client
  container (`tests/container/sssd-console.sh`, driven by `console-login.py`), with
  a fresh `tuna-idbroker`. `aduser` gets a shell, where `id -un` prints the full name
  and `tty` that terminal, and leaves it. A wrong password gets `Login incorrect` and
  no shell. The local user `bob` gets a shell too, and the broker's log shows
  `UserUnknown` for `aduser`. The container's `/etc/pam.d/login` is made like its
  `sshd` file. No `agetty`: root starts `login` with the user name as its argument.
- C3: `aduser` logs in after the broker is stopped.
- C5: `--check-config --sssd-dir /etc/sssd` accepts `example.org`, and refuses
  and names `ad.tunatest.lan` when the provider owns that instead.

Then, with `scripted_broker` again, SSSD's cache switched to `KCM:`, and a web
page on the DC that takes Negotiate only:

- C6: the page answers `401` to `aduser` before the login. After it, `klist`
  shows the TGT in the `KCM:` cache, the page answers `200` without a password,
  and `klist` lists its `HTTP/web.ad.tunatest.lan` ticket. A login of the broker
  user `alice` leaves that cache as it was. After `kdestroy` the page answers
  `401` again. `sssd_kcm` runs without its systemd units; `curl` only, no browser.

Last, with `pam_json_services = gdm-switchable-auth` in SSSD's `[pam]` section
and a small PAM client (`tests/container/gdm-json-client.c`) in GDM's place:

- C7, AD password login: **not proven, blocked by an SSSD bug** (see
  [C7](#c7-sssd-gdm-json-prompts-as-golden-files)). The run expects the bug and
  reports it as `KNOWN`, not `ok`: SSSD fails to build the JSON, and `aduser`
  gets a plain password prompt, which works. It fails as soon as SSSD sends
  JSON. After that, `C7_BLOCKED_BY` in `tests/container/sssd-ad-client.sh` is to
  be emptied, and the checks proper count: `aduser` signs in through the JSON
  conversation, a wrong password fails after the same request, and the request
  equals `sssd_ad_password.json` byte for byte. No GDM or greeter.
- C7, `adpk`, who has a password and a passkey in `altSecurityIdentities`, with
  `local_auth_policy = enable:passkey` and `pam_passkey_auth = True`: SSSD's JSON
  request must offer the passkey and equal `sssd_ad_passkey.json` byte for byte.
  The log shows it, under `C7: recorded for adpk`. **Only the request is checked:**
  no passkey sign-in, no security key, no touch. The passkey is made up for the
  run, and nobody has its private key. The run also answers with a PIN and
  expects a refusal without a time-out, because no key is there.
- C7, `adsc`, who has a password and a certificate from a CA made for the run, with
  `pam_cert_auth = True`: SSSD's JSON request must offer the smartcard and equal
  `sssd_ad_smartcard.json` byte for byte. The right PIN signs the user in, through
  PKINIT at Samba's KDC, and a wrong PIN is refused. The log shows both requests,
  under `C7: recorded for adsc`. Fedora's Samba uses MIT Kerberos, so the DC has
  `krb5-pkinit` and `pkinit_*` settings in `/var/lib/samba/private/kdc.conf`. The
  card is a SoftHSM token in the client container: no real card, reader or
  `pcscd`, no removal of the card, one certificate only, no revocation check (the
  certificate names no OCSP responder), no GDM or greeter. `authenticate` only.

`tests/container/systemd.sh` (the `systemd` job of `ci.yml`) covers the rest of
C5 with the real units and a made-up `sssd.conf`, without SSSD: see
[C5](#c5-one-owner-per-domain). The VM job below has them beside SSSD.

Not covered: see [Not covered in CI](#not-covered-in-ci).

## In CI: Samba AD with a VM client

The job `SSSD with Samba AD (VM)` of `sssd.yml` runs `tests/container/sssd-ad.sh`
with `SSSDTEST_CLIENT=vm`. The domain controller is the same container, but the
client is a VM: Fedora 45's own cloud image, pinned by its SHA-256, booted with
QEMU/KVM in a container beside the DC (`tests/container/sssd-vm.sh`). To run it
elsewhere, `/dev/kvm` must be readable and writable for the user; without it the
script stops at once, and never uses emulation. The disk is a throwaway overlay.

The VM is behind QEMU's user-mode NAT. The message that sets the computer's password
in the join names its sender's address, and Samba refuses it when it arrives from
another one (`gensec_unwrap failed - NT_STATUS_ACCESS_DENIED`). So the guest takes the
address of its container for its traffic to the DC.

In the guest, `tests/container/sssd-vm-guest.sh` joins the domain with `adcli`,
selects authselect's `sssd` profile, upgrades `c-ares` (with the image's 1.34.8, SSSD
rejects the DC's DNS answers), starts `sssd.service`, and installs the real
`tuna-idbroker` with its shipped units and its SELinux module
([dist/selinux](https://github.com/tuna-os/tuna-auth/blob/main/dist/selinux/README.md)). SELinux stays enforcing. It covers:

- C5: with a provider for `ad.tunatest.lan`, `systemctl start
  tuna-idbroker.service` is refused, the journal names the domain as also owned by
  SSSD, and the unit settles in `failed`. The local user `bob` still logs in
  (pamtester). With a provider for `example.org`, and after `reset-failed`, the
  broker starts, and `aduser` still resolves.
- C1, ssh: the packaged `sshd.service` and Fedora's `/etc/pam.d/sshd`, in which only
  the `auth` and `account` lines for `password-auth` point to the stack above.
  `pam_selinux`, `pam_loginuid`, `pam_nologin` and the session lines are Fedora's.
  `aduser` logs in with a password and `id -un` prints the full name, a wrong
  password gets `Permission denied`, and `bob` logs in.
- C1, console: the packaged `serial-getty@.service`, with `agetty`, `login` and
  Fedora's `/etc/pam.d/login`, in which only the `auth` and `account` lines for
  `system-auth` point to the stack above. The VM has two more serial ports, each the
  other's far end: the getty runs on one, and `console-login.py` types the user name
  and the password at the other. `aduser` gets a shell, where `id -un` prints the full
  name and `tty` the getty's port, and after `exit` the login prompt is back. A wrong
  password gets `Login incorrect` and no shell. `bob` gets a shell too.
- C1, GDM: the packaged `gdm.service` and greeter, with a password only. The VM has a
  virtio GPU that nothing shows, and `gdm-keyboard.py` types into the greeter as a
  uinput keyboard. In Fedora's `gdm-password` the `account` line, and in the
  `gdm-password-auth-substack` that it names for `auth` the `auth` line, point from
  `password-auth` to the stack above (copies in `/etc/pam.d` of the files in
  `/usr/lib/pam.d`). dconf turns off the user list, so that the greeter asks for a user
  name, and switchable authentication, so that it uses `gdm-password` and not
  `gdm-switchable-auth`. A wrong password gets no session; the right one gets a logind
  session of `aduser` with `Service=gdm-password`. The run does not look at what the
  desktop session does after that, or whether it stays up.
- C1, broker: the journal shows `UserUnknown` for `aduser` when pamtester asks, when
  sshd does, when `login` does, and when GDM does.
- SELinux: `/run/tuna-auth` and `pam.sock` have the type `tuna_auth_runtime_t`, the
  broker runs in `tuna_idbroker_t`, and sshd and `login` may connect to that domain
  and not to `unconfined_service_t`.

**SELinux needs the module.** With Fedora 45's policy alone, the broker's socket has
the general label `var_run_t`, and neither `sshd_session_t` nor `local_login_t`
(`login`) may even `getattr` that. `pam_tuna` then answers "unavailable", and the
stack goes on to `pam_sss`: directory and local users log in, but a user of the broker
could not log in through ssh or at a console.
`dist/selinux/tuna-auth.cil` gives the directory and the socket their own type, and
lets the policy's login programs (`login_pgm`: sshd, `login`, GDM) look at them and
connect. It also runs `tuna-idbroker` in a domain of its own. If sshd, `login` or GDM
does not reach the broker, the run fails and prints the denials. Still open: no package
or image installs the module yet.

It does not cover tuna-greeter, GDM's `gdm-switchable-auth` or JSON prompts, a
desktop session in use, a FreeIPA client, an image that ships the packages (Ohio),
`realm join`, the creation of home directories at login (the run makes `aduser`'s
before the GDM login), or a reboot. ssh is tested with the method `password` only.

The guest's last line, `=== RESULT ... ===`, decides: without it, or after a kernel
panic or a time-out, the run fails and prints the guest's console and the DC's log.
Every run prints the guest's AVC denials.

## In CI: FreeIPA

A second job of `sssd.yml`, on the same events, runs
`tests/container/sssd-ipa.sh`: the FreeIPA project's own server image, installed
for `IPA.TUNATEST.LAN` without DNS and NTP, and a Fedora client with SSSD's `ipa`
provider, the real `pam_tuna.so` and the stack above. It needs podman, rootless
and without `--privileged`. Time limits and cleanup are as for Samba AD
(`tests/container/sssd-ipa-limits-test.sh`).

The client is enrolled by hand: a host entry and keytab made on the server, and
a written `krb5.conf` and `sssd.conf`. So `ipa-client-install` itself is not
tested. The server's ID range is 60001 to 65000, because a rootless engine does
not map FreeIPA's default UIDs and the installer refuses a start below 60000.

With `scripted_broker`:

- C1: `ipauser` through `pam_sss`; a broker user; a local user; wrong passwords;
  a user refused by FreeIPA's access rules (HBAC). The default `allow_all` rule is
  disabled, and the rule `tunatest_ipauser` allows `ipauser` every service on the
  client. No enabled rule matches `ipadenied`: the right password passes
  `authenticate`, and `acct_mgmt` answers `Permission denied`. pamtester only.
- C2: `pam_tuna` alone refuses `ipauser` as unknown, and the broker's log shows
  `UserUnknown`.
- C3: `ipauser` logs in with the broker stopped, a wrong password and the broker
  user still fail, `ipadenied` is still refused in the account step, and `ipauser`
  fails closed when the broker hangs up.
- C4 and C8, the SSSD half: `ipauser` resolves with the broker up and stopped,
  and no name or UID appears twice.

With the real `tuna-idbroker` and a provider for `example.org`, before the client
is enrolled and SSSD starts:

- C2: `pam_tuna` alone refuses `ipauser` as unknown, in under 2 seconds, the
  broker's log shows `UserUnknown`, and a packet capture of the call is empty. A
  control packet to the server proves that the capture works.

Later, with SSSD running and `tuna-idbroker` again:

- C5: `--check-config --sssd-dir /etc/sssd` refuses and names `ipa.tunatest.lan`,
  and accepts `example.org`.
- C1: `ipauser` logs in, a wrong password fails, and the broker's log shows
  `UserUnknown` for `ipauser`.
- C1, real ssh logins: as for Samba AD, with `ipauser`. In addition `ipadenied`,
  with the right password, is refused, and sshd's log shows that the account step
  (HBAC) did it.
- C1, real console logins: as for Samba AD, with `ipauser`. In addition `ipadenied`,
  with the right password, gets `Permission denied` from `login` and no shell. That
  is the account step (HBAC): a failed authentication gets `Login incorrect`.
- C3: `ipauser` logs in when the broker is stopped (no socket), when it was killed
  (a socket nobody listens on), and when an invalid configuration keeps it from
  starting. In the first two cases a wrong password still fails, and with the
  broker stopped `ipadenied` is still refused in the account step. A broker that
  accepts the connection and then hangs or hangs up fails closed by design (see
  [C3](#c3-broker-down-does-not-block-directory-logins-broken-fails-closed)).

Then, with `scripted_broker` again and SSSD's cache switched to `KCM:`:

- C6: as for Samba AD, but the page is FreeIPA's own Kerberos sign-in,
  `https://ipa.ipa.tunatest.lan/ipa/session/login_kerberos`, so no extra web
  service is set up. It answers `401` to `ipauser` before the login. After it,
  `klist` shows the TGT in the `KCM:` cache, the page answers `200` without a
  password, and `klist` lists the `HTTP/ipa.ipa.tunatest.lan` ticket. A login of
  `alice` leaves that cache as it was, and after `kdestroy` the page answers
  `401` again. `sssd_kcm` runs without its systemd units; `curl` only, no browser.

Last, with SSSD's `[pam]` section and `gdm-json-client` as for Samba AD:

- C7, password login of `ipauser`: **not proven**. The run expects the same SSSD
  bug as the Samba AD job and reports it as `KNOWN`, not `ok`: no JSON, and a
  plain password prompt that signs `ipauser` in and refuses a wrong password. It
  fails as soon as SSSD sends JSON. Then `C7_BLOCKED_BY` in
  `tests/container/sssd-ipa-client.sh` is to be emptied, and the checks proper
  count, with `sssd_ad_password.json` as the expected request. No GDM or greeter.
- C7, `ipaotp`, who has a TOTP token and the auth type `otp`: the right password
  without a code does not sign the user in, neither through `gdm-json-client` nor
  through pamtester, and neither attempt times out. The log shows what the user
  gets, under `C7: recorded for ipaotp`; the prompts are not checked. A login
  with a code is not tested.
- C7, `ipaidp`, who has the auth type `idp` and no password: SSSD's JSON request
  must offer the web login (`eidp`) and equal `sssd_ipa_eidp.json` byte for byte,
  and the reply signs the user in. `ipaidpwrong` gets the same request, but the
  provider says that someone else signed in: PAM must refuse, without a time-out,
  after FreeIPA got that identity. The log shows both requests, under
  `C7: recorded for ipaidp`. The provider is `tests/container/mock-idp.py`, in
  the server's container: HTTPS with a certificate that the server trusts,
  OAuth's device flow, and approval without a person or a browser. No real
  provider, GDM or greeter. `authenticate` only, so no HBAC rule is involved.
- C7, `ipapk`, who has the auth type `passkey`, a passkey in `ipaPassKey` and no
  password, with `pam_passkey_auth = True` and without `local_auth_policy`, so that
  the offer comes from FreeIPA's KDC: SSSD's JSON request must offer the passkey with
  `kerberos` true. Its `cryptoChallenge` is new for each request and must be the
  base64 of 32 bytes. With that one value replaced by the golden file's, the request
  must equal `sssd_ipa_passkey.json` byte for byte. The log shows the request
  unchanged, under `C7: recorded for ipapk`. **Only the request is checked:** no
  passkey sign-in, no security key, no touch, no GDM or greeter. The passkey is made
  up for the run, and nobody has its private key. The run also answers with a PIN and
  the request's challenge, and expects a refusal without a time-out, because no key
  is there. That does not prove that SSSD accepted the challenge: it refuses a wrong
  one as well.
- C7, `ipasc`, who has a password and a certificate from FreeIPA's own CA, with
  `pam_cert_auth = True`: SSSD's JSON request must offer the smartcard and equal
  `sssd_ipa_smartcard.json` byte for byte. The right PIN signs the user in,
  through PKINIT at FreeIPA's KDC, and a wrong PIN is refused. The log shows both
  requests, under `C7: recorded for ipasc`. SSSD checks the certificate against
  FreeIPA's CA and its OCSP responder. The card is a SoftHSM token in the client
  container: no real card, reader or `pcscd`, no removal of the card, one
  certificate only, no GDM or greeter. `authenticate` only.

## In CI: FreeIPA with a VM client

The job `SSSD with FreeIPA (VM)` of `sssd.yml` runs `tests/container/sssd-ipa.sh`
with `SSSDTEST_CLIENT=vm`. The server is the same container as above, and the client
is the same VM as for [Samba AD](#in-ci-samba-ad-with-a-vm-client), with the same
two scripts. It needs podman and KVM.

The guest is enrolled by hand, as the container client is: the host entry and keytab
are made on the server, and `krb5.conf` and `sssd.conf` are written. So
`ipa-client-install` is not tested. Unlike in the container, `selinux_provider` is
SSSD's default, `ipa`. The server's name is in the guest's `/etc/hosts`. UIDs are in
the range that the rootless server needs, 60001 to 65000.

It makes the checks that the Samba AD VM job makes, with `ipauser` for `aduser`:
C5's refused start under systemd on an enrolled client, C1's ssh, console and GDM
logins through Fedora's own units and PAM files, the broker's `UserUnknown`, and the SELinux
types. In addition `ipadenied`, with the right password, is refused over ssh, where
sshd's journal shows that the account step (HBAC) did it, at the console, where
`login` says `Permission denied`, and at GDM, where `pam_sss` logs the account step's
refusal and there is no session.

It does not cover tuna-greeter, GDM's `gdm-switchable-auth` or JSON prompts, C7,
`ipa-client-install`, a one-time code, an external IdP, a passkey or a smartcard on the
VM, the creation of home directories at login, or a reboot.

## Not covered in CI

- FreeIPA: C7, for a password because of the SSSD bug; a passkey sign-in, with a
  real or virtual security key, has no check, only SSSD's request for it; logins
  with a one-time code have no check. The external IdP is a mock: a
  real provider, and a person who approves the login in a browser, late or not at
  all, are not tested. The smartcard is a token in software: a real card and
  reader, several certificates, and a locked PIN are not tested.
- Samba AD: C7, for a password because of the SSSD bug; a passkey sign-in,
  with a real or virtual security key, has no check, only SSSD's request for it.
  The web login does not apply (see [C7](#c7-sssd-gdm-json-prompts-as-golden-files)).
  The smartcard has the same limits as for FreeIPA, and its certificate
  is not checked for revocation.
- Both: a tuna-greeter login, GDM with `gdm-switchable-auth` or JSON prompts, a
  desktop session after a GDM login, any login on an image that ships the packages, the
  real broker's sign-in backends, and its user database (its half of C4 and C8). The last
  two do not exist yet.
- FreeIPA: `ipa-client-install` itself, also on the VM.

## Teardown (remove everything)

```sh
# client
realm leave ad.tunatest.lan || true
ipa-client-install --uninstall --unattended || true
sudo rm -f /etc/pam.d/tuna-sssd /etc/sssd/sssd.conf; sudo rm -rf /var/lib/sss
kdestroy -A || true
# karnataka
virsh destroy ipa-dc; virsh undefine ipa-dc --remove-all-storage
virsh destroy ad-dc;  virsh undefine ad-dc  --remove-all-storage
virsh net-destroy tunatest; virsh net-undefine tunatest
virsh list --all; virsh vol-list default   # must show no tunatest guest or image
```

## C1: directory logins through the shared PAM stack

Precondition: client joined; broker running with at least one local provider user.

```sh
getent passwd ipauser@ipa.tunatest.lan
printf '%s\n' "$IPAUSER_PW" | pamtester tuna-sssd ipauser@ipa.tunatest.lan authenticate acct_mgmt
printf '%s\n' "$ADUSER_PW"  | pamtester tuna-sssd aduser@ad.tunatest.lan authenticate acct_mgmt
# a real login: ssh and a console/GDM login as the directory user
ssh -o PreferredAuthentications=password ipauser@ipa.tunatest.lan@localhost true
```

Pass: every command exits 0; wrong password exits non-zero; `journalctl -u sssd`
shows `pam_sss` handled the request; a broker user still logs in through the
broker.

## C2: unknown user is immediate and silent

Precondition: broker running; directory user known only to SSSD.

```sh
sudo tcpdump -i any -w /tmp/c2.pcap 'not port 22' &   # TCPDUMP=$!
time pamtester tuna-sssd ipauser@ipa.tunatest.lan authenticate </dev/null
sudo kill $TCPDUMP
sudo tcpdump -nr /tmp/c2.pcap 'host <broker-provider-IP> or port 443'
```

(Run the `pamtester` line against a stack with only `pam_tuna` to isolate it:
`tuna-test`.) Pass: `pam_tuna` returns `PAM_USER_UNKNOWN` in well under 100 ms,
and the capture holds no packet to a provider or IdP caused by the call (only
the unix socket to the broker; DNS or Kerberos traffic must come from `pam_sss`
in the full stack, not from the `pam_tuna`-only stack).

## C3: broker down does not block directory logins; broken fails closed

In-container proxy (in CI): `tests/container/pamtester-inner.sh`, checks
"broker down falls through to permit" and "broker hangs up: no fallthrough".

Live:

```sh
# down: service stopped, socket absent or refusing -> PAM_AUTHINFO_UNAVAIL
sudo systemctl stop tuna-idbroker
printf '%s\n' "$IPAUSER_PW" | pamtester tuna-sssd ipauser@ipa.tunatest.lan authenticate
# a socket that exists but nobody listens on is the same case
sudo systemctl start tuna-idbroker
# hung: SIGSTOP leaves the socket in the kernel backlog, so pam_tuna blocks in
# read (DEFAULT_TIMEOUT 900s). This must NOT be expected to fall through.
sudo kill -STOP "$(pidof tuna-idbroker)"
printf '%s\n' "$IPAUSER_PW" | timeout 30 pamtester tuna-sssd ipauser@ipa.tunatest.lan authenticate; echo "rc=$?"
sudo kill -CONT "$(pidof tuna-idbroker)"
```

Pass: with the broker stopped or not listening, the directory login succeeds
(`authinfo_unavail=ignore` reaches `pam_sss`). A broker that is hung or hangs up
mid-request maps to `PAM_SYSTEM_ERR`, which hits `default=die`: the login fails
closed, it is not a fallthrough (CI check "unix, broker hangs up: no
fallthrough"). For the hung case, record only that the attempt never succeeds
(`timeout` rc 124 or non-zero pamtester); it must not succeed without the
broker. A broker user must fail closed whenever the broker is broken.
Whether a hung broker should also let directory logins through is a design
question (it needs a shorter `pam_tuna` timeout) and is out of scope here.

## C4: no name or UID collisions

```sh
getent passwd | awk -F: '{print $1}' | sort | uniq -d     # names
getent passwd | awk -F: '{print $3}' | sort | uniq -d     # UIDs
userdbctl user --output=json | jq -r '.[] | "\(.uid) \(.userName)"' | sort | uniq -d
```

Pass: all three print nothing, with directory users resolved. The broker's UID
range (see userdb) and the SSSD `ldap_idmap_range_*` ranges do not overlap.
Try a broker user named like a directory short name; the second owner must be
refused, not shadowed.

## C5: one owner per domain

Unit tests: `cargo test -p tuna-auth-policy sssd`
(`tuna_auth_policy::check_sssd_overlap`) and
`cargo test -p tuna-idbroker --test sssd_overlap` (which files are read).

Only root and the `sssd` group may read `sssd.conf`, and it can hold a bind
password, so the broker's own user gets no access to it. Instead
`tuna-idbroker.service` has an `ExecStartPre=+` line: before each start, a short
root process reads `/etc/sssd/sssd.conf` and `/etc/sssd/conf.d/*.conf`, compares
their domains and realms with the providers', and fails on an overlap. The
broker then does not start. A change to `sssd.conf` counts from the next start.

`Restart=on-failure` repeats a refused start until systemd's start limit; the
service then stays in `failed`. `tests/container/systemd-inner.sh`, and on a joined
client `tests/container/sssd-vm-guest.sh`, check that a local user can log in
after that. A login during the retries can fail closed,
because the socket still accepts it; that is not tested. After fixing the
configuration, clear both units: `systemctl reset-failed tuna-idbroker.service
tuna-idbroker-pam.socket`, then start both.

Live:

```sh
# with the client joined to ipa.tunatest.lan
sudo tee /etc/tuna/auth.d/c5.toml <<'TOML'   # throwaway
[[provider]]
id = "c5"
kind = "oidc"
issuer = "https://mail.example.org/"
client_id = "tuna-login"
domains = ["ipa.tunatest.lan"]
allow = ["anyone"]
TOML
sudo systemctl restart tuna-idbroker; systemctl is-active tuna-idbroker; journalctl -u tuna-idbroker -n 20
# again with a domain that SSSD does not serve
sudo sed -i 's/^domains = .*/domains = ["example.org"]/' /etc/tuna/auth.d/c5.toml
sudo systemctl reset-failed tuna-idbroker.service tuna-idbroker-pam.socket
sudo systemctl start tuna-idbroker-pam.socket tuna-idbroker.service; systemctl is-active tuna-idbroker
sudo rm /etc/tuna/auth.d/c5.toml
```

Pass: the broker refuses to start, and the log names `ipa.tunatest.lan`.
With a non-overlapping domain it starts. Repeat for AD, for `krb5_realm` in
other case, and a trailing dot.

## C6: Kerberos SSO through KCM and SPNEGO

Precondition: `sssd-kcm` enabled; `krb5.conf` has `default_ccache_name = KCM:`;
a web service principal `HTTP/web.ipa.tunatest.lan` on the DC with a test page
that needs Negotiate.

```sh
printf '%s\n' "$IPAUSER_PW" | pamtester tuna-sssd ipauser@ipa.tunatest.lan authenticate   # pam_sss gets a TGT
klist                                  # shows KCM: ccache and krbtgt/IPA.TUNATEST.LAN
curl --negotiate -u : -sS -o /dev/null -w '%{http_code}\n' http://web.ipa.tunatest.lan/
```

Pass: `klist` lists the TGT in the `KCM:` cache, `curl` prints `200` without a
password prompt, and `klist` then shows the `HTTP/...` service ticket. Repeat for
`ad.tunatest.lan`. The broker's own login must not replace or clear the KCM cache.

## C7: SSSD GDM JSON prompts as golden files

SSSD's JSON protocol is off by default. Turn it on in `sssd.conf` and restart SSSD:

```ini
[pam]
pam_json_services = gdm-switchable-auth
# Both: they keep the password out of the log, see below.
debug_level = 2
debug_backtrace_enabled = false
```

`pam_sss` is then meant to send one `PAM_BINARY_PROMPT` with GDM's CustomJSON
struct (protocol `auth-mechanisms`, version 1). The application must list that
extension in `GDM_SUPPORTED_PAM_EXTENSIONS`: without it, `pam_sss` 2.13.2 fails
an assertion and aborts the application as soon as SSSD sends JSON (seen with
pamtester).

**Known SSSD bug: no JSON for a user who can only use a password.** SSSD fails
to build the message (`failed to generate JSON message` in `sssd_pam.log`), and
`pam_sss` falls back to an ordinary `Password:` prompt. Seen with 2.13.2
(Fedora 45); the source of 2.13.3 has the same code. The fix is proposed in
[SSSD/sssd#9824](https://github.com/SSSD/sssd/pull/9824), in no release as of
2026-12-22. So tuna-greeter must also handle the plain prompt on
`gdm-switchable-auth`.

**Keep the password out of SSSD's log.** SSSD logs the reply, with the password
in it, at debug level 6. A lower `debug_level` is not enough: SSSD's debug
backtrace, on by default, writes the messages of higher levels to
`sssd_pam.log` when an error follows. So set `debug_backtrace_enabled = false`
too, on every machine that uses this protocol.

`sssd.conf(5)` says that two-factor authentication is not supported with this
protocol, and not to turn it on where 2FA is required. So there is no golden
file for a FreeIPA user with password plus OTP. The FreeIPA job checks only that
the password alone does not sign such a user in, and prints what the user gets
(look for `C7: recorded for ipaotp` in its log).

The files are in `crates/tuna-auth-selection/tests/fixtures/sssd/`, as
`sssd_<scenario>.json` (what SSSD sends) and `reply_sssd_<scenario>.json` (what
the greeter must answer, with a made-up secret). The README there says how to
refresh them.

- Samba AD, password: `sssd_ad_password.json`. Written from SSSD's source, not
  captured. The check against a real SSSD is in CI but blocked by the bug above.
- FreeIPA, password: no file of its own, because SSSD's formatter is the same.
  The check compares with `sssd_ad_password.json`; it is in CI too, and expects
  the same bug, so this is not proven either.
- FreeIPA, external IdP: `sssd_ipa_eidp.json`. Written from SSSD's source and the
  fixed code and URI of the mock provider, not captured. The FreeIPA job compares
  it with what a real SSSD sends. The bug above does not affect this user: SSSD
  has a web login to offer, so building the message does not fail.
- FreeIPA, smartcard: `sssd_ipa_smartcard.json`. Written from SSSD's source and
  the names that the FreeIPA job gives the token, key and certificate. The job
  compares it with what a real SSSD sends. The bug above does not affect this
  user either, and the request offers the password as well. `parse_reply` does not
  know the reply's `smartcard` answer yet.
- Samba AD, smartcard: `sssd_ad_smartcard.json`. The FreeIPA file with the names
  and the subject that the Samba AD job uses. That job compares it with what a real
  SSSD sends.
- Samba AD, passkey: `sssd_ad_passkey.json`. Written from SSSD's source; Fedora 45's
  SSSD 2.13.2 sent the same bytes in a trial. The Samba AD job compares it with what
  a real SSSD sends. The request offers the password as well. `keyConnected` is
  always `true` and `pinAttempts` always 8 in that version, so the greeter cannot
  tell from them whether a key is there.
- FreeIPA, passkey: `sssd_ipa_passkey.json`. Written from SSSD's source, with the
  base64 of 32 zero bytes as the challenge. The FreeIPA job compares it with what a
  real SSSD sends, after it has checked the real challenge's form and replaced it.
  Greeters must return `kerberos` and `cryptoChallenge` unchanged: SSSD looks the
  pending request up by the challenge, and refuses the login without it. The request
  offers no password, because the user has none.
- Samba AD, web login: not applicable. For a Kerberos domain SSSD offers `eidp` only
  when the KDC sends the pre-authentication type 152 (`PA-REDHAT-IDP-OAUTH2`).
  SSSD's own KDC plugin does that for FreeIPA, for principals with an `idp` string
  in the KDC's database (`sss_radiuskdc_enabled()` in `radius_kdcpreauth.c`). Samba
  4.25.3 has no such mechanism, and its MIT database module gives the KDC no such
  strings (`source4/kdc/sdb_to_kdb.c`, `source4/kdc/mit-kdb/`).
- Still open among the passkey items: a passkey sign-in, with either directory.

For a smartcard login SSSD also needs `pam_cert_auth = True` in `[pam]`, the CA in
`/etc/sssd/pki/sssd_auth_ca_db.pem`, `krb5-pkinit`, and `pkinit_anchors` for the
realm in `krb5.conf`. It ignores the certificate, and offers no smartcard, when
the OCSP responder named in it does not answer. For FreeIPA that is
`ipa-ca.<domain>`, so that name must resolve. A SoftHSM token must be in a
removable slot (`slots.removable = true` in `softhsm2.conf`).

For a passkey with Samba AD, SSSD needs the package `sssd-passkey`,
`local_auth_policy = enable:passkey` in the domain's section, because by default it
offers only what the KDC supports, and the mapping in the user's
`altSecurityIdentities`: `passkey:<credential ID>,<public key>`, both in base64, the
key as DER `SubjectPublicKeyInfo`. SSSD builds the request from that mapping
alone. After the reply its `passkey_child` looks for a security key for about 14
seconds, then refuses.

For a passkey with FreeIPA, the user needs the auth type `passkey` and a mapping of
the same form (`ipa user-add-passkey`). The package `sssd-passkey` must be on the
client and on the server, whose KDC loads its plugin only at its start;
`freeipa-server` does not require the package. No `local_auth_policy` is needed.

With Samba AD, `ldap_user_certificate = userCertificate` must be in the domain's
section too. The `ad` provider searches for `userCertificate;binary` by default;
Samba (seen with 4.25.3) finds nobody for that, and SSSD offers no smartcard.
Samba's KDC needs `pkinit_eku_checking = scLogin` and `pkinit_allow_upn = true` for
a certificate with Microsoft's key usage and user principal name.

To capture another scenario, run `gdm-json-client` as in
`tests/container/sssd-ad-client.sh`, with the two log settings above. It writes
the request to a file, also when the login then fails. It can answer the password
mechanism and, with `eidp`, `smartcard` or `passkey` as its last argument, the web
login, the smartcard or the passkey mechanism, the last two with the PIN on stdin.
For a passkey it returns the request's own `kerberos` and `cryptoChallenge`.

Pass: files committed, and a `tuna-auth-selection` test parses each one
(`parse_sssd_request`) and builds the matching reply
(`build_sssd_password_reply` for a password) or parses it (`parse_reply` for the
web login and the passkey; as plain JSON for the smartcard), and a real SSSD sends
the same text.

## C8: both user databases resolve

```sh
getent passwd ipauser@ipa.tunatest.lan aduser@ad.tunatest.lan alice   # alice: broker user
getent group  'domain users@ad.tunatest.lan'
userdbctl user ipauser@ipa.tunatest.lan; userdbctl user alice
id ipauser@ipa.tunatest.lan; id alice
```

Pass: every lookup succeeds, from the right owner (`userdbctl` shows the
service `io.systemd.Multiplexer`/`sssd` vs the broker), and stopping the broker
leaves directory lookups working, and vice versa.

## Results

| ID | FreeIPA | Samba AD | Date | Notes |
|----|---------|----------|------|-------|
| C1 | not run | not run | | Samba AD: partly covered in CI by sssd.yml (scripted broker; directory user also with `tuna-idbroker`). FreeIPA: partly covered in CI by `SSSD with FreeIPA (containers)`: directory, broker and local users, wrong passwords, a user refused by HBAC; directory user also with `tuna-idbroker`. Both: real ssh logins through sshd in the client container, by password and keyboard-interactive, and real console logins through `login` on a pseudo-terminal there, both with `tuna-idbroker`. Samba AD: also ssh and console logins on a joined Fedora VM, with Fedora's own sshd and serial getty units and PAM files, SELinux enforcing and the module of `dist/selinux`; `tuna-idbroker` answers there too (`SSSD with Samba AD (VM)`). FreeIPA: the same on an enrolled Fedora VM, where a user refused by HBAC is refused too (`SSSD with FreeIPA (VM)`). Both VM jobs: also a password login at GDM's greeter through `gdm-password` (switchable authentication off): a wrong password gets no session, the right one a logind session; the desktop session itself is not checked. No tuna-greeter login, no live run |
| C2 | covered in CI: `SSSD with FreeIPA (containers)` | covered in CI: `SSSD with Samba AD (containers)` | | Both: measured with `tuna-idbroker`, which has no sign-in backend yet; measure again when one lands. No live run |
| C3 | covered in CI: `SSSD with FreeIPA (containers)` | not run | | Samba AD: partly covered in CI by sssd.yml (scripted broker; stopped broker also with `tuna-idbroker`). FreeIPA: `tuna-idbroker` stopped, killed, and unable to start. A broker that hangs or hangs up fails closed by design. No live run |
| C4 | not run | not run | | Both: SSSD's half covered in CI by sssd.yml (scripted broker) |
| C5 | not run | not run | | Unit tests. Both: the check against a live sssd.conf runs in CI (sssd.yml); the refused start under systemd in ci.yml, without SSSD. Samba AD: also on a joined Fedora VM with SSSD running (`SSSD with Samba AD (VM)`). FreeIPA: also on an enrolled Fedora VM (`SSSD with FreeIPA (VM)`). Open: `krb5_realm` in other case and a trailing dot on a joined client |
| C6 | covered in CI: `SSSD with FreeIPA (containers)` | covered in CI: `SSSD with Samba AD (containers)` | | sssd.yml, with the scripted broker, `curl`, and `sssd_kcm` started without its systemd units. No live run |
| C7 | not run | not run | | Both: password login not proven, blocked by SSSD/sssd#9824; sssd.yml expects that bug and fails once it is fixed. FreeIPA, password plus OTP: sssd.yml checks that the password alone does not sign in, and prints what the user gets. FreeIPA, external IdP: sssd.yml compares the request with the golden file, and checks that the right identity signs in and a wrong one does not, against a mock provider. FreeIPA, smartcard: sssd.yml compares the request with the golden file, and checks that the right PIN signs in and a wrong one does not, with a SoftHSM token. Samba AD, smartcard: the same checks, with PKINIT at Samba's KDC and no revocation check. Both, passkey: sssd.yml compares the request with the golden file (FreeIPA: except for the random challenge, whose form is checked); no sign-in, no security key. Samba AD, web login: not applicable, its KDC has no such mechanism. No GDM or greeter. A passkey sign-in (both) is open |
| C8 | not run | not run | | Both: SSSD's half covered in CI by sssd.yml (scripted broker) |
