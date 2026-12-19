---
sidebar_position: 7
title: "enterprise login"
---

Directory logins go through SSSD and realmd, as on Fedora. A bootc image can't
install packages when someone joins a domain, so the image ships what the join
needs.

## What the image ships

- Kerberos client tools (`kinit`, `klist`, `kdestroy`) from `krb5`.
- OpenLDAP client libraries and tools (`bluefin/openldap.bst`).
- `adcli` for Active Directory joins (`bluefin/adcli.bst`).
- `realmd` for `realm join` and Settings > Users > Enterprise Login
  (`bluefin/realmd.bst`).
- GNOME Online Accounts with its Kerberos provider and
  `goa-identity-service` (`tuna/gnome-online-accounts.bst`, `-Dkerberos=true`).
- SSSD with `sssd-kcm` (`bluefin/sssd.bst`, 2.9.x) and its Samba support
  libraries (`talloc`, `tevent`, `tdb`, `ldb`) and `ding-libs`. SSSD is built
  without Samba, SELinux, sudo and autofs support. Dynamic DNS updates need
  `nsupdate`, which the image does not ship.
- `pam_mkhomedir.so` from Linux-PAM creates home directories for directory
  users. Ohio does not ship oddjob.

`scripts/system-proof.sh` checks that these binaries and libraries are present.

## Joining a domain

- Active Directory: `realm join --membership-software=adcli <domain>`.
- FreeIPA: point SSSD's `ipa` or `ldap` provider at the server. `realm join
  --membership-software=adcli` also works through FreeIPA's AD trust, without
  HBAC rules or certificate tracking. `freeipa-client` is not shipped, because
  of its Python stack.

## How the wiring works

- `bluefin/fprintd-system-auth.bst` (`system-auth`) and
  `bluefin/password-auth.bst` (`password-auth`, used by GDM) carry the
  `pam_sss` lines of Fedora authselect's `sssd` profile with `with-mkhomedir`.
  The image has no `authselect`, so the files are edited statically.
- `bluefin/nsswitch-sss.bst` adds `sss` after `files` on the `passwd`, `group`
  and `shadow` lines of `/etc/nsswitch.conf`; the other lines stay as upstream.

Ordering contract:

- In `account`, `pam_localuser.so` and `pam_usertype.so issystem` come before
  `pam_sss.so`. Local and systemd-homed users then pass even when no domain is
  joined and sssd is not running.
- `pam_sss` is `sufficient` in `auth`, after `pam_unix`; `pam_fprintd` stays
  above `pam_unix`.
- Ohio has no `pam_tuna` element. When it lands it must go before `pam_sss`.

Drop the overrides once the image gains `authselect`.

## Testing

`scripts/system-proof.sh` checks the PAM and NSS wiring and that
`getent passwd root` still resolves. The end-to-end join test against the
tuna-auth test servers needs a VM and is done by hand.
