---
sidebar_position: 49
title: "Passkeys"
---

Lets a website's passkey request in Firefox or Zen use the desktop's own
prompt: a security key over USB or NFC, with its PIN, or a phone by QR code.
The work is done by [credentialsd](https://github.com/linux-credentials/credentialsd)
(LGPL-3.0). Tuna adds the piece between the browser and credentialsd.

It is opt-in. Only Ohio packages it so far, and a browser uses it once the
person has added the add-on.

## Turn it on

1. In Firefox or Zen, open the
   [credentialsd add-on](https://github.com/linux-credentials/credentialsd/releases/download/v0.4.0/credentialsd-helper%40iinuwa.xyz-0.2.0.xpi).
2. Choose **Continue to Installation**, then **Add**.
3. Reload the page you want to sign in to.

Nothing here needs a terminal, in a Flatpak browser too: Ohio's image sets the
permission and the preference those need (see [Packaging](#packaging)).

To turn it off, remove "credentialsd-helper" from the browser's add-ons.
Mozilla signed the add-on. The browser then uses its own support again, which
in Firefox is a security key over USB.

Chromium browsers need nothing here: they have their own prompt.

## Where passkeys work

| Place | State | Checked by |
|---|---|---|
| Firefox and Zen, also as Flatpaks, with the add-on | Security key, NFC or phone, through the desktop's prompt | `G-PASSKEYS-FIREFOX`, `-ZEN`, `-FIREFOX-FLATPAK`, `-ZEN-FLATPAK`, `-PIN` |
| Firefox without the add-on | Security key, with Firefox's own prompt | `G-PASSKEYS-FIREFOX-ALONE` |
| Chrome | Security key or phone, with Chrome's own prompt | `G-PASSKEYS-CHROME` |
| Online Accounts: Google, Microsoft 365, Nextcloud, Matrix | The sign-in page opens in the default browser, so what works there works here | `G-PASSKEYS-ONLINE-ACCOUNT`, with Nextcloud |
| Online Accounts: iCloud, IMAP, WebDAV, Kerberos | No passkeys: they sign in with a password | |
| SSH | A key kept on a security key: `ssh-keygen -t ecdsa-sk` | `G-PASSKEYS-SSH` |
| GNOME Web and other WebKitGTK apps | Not yet. WebKitGTK 2.54 is built without passkeys, and in its development version each request answers "Not implemented" | `G-PASSKEYS-WEBKIT` fails once that changes |
| Apps with a browser engine of their own (Electron) | Not tested. Each app has to support security keys | |

The checks use a software security key. Nobody has tried a real one, or a
phone, which needs Bluetooth and a person.

## Password managers

A password manager's add-on goes first, and the desktop's prompt is what it
falls back to. Both managers below put their script in the page after
credentialsd's, so theirs gets the request.

| Password manager | Result |
|---|---|
| KeePassXC 2.7.10, add-on 1.9.9.6 | Saves a passkey and signs in with it; the desktop prompt never shows. Cancel in KeePassXC, or KeePassXC not running, opens the desktop prompt. Turn on passkeys in the add-on's settings first. |
| Bitwarden add-on 2026.9.3 | Signed out, its page script hands the request to the desktop prompt. Signed in to a vault: not tested. |
| 1Password | Not tested. |

Apps other than browsers cannot offer a manager's passkeys. That needs
credentialsd's provider interface
([credentialsd#26](https://github.com/linux-credentials/credentialsd/issues/26)),
which is still being designed.

## How it works

```
page -> add-on -> native messaging -> tuna-passkey-host -> credentialsd -> credentialsd-ui
```

- A Flatpak browser starts the host through
  [xdg-native-messaging-proxy](https://github.com/flatpak/xdg-native-messaging-proxy),
  outside its sandbox.
- `tuna-passkey-host` (`crates/passkeys`) replaces credentialsd's Python host.
  That one writes every request and credential to
  `/tmp/credential_manager_shim.log`; this one logs no contents.
- The host calls credentialsd directly. credentialsd is made to be called by
  xdg-desktop-portal's Credential portal, which is not in a release yet.
  `patches/credentialsd` adds the host to the callers it accepts. It knows them
  by their executable, so no other program can ask, and a sandboxed app
  cannot reach it.
- The prompt names "Web Browser" because the host cannot know which browser
  asked.

When a browser uses a released Credential portal itself
([Firefox bug 1983767](https://bugzilla.mozilla.org/show_bug.cgi?id=1983767)),
drop the add-on, the host and the patch.

## Limits

- No passkeys kept on this computer (TPM) yet; credentialsd plans them.
- The add-on does not run in frames. A sign-in form framed from another site
  uses the browser's own security key support.
- A page that stops waiting does not close the prompt.
- credentialsd calls itself experimental and has had no outside security
  review. That review comes before this is on by default (#1695).

## Packaging

Install `tuna-passkey-host` in `/usr/libexec`, from `share/passkeys` the
`.json` file in `/usr/lib/mozilla/native-messaging-hosts` and the `.desktop`
file in `/usr/share/applications`, and credentialsd with the patch applied.
The patch is for commit `e6a1c980ac84880be46de3b3f6600a868c34fe11`.

A Flatpak browser also needs the preference
`widget.use-xdg-desktop-portal.native-messaging-proxy` set to `2` and
permission to talk to `org.freedesktop.NativeMessagingProxy`. Set both in the
image or package, never with steps for the person: nobody should need a
terminal to turn this on.

## Tests

`cargo test -p tuna-passkeys` starts the built host as a browser does, on a
private bus with a stand-in for credentialsd.

`.github/workflows/passkeys.yml` runs `scripts/tuna-passkeys-proof` weekly and
on pull requests that change passkey files: the places above in a nested Tuna
session, where the pointer clicks in each program and the site checks each
answer with Yubico's python-fido2. `scripts/tuna-security-key` is the key. It
is a HID device of the kernel (`/dev/uhid`), so the programs run unchanged:

```
sudo modprobe uhid
sudo scripts/tuna-security-key --owner "$USER" --pin 1234
```

It works for anything that takes a USB security key, a PAM module too. It
agrees to everything by itself: use it on test machines only.

The password managers above were tried by hand on 2027-01-01, in Zen 1.28b in
a container, with a software key inside credentialsd. The same run showed that
credentialsd refuses another program that asks.
