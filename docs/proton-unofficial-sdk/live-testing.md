---
sidebar_position: 3
title: "Live testing against a real account"
---

No live Proton test has passed yet: sign-in from a build host hits Proton's
human-verification CAPTCHA, which a person has to solve. This runbook lets a
person do the whole check in one sitting. Nothing here automates or works
around the CAPTCHA, and no credentials or CI wiring live in the repo.

## 1. Get the account (a person's step)

Fetch the approved test account's email, password (and TOTP secret or
mailbox password, if it has them) from the vault yourself. Agents have no
access to it. Use a throwaway account: the test only touches objects it
creates, but `PROTON_LIVE_EMPTY_TRASH=1` deletes the whole Trash.

## 2. Sign in once and solve the CAPTCHA

```sh
go run ./cmd/proton-live-login -out session.json
```

It asks for the credentials (secrets are read with echo off), runs `login`,
and on `human_verification_required` prints a `https://verify.proton.me/`
link. Open it in a desktop browser, solve the CAPTCHA, return to the
terminal and press Enter. The tool retries with the original challenge token
and `hv_type: "captcha"`, as the README's *Human verification* section
describes for a non-embedded page. The session is written to `session.json`
with mode 0600. Never commit it (`session.json` holds live tokens and the
salted key passphrase).

Without the tool, the same can be done with `cmd/proton-helper` over stdin:
send a `login` request, solve the challenge, send it again with `hv_token`
and `hv_type`, and save `result.session` from the reply.

## 3. Run the live test

```sh
PROTON_LIVE_SESSION=$PWD/session.json go test -tags live -run Live ./protonsdk -v
```

| variable                  | effect                                                             |
|---------------------------|--------------------------------------------------------------------|
| `PROTON_LIVE_SESSION`     | path to the session JSON; unset skips the test                     |
| `PROTON_LIVE_PEER`        | a second address; enables the `send` subtest                       |
| `PROTON_LIVE_EMPTY_TRASH` | `1` enables `empty_folder` (deletes everything in Trash)           |
| `PROTON_LIVE_REVOKE`      | `1` enables `revoke`, which ends the saved session (runs last)     |

The test resumes the saved session, so it never signs in. Proton rotates the
refresh token during use; the test writes each rotated session back to the
file. Mutating subtests only touch a draft, label, folder and contact they create
(named `live-test-…`) and remove them afterwards; `send` deletes its Sent
copy. `login` cannot run this way: it is covered by step 2.

The `search` subtests log what the live server returned for each criterion
and assert nothing: go-proton-api's test server ignores them, so the open
question is how the live server matches them.

## 4. Record the results

Fill the table from the `-v` output. `Helper version` is the release or
commit under test.

| Operation                  | Verified | Date | Helper version | Notes |
|----------------------------|----------|------|----------------|-------|
| `login` (with CAPTCHA)     |          |      |                |       |
| `sync`                     |          |      |                |       |
| `events`                   |          |      |                |       |
| `message`                  |          |      |                |       |
| `search` Keyword           |          |      |                |       |
| `search` From              |          |      |                |       |
| `search` Recipients        |          |      |                |       |
| `search` Begin             |          |      |                |       |
| `search` End               |          |      |                |       |
| `search` Begin + End       |          |      |                |       |
| `search` Unread            |          |      |                |       |
| `search` Starred           |          |      |                |       |
| `save_draft`               |          |      |                |       |
| `mark_read`                |          |      |                |       |
| `star`                     |          |      |                |       |
| `label`                    |          |      |                |       |
| `move`                     |          |      |                |       |
| `delete`                   |          |      |                |       |
| `empty_folder`             |          |      |                |       |
| `send`                     |          |      |                |       |
| `create_folder`            |          |      |                |       |
| `rename_folder`            |          |      |                |       |
| `delete_folder`            |          |      |                |       |
| `contacts_sync`            |          |      |                |       |
| `contact_save`             |          |      |                |       |
| `contact_delete`           |          |      |                |       |
| `calendars`                |          |      |                |       |
| `calendar_events`          |          |      |                |       |
| `revoke`                   |          |      |                |       |

## Pre-verifying a dedicated CI account

A CI job cannot solve the CAPTCHA, but it does not need to if a person signs
in once and CI resumes that session: store the session JSON as a secret and
let the library keep it alive by refresh token (each run saves the rotated
session back).

Risks: the session is a long-lived credential for a mailbox, so leaks matter;
refresh tokens rotate, so two concurrent runs race and one kills the session;
an idle or revoked session expires and needs a person to repeat step 2;
Proton may challenge a new network again. Use an account with nothing in it.

This needs a repository secret and a writable place to store the rotated
session, both of which only the repository owner can create, so it is **not
wired up** here.
