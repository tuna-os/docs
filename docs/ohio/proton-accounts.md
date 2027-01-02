---
sidebar_position: 14
title: "Proton in Online Accounts"
---

Status: **Proposed. A maintainer decides.** Nothing here is built, and Ohio
ships no Proton code. Tracked in
[#397](https://github.com/tuna-os/ohio/issues/397).

The question is whether Settings should offer a "Proton" account that uses
[proton-unofficial-sdk](https://github.com/tuna-os/proton-unofficial-sdk) (the
SDK), and if so, which program holds the session.

## Recommendation

1. **Ship nothing in the image yet.** The SDK has passed no live test
   ([live testing](https://github.com/tuna-os/proton-unofficial-sdk/blob/main/docs/live-testing.md)).
   A person has to run it, because Proton's CAPTCHA stops an unattended
   sign-in. Run it on a free account too: whether the API works on free plans
   is unknown.
2. **Keep what works today.** Lifafa's own Proton account stays, and so does
   Bridge.
3. **If the live test passes and a maintainer accepts the
   [terms risk](#terms), let goa-daemon own the session**, following the
   [design for Tuta](#session-owner), with an Online Accounts entry labelled
   "Proton (unofficial)", off by default until a
   [security review](#security-review) passes.
4. **Start with mail in Lifafa.** Add contacts, then calendars, only as the SDK
   gains what they need.

## Options

| | Bridge | GOA OAuth mail provider | Unofficial SDK |
|---|---|---|---|
| Supported by Proton | Yes | No | No |
| Plans | Paid only ([Proton](https://proton.me/support/imap-smtp-and-pop3-setup)) | - | Free plans untested |
| Works with Proton | Yes | No | Not yet shown against a live account |
| Mail | IMAP and SMTP on this computer | IMAP and SMTP with OAuth | The SDK's own requests, so only apps written for it |
| Contacts and calendars in GNOME apps | No | CalDAV and CardDAV | Needs a new evolution-data-server backend |
| Who holds the secret | Bridge; apps get a password it generates | goa-daemon | goa-daemon, as recommended below |

- **Bridge** is the only supported way. It is a separate program the person
  installs and signs in to, and it gives mail only. An Online Accounts entry
  for it would save little over Lifafa's "Proton Mail (Bridge)" provider.
- **The OAuth mail provider** (`patches/gnome-online-accounts/0013`) is for
  servers that implement
  [draft-ietf-mailmaint-oauth-public](https://datatracker.ietf.org/doc/html/draft-ietf-mailmaint-oauth-public-08).
  Proton's mail is end-to-end encrypted and reached through its own API, or
  through Bridge, so this provider cannot serve it. What carries over is its
  method: a provider behind a meson option that is off by default, and the
  per-app grants of patch `0014`.
- **The SDK** is the only option that signs in once, inside Settings, without a
  second program from Proton. It costs a provider, a session client, a helper
  in the image and, for GNOME's apps, a backend, all ours to maintain.

## Session owner

Proton replaces the refresh token on every refresh, and the old one stops
working. The SDK returns the session with each reply, and the caller must save
it before reading the result
([sessions](https://github.com/tuna-os/proton-unofficial-sdk#sessions-and-token-rotation)).
So one process must own each session and run its requests one at a time.

Ohio has taken this up once. `patches/gnome-online-accounts/0018` adds
`GoaTutaHelper`, goa-daemon's side of an account on the unofficial Tuta SDK. It
runs the SDK's helper as a child process, keeps the account's session, adds it
to each request itself, refuses requests that carry credentials and runs one
request at a time. `0023` adds the provider and `0026` the D-Bus interface for
apps, `org.gnome.OnlineAccounts.TunaTuta` (mail only). Both are off in the
image, which has no helper.

| Owner | For | Against |
|---|---|---|
| **goa-daemon (recommended)** | The design of `0018`; already owns account secrets and removal; already checks which Flatpak app is calling (`0014`) | Proton's session handling lives in our GOA fork; mail passes through the process that serves every account |
| [tuna-identityd](https://github.com/tuna-os/tuna-desktop/tree/main/crates/identityd) | Already a per-user D-Bus service that uses a GOA account | It exists for the Matrix identity key; Proton's traffic in the same process would put that key next to untrusted input |
| A new per-user service | Separate from other accounts; written in Go on the SDK's package; could serve other distributions | A second design beside Tuta's, which must repeat the keyring, removal and caller checks |

Proton differs from Tuta in ways that change the client, not the owner. The
helper is Go and not Rust, but it is a separate process either way. Lifafa has
to reach the owner, which needs a new D-Bus interface that Tuta would need too.
A provider chooses which interfaces it exports, so goa-daemon need not give any
app a token or a password.

The issue asks for a small service that holds the session. Here goa-daemon is
that service. If a maintainer wants a separate one, Tuta's session should move
to it as well, so that Ohio keeps one design.

The Proton client is modelled on `GoaTutaHelper`, but has to do more:

- take the session from `result.session` or `error.session` in every reply,
  save it in the keyring before answering, and remove it from the reply. `0018`
  takes a new session only from a sign-in;
- let a request that was sent finish when its caller gives up. `0018` stops the
  helper then, which here could lose a rotated session;
- refuse `mailbox_password` and `hv_token` in an app's request too;
- start `proton-helper` once per request, as it has no serve mode. It keeps no
  state between requests.

The new D-Bus interface passes on only a fixed list of the SDK's operations,
and refuses any other. Unlike `0018`, which lists what to refuse, this also
keeps a new SDK operation closed until someone has looked at it.

| Operation | Who sends it | Feature |
|---|---|---|
| `sync`, `search`, `message`, `mark_read`, `move`, `star`, `label`, `delete`, `empty_folder`, `send`, `save_draft`, `create_folder`, `rename_folder`, `delete_folder` | An app, through goa-daemon, [paced](#polling) | Mail |
| `events` | goa-daemon only; apps [watch](#polling) | Mail |
| `contacts_sync` | goa-daemon only; apps get [its copy](#polling) | Contacts |
| `login`, `revoke` | The provider only | - |

A passed-on request is the SDK's without its `session` field, so those of
Lifafa's existing calls keep their shape and no app sees a token or the mailbox
passphrase (`key_pass`). Lifafa replaces its own `events` poll with a watch.

goa-daemon calls `revoke` when the account is removed, as patch `0003` allows,
and removal must still finish when Proton cannot be reached or refuses. The
person is then told to end the session in their Proton account.

Patch `0014` needs two changes, or the interface is either open or useless:

- it checks only the methods that hand out a token, password or ticket. It must
  check the new ones too, as access to them is access to the person's mail and
  contacts;
- it knows an account's features by its interfaces, and mail means `Mail`,
  which this account does not export. It must map each operation, watch and
  contacts copy to a feature, as in the table above, so that a mail grant
  allows mail and contacts need a contacts grant.

A caller that cannot be identified stays refused. Native processes of the same
user stay outside the boundary, as in Tuna Desktop's
[ADR 0010](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0010-same-uid-trusted-identity.md).

The person's own switches are a separate check. Elsewhere, turning mail off
removes the `Mail` interface, and `0014` then refuses. A Proton account has no
such interface to remove. The provider declares mail and contacts, so that
Settings shows both switches, and keeps each one with the account, as the
Google provider does. goa-daemon reads `MailDisabled` or `ContactsDisabled`
before every operation, watch, signal and poll, for every caller, host apps
included. A feature switched off is refused. goa-daemon then sends Proton
nothing for it, and drops the watches or the contacts copy that belong to it.
A feature that `goa.conf` disables counts as off.

The Online Accounts entry signs in with the password, authenticator code,
mailbox password and Proton's verification page, which the SDK documents for an
embedded WebKit view. It must **not** export the
`org.gnome.OnlineAccounts.Mail` interface: that describes IMAP and SMTP
servers, and a Proton account has none. A program that reads the interface
whatever the provider type would treat the account as IMAP and SMTP; Geary
does so when the interface names both hosts
([`is_valid_goa_account`](https://gitlab.gnome.org/GNOME/geary/-/blob/main/src/client/accounts/accounts-manager.vala)).
Evolution ignores a provider type that evolution-data-server does not know, so
Evolution, Contacts and Calendar get nothing from the new entry until
evolution-data-server [supports it](#contacts-calendars-and-addresses).

An account already in Lifafa keeps working unchanged. Moving it to Settings is
the person's choice: signing in again there is simplest. A one-time handover of
Lifafa's session is possible, but Lifafa must delete its copy, or the two will
sign each other out.

## Terms

The SDK is not affiliated with Proton. Proton's
[Terms of Service](https://proton.me/legal/terms) (§2.10, last modified
December 14, 2026) allow automated access only while the traffic stays
"indistinguishable from the standard client behavior of human users". Proton
may block or limit other traffic, at its own discretion, and lists unauthorized
activity as a reason to suspend an account. The risk falls on the person's
account, not on TunaOS.

Lifafa asks a person to pick this per app. In Settings, the system offers it
and syncs in the background, to every Ohio user. So:

- the entry says "unofficial" and, before sign-in, that Proton may block it;
- the client keeps identifying itself as a third-party client
  (`x-pm-appversion: Other`), and nothing works around the CAPTCHA;
- Bridge is named beside it as Proton's supported way.

Whether this is acceptable is the maintainer's call.

## Polling

Proton gives third-party clients no push channel. The SDK's limit is Bridge's
rate, one `events` poll every 20 seconds plus jitter
([watching an account](https://github.com/tuna-os/proton-unofficial-sdk#watching-an-account)).
So apps cannot send `events` or `contacts_sync`, and goa-daemon paces the rest.

- **Watching.** The interface has `Watch` and `Unwatch` methods and a change
  signal that carries the `events` result without the session. A watch ends
  when its caller leaves the bus. The signal goes to each watcher by name,
  never as a broadcast, and only while its grant and the mail switch still
  allow it.
- **Polls.** goa-daemon polls once per account, however many apps watch, and
  only while one does. It polls no more often than once a minute, a third of
  Bridge's rate, except to follow `more` to the end of the event log. It gets
  its first `event_id` from one `sync`.
- **Apps' requests.** goa-daemon runs one at a time and caps their rate at what
  Proton's own apps would send; the cap has to be measured. A `sync` with
  `since` replays the event log, so it is answered at most once a minute for
  each folder. A request over a limit is refused with the time to wait.
- **Contacts.** `contacts_sync` makes one request per contact and has no
  incremental mode. goa-daemon reads the address book itself, paced, at most
  once a day while it runs, until the SDK can sync contacts from the event log.
  It keeps the copy in memory and answers apps from it.
- **Credential checks.** Any app can call `EnsureCredentials`, which `0014`
  does not filter. Here the check is an `events` poll. Within a minute of the
  last one, goa-daemon answers from its result and sends nothing. With mail off
  there is no poll, and it answers from the account's last state.

### When to stop

A failure can mean that Proton has refused this client. goa-daemon reads the
code of every reply, including the per-message `outcomes` of a batch, where the
SDK also reports outages and a revoked session.

| Code | What goa-daemon does |
|---|---|
| `transport_failed`, `timeout` | Waits longer after each one, up to a limit, and answers with the same code meanwhile. A success resets the wait. The SDK reports throttling as `transport_failed` |
| `session_revoked`, `session_invalid` | Stops, and asks the person to sign in again |
| `human_verification_required` | Stops, and asks the person to sign in again, where Proton's check can be shown. Only a sign-in reply carries the challenge |
| `client_outdated` | Stops, and says that the system needs an update |
| `request_failed`, to three of goa-daemon's own requests in a row | Stops, says that Proton refused the request, and offers to sign in again |

Only goa-daemon's own polls, contact reads and credential checks count towards
the last row. One of them that succeeds resets the count;
`transport_failed` and `timeout` leave it as it is. An app's `request_failed`
or `send_failed` does not count, as its cause may be that one request. It only
makes goa-daemon run its credential check, no more than once a minute, and the
check counts.

Every other code goes back to the caller and stops nothing. It is about one
request or message (`invalid_request`, `folder_not_found`, `decryption_failed`
and the like), about a sign-in, which is never tried again by itself, or about
removal. goa-daemon never resends an app's request by itself, so a
`send_uncertain` mail is not sent twice.

While stopped, goa-daemon answers apps with the code and sends Proton nothing,
except the sign-in or removal that the person asks for. The stop outlasts a
restart of goa-daemon. It ends in one of two ways:

- the person signs in again, and it succeeds;
- for `client_outdated` and `request_failed`, the helper changes. goa-daemon
  saves the SHA-256 of `proton-helper` with the stop, and drops the stop when
  the installed file differs, as after a system update that fixes the SDK.

Patch `0018` does none of this. For Tuta's `client_outdated` it only returns an
"Update the system" error, and the next call reaches Tuta again. The stops are
new work.

## Contacts, calendars and addresses

- The SDK reads contacts (`contacts_sync`, not in a release as of 0.1.6) and
  has no calendar operations
  ([tuna-os/proton-unofficial-sdk#119](https://github.com/tuna-os/proton-unofficial-sdk/issues/119)).
  GNOME's apps need a read-only evolution-data-server backend that asks
  goa-daemon; CardDAV and CalDAV do not apply. evolution-data-server also has to
  map the new provider type to that backend, or it creates nothing for the
  account, as `patches/evolution-data-server/0001` does for the OAuth mail
  provider. Once the type is mapped, it makes mail sources from any `Mail`
  interface, another reason not to export one.
- "Add an account by address"
  ([#360](https://github.com/tuna-os/ohio/issues/360)) can send `proton.me`,
  `protonmail.com` and `pm.me` to this entry by name. A person's own domain is
  at Proton when its MX records are `mail.protonmail.ch` or
  `mailsec.protonmail.ch`, as those three domains' are. Match the whole host
  name. MX records only choose which entry to offer, and unsigned DNS can be
  forged, so the person confirms before typing a password.

## Security review

The review must cover, at least:

- password, authenticator code and mailbox password handling in the dialog and
  over D-Bus, with nothing logged;
- the verification web view: origin checks and no stored cookies;
- goa-daemon's caller and switch checks on the new interface, and that no
  reply or signal carries the session;
- the contacts copy that goa-daemon keeps in memory;
- session storage, rotation when a save fails, and server-side logout;
- the new Go dependency tree in the image, pinned and vendored, and how
  security fixes reach a release. The SDK is GPL-3.0-or-later.

## Order of work

1. Live test, including a free plan
   ([tuna-os/proton-unofficial-sdk#3](https://github.com/tuna-os/proton-unofficial-sdk/issues/3)).
2. Maintainer's decision on the [terms](#terms) and on this design.
3. In [tuna-os/gnome-online-accounts](https://github.com/tuna-os/gnome-online-accounts):
   the session client, the D-Bus interface, the caller checks and the provider.
4. Export them into Ohio with the helper, off by default, then Lifafa's use of
   the account.
5. Security review, then turn it on.
6. Contacts, then calendars.
