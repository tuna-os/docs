---
sidebar_position: 40
title: "Logging in with a passkey"
---

A person can log in, and unlock the screen, with a security key they added on
this computer. It takes the key, the key's PIN and a touch. It is off until they
add a key, and the password always works beside it.

Organisation accounts have a passkey of SSSD's, which is another thing and works
as before ([greeter.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/greeter.md)). Passkeys for websites are also apart from
this: [passkeys.md](https://github.com/tuna-os/tuna-desktop/blob/main/docs/passkeys.md).

## Use it

Everything is in Tuna Settings, on the **Users** page, under **Passkeys**.

1. Plug the key in and choose **Add Security Key**. A key without a PIN gets one
   there.
2. At the login screen or the lock screen, choose **Login Options**, then
   **Passkey**. Type the key's PIN and touch the key.

| If | Then |
|---|---|
| A key is lost | Log in with the password, and remove the key from the list. |
| You want another PIN | **Change Security Key PIN**. |
| The PIN is forgotten or blocked | Log in with the password, then **Reset Security Key**. It erases every passkey on the key, for websites too. Then remove the key from the list and add it again. |

It needs `pam-u2f`, `pamu2fcfg` and the `fido2-token` tool, which the packages
bring along; without them Settings doesn't show it. Only Runa offers it on the lock screen; the deprecated GTK shell doesn't.
A phone can't be used.

## What it doesn't do

- **The login keyring stays locked** after logging in with a key, because its key
  is made from the password. The first program that needs a saved password asks
  for it. Unlocking the screen changes nothing about the keyring.
- `sudo` and the administrator question still take the password.
- It doesn't unlock an encrypted disk.

## How it works

```
Settings -> pamu2fcfg (as the user: key, PIN)
         -> pkexec tuna-login-passkeys add (as root: the public half) -> /etc/security/tuna-passkeys
login or lock screen -> GDM -> PAM service gdm-passkey -> pam_u2f -> the key
```

- **`share/pam.d/gdm-passkey`** is a service of its own, installed in
  `/usr/lib/pam.d`. A file of that name in `/etc/pam.d` replaces it. GDM runs it
  only when Passkey is chosen. No other PAM file is changed, so nothing here can
  break the password.
- **`/etc/security/tuna-passkeys`** holds public keys and the names people gave
  them. Everyone can read it and only root can write it: a program of the user's
  could otherwise add a key of its own and keep the account after the password
  is changed.
- **`tuna-login-passkeys`** (`crates/login-passkeys`) is the one program that
  writes it. polkit asks for the user's own password each time. It acts on the
  account that called `pkexec`, never on one that is named. The PIN and the key
  never reach it.
- **Deleted users.** shadow's `userdel` runs
  `/etc/shadow-maint/userdel-post.d/50-tuna-login-passkeys`, which takes their
  keys off the list. Otherwise the next user of that name would have them.
- **The lock screen.** The compositor tells the shell whether the user has a key
  (`local_passkey`, a [named feature](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0026-shell-control-named-features.md)) and takes
  the request to begin only from a shell it told. It runs only through GDM. There
  is no private helper for it, so a session GDM didn't start doesn't offer it.

## What to know about its safety

- A stolen key is no use without its PIN. A key blocks itself after eight wrong
  PINs, and takes no more than three in a row without being plugged in again.
- At the login screen, "Passkey" shows for a name that has a key. Someone who can
  type names there can learn which ones do.
- An administrator turns it off for everyone with an `/etc/pam.d/gdm-passkey`
  that has `auth required pam_deny.so`.
- Only users in `/etc/passwd` from uid 1000 are accepted, never root.

## Tests

- `crates/login-passkeys`, `crates/auth-prompt`, `crates/greeter` and
  `crates/compositor` have unit tests, `crates/compositor/tests/gdm_reauth.rs` one
  against a stand-in for GDM. Settings' own tests are in rune-adwaita,
  `apps/tuna-settings/src/passkeys.rs`.
- `runa/vm/drive` does it on an installed system in a virtual machine, with the
  real GDM, pam_u2f, polkit, login screen and lock screen (`V-RUNA-LOCK-PASSKEY`,
  `V-RUNA-LOGIN-PASSKEY`). The key is `scripts/tuna-security-key`, which is
  software that every program sees as a key on USB.

Not tried yet: a real key, and a real computer.
