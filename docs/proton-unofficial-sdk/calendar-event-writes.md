---
sidebar_position: 2
title: "Decision record: writing calendar events"
---

Status: researched, not implemented
([#129](https://github.com/tuna-os/proton-unofficial-sdk/issues/129)).
**Nothing here has been verified against a live account.** It is what Proton's
web client does in its source; what the server accepts, requires or does on
its own is marked *unverified*.

## Decision

Carry the request in this library, using go-proton-api's request hooks and
gopenpgp. Offer the calls upstream later, without waiting for them. Start with
creating, updating and deleting one event without attendees or repetition.

## Sources

`WC:` is [ProtonMail/WebClients at
`321ec530`](https://github.com/ProtonMail/WebClients/tree/321ec53056fdbc409cdcb03358eb3f0ecf9df04e),
with these prefixes:

- `shared` = `packages/shared/lib`
- `cal` = `packages/calendar`
- `app` = `applications/calendar/src/app/containers/calendar`

Other paths are in this repository. Most of the event code is in `cal`, not in
`shared/calendar`.

## 1. The request

`PUT calendar/v1/{calendarID}/events/sync`
(`WC:shared/api/calendars.ts`, `syncMultipleEvents`), body
`SyncMultipleEventsData` (`WC:shared/interfaces/calendar/Api.ts`):

```
{ MemberID, IsImport?, Events: [ entry, ... ] }
create: { Overwrite: 0, Event: {...} }
update: { ID, Event: {...} }
delete: { ID, DeletionReason: 0 }      // 1 when moving to another calendar
```

`MemberID` is the account's own membership of the calendar. The reply is
`{ Responses: [ { Index, Response: { Code, Event?, Error? } } ] }`, so each
entry succeeds or fails by itself inside a successful request
(`SyncMultipleApiResponse`, same file). A success per entry is code 1000
(`WC:shared/constants.ts`, `SINGLE_SUCCESS`).

### Fields of `Event`

From `WC:app/getSyncMultipleEventsPayload.ts` and `WC:cal/formatData.ts`:

| field | create | update in the same calendar |
|---|---|---|
| `SharedKeyPacket` | yes | no |
| `SharedEventContent` | signed and encrypted cards | the same two |
| `CalendarKeyPacket` | only with an encrypted calendar card | no |
| `CalendarEventContent` | the calendar cards that exist | the same |
| `AttendeesEventContent` | only with attendees | the same |
| `Attendees` | `[{Token, Status, Comment}]`, `[]` without | the same |
| `Notifications` | `null` (calendar defaults) or `[{Type, Trigger}]` | the same |
| `Color` | string or `null` | the same |
| `VideoConferencingData` | `null` or `{MeetEncryptedTitle}` | the same |
| `Permissions` | 1 | 1 |
| `IsPersonalSingleEdit` | boolean | kept or changed |
| `IsOrganizer`, `IsBreakingChange` | no | 0 or 1 |
| `AddedProtonAttendees` | only when Proton addresses are invited | the same |
| `RemovedAttendeeAddresses` | no | only when attendees are removed |
| `CancelledOccurrenceContent` | no | only on one kind of series update (below) |

`CancelledOccurrenceContent` does not follow from an attendee change. It goes on
the series' `EXDATE` update when the organizer deletes one occurrence, sends a
cancellation, and the occurrence has Proton attendees. It is left out if the
occurrence is a changed one that is not marked `IsPersonalSingleEdit`
(`WC:app/eventActions/getDeleteRecurringEventActions.ts`). It holds one signed
card (type 2): the shared signed part of the cancelled occurrence, signed like
the other cards (`WC:cal/serialize.ts`, `cancelledOccurrenceSharedPart`). For an
occurrence with no event of its own, that part is built from the series with the
occurrence's `DTSTART` and `DTEND`, a `RECURRENCE-ID` and a raised `SEQUENCE`
(`WC:app/recurrence/createSingleCancelledRecurrence.ts`).

### Which property goes in which card

Card types are 0 clear, 1 encrypted, 2 signed, 3 both
(`WC:shared/calendar/constants.ts`, `CALENDAR_CARD_TYPE` and the `*_FIELDS`
lists; `WC:cal/veventHelper.ts`, `getVeventParts`).

| card | type | properties (the shared and calendar cards also carry `UID`, `DTSTAMP`) |
|---|---|---|
| shared signed | 2 | `DTSTART`, `DTEND`, `RECURRENCE-ID`, `RRULE`, `EXDATE`, `ORGANIZER`, `SEQUENCE`, `X-PM-CONFERENCE-ID` |
| shared encrypted | 3 | `CREATED`, `DESCRIPTION`, `SUMMARY`, `LOCATION`, `X-PM-CONFERENCE-URL`, **and every property not listed in this table** |
| calendar signed | 2 | `EXDATE`, `STATUS`, `TRANSP` |
| calendar encrypted | 3 | `COMMENT` |
| attendees encrypted | 3 | `UID`, `ATTENDEE` (with `X-PM-TOKEN`, without `PARTSTAT`); no `DTSTAMP` |

Both shared cards are sent on every create and update, except when an invited
attendee moves an event to another calendar. A calendar card with nothing but
`UID` and `DTSTAMP` is left out, and so is the attendees card when there are no
attendees. `COLOR`, `VALARM` and the client's
`encryptedTitle` are in no card: they travel as `Color`, `Notifications` and
`VideoConferencingData`. A personal part is computed but not sent
(`WC:cal/serialize.ts`).

Each card is a `VCALENDAR` around one `VEVENT`, with CRLF line ends and a
`PRODID` (`WC:cal/veventHelper.ts`, `toResult`; `WC:cal/helper.ts`, `wrap`).

### Keys and signatures

From `WC:cal/serialize.ts`, `WC:shared/calendar/crypto/encrypt.ts` and
`WC:cal/crypto/keys/helpers.ts` (`getCreationKeys`):

- **Signing key:** the primary key of the member's *address*, for every card.
  The calendar key signs nothing.
- **Encryption key:** the calendar's *primary* key (public half), which wraps
  the session keys.
- **Shared session key:** encrypts the shared and attendees cards; wrapped as
  `SharedKeyPacket`. It is also what invited people get (section 2).
- **Calendar session key:** encrypts the calendar card; wrapped as
  `CalendarKeyPacket`.
- **Update:** both session keys are recovered from the stored key packets and
  reused. No new packet is sent, so no one who holds the shared key loses
  access. When an update adds the first `COMMENT` to an event with no
  `CalendarKeyPacket`, the web client would make a key and not send it: refuse
  that case.
- **Signed card (2):** `Data` is the plain text, `Signature` an armored
  detached signature.
- **Encrypted card (3):** `Data` is the base64 data packet alone, without the
  key packet; `Signature` is detached, **over the plain text**, and is not
  inside the message. `Author` is not sent.
- **Binary signatures:** the web client signs the UTF-8 bytes (`binaryData`),
  not text. Do not copy `sealCard` in `protonsdk/vcard.go`, which signs in text
  mode for contacts.

Delete sends only the id and the reason: no card, no signature.

## 2. What goes beyond a single event

### Repeating events and single occurrences

A series is one event with `RRULE`. A changed occurrence is a further event
with the same `UID`, a `RECURRENCE-ID` and no `RRULE` or `EXDATE`
(`WC:app/recurrence/createSingleRecurrence.ts`). The choices map to sync
entries as follows (`WC:app/eventActions/getSaveRecurringEventActions.ts` and
`getDeleteRecurringEventActions.ts`). The table is for an event without
attendees, or for the organizer of an invitation; an invited attendee differs
as listed after it.

| action | entries |
|---|---|
| change one occurrence, first time | create the occurrence; also update the series if it has no `SEQUENCE` |
| change it again | update the occurrence; also update the series if it still has no `SEQUENCE` |
| delete one occurrence | update the series with an `EXDATE` (and, in the case in section 1, `CancelledOccurrenceContent`); delete the occurrence's event if it has one |
| change this and following | update the series to end before it; create a new series with a new `UID` (`<old>_R<start>@...`); delete the changed occurrences from there on |
| delete this and following | shorten the series (`COUNT` or `UNTIL`); delete the changed occurrences from there on |
| change all | update the series; delete changed occurrences, or merge the change into them, depending on what changed |
| delete all | delete the series and every changed occurrence |

For an invited attendee:

- **Delete one occurrence** is offered on a changed occurrence
  (`getDeleteEventActions.ts`), and sends no `EXDATE` update through sync. For a
  Proton-to-Proton invitation (`IsProtonProtonInvite`) the web client does not
  delete the event: it calls `PUT .../events/{id}/attendee_delete_single_edit`
  with `{CalendarEventContent}`, one signed card holding `UID`, `DTSTAMP`, the
  series' `EXDATE`, and `STATUS` and `TRANSP` if present
  (`WC:app/getAttendeeDeleteSingleEditPayload.ts`). Otherwise it deletes the
  occurrence's event through sync.
- **Delete all** deletes the series and only the *cancelled* changed
  occurrences. It deletes every one only with `deleteSingleEdits`, which the web
  client sets for a disabled calendar (`getRecurringDeleteType.ts`).
- **Change all** deletes no changed occurrence.

A change of only the answer or the reminders of an existing event takes the
routes under "Attendees and invitations" and "Reminders" instead of sync.

`SEQUENCE` goes up when times change or the rule stops being a subset of the
old one (`WC:app/eventActions/sequence.ts`). "This and following" always raises
it on the shortened series, and the new series starts at 0. A series with no
`SEQUENCE` is given one when an occurrence is changed, because the server is
said to complain otherwise (comment in the recurring-save file, *unverified*).
Supported rules are limited (`WC:cal/recurrence/rrule.ts`,
`getIsRruleSupported`). The entries for one calendar travel in one request but
are answered one by one, so a partial failure can leave a series half-changed.

### Attendees and invitations

- Each attendee has `X-PM-TOKEN`, hex SHA-1 of `UID` followed by the canonical
  address (`WC:cal/attendees.ts`, `generateAttendeeToken`). Canonical forms
  come from `GET core/v4/addresses/canonical`
  (`WC:shared/api/addresses.ts`). `Status` is 0 needs action, 1 tentative,
  2 declined, 3 accepted.
- For an invited Proton address, the shared session key is also encrypted to
  that address's public key: `AddedProtonAttendees:
  [{Email, AddressKeyPacket}]`
  (`WC:app/eventActions/inviteActions.ts`).
- **The sync request is not the invitation.** The web client separately mails
  an `.ics` (`REQUEST` or `CANCEL`) carrying `X-PM-SHARED-EVENT-ID` and
  `X-PM-SESSION-KEY` (same file, `createIcsInvites`). A new invitation first
  creates the event without attendees, to get `SharedEventID` and the key,
  mails, then updates it (`getSaveEventActionsHelpers.ts`,
  `createIntermediateEvent`).
- Answering is a different route,
  `PUT .../events/{id}/attendees/{attendeeID}` with
  `{Status, UpdateTime, Comment}`, plus a mailed reply. A comment is encrypted
  with the shared session key and signed with the context
  `calendar.rsvp.comment.<UID>` (`WC:shared/calendar/crypto/helpers.ts`).
- An auto-added invitation (`AddressKeyPacket`) has its shared key wrapped to
  the address. The web client re-wraps it to the calendar key with
  `PUT .../events/{id}/upgrade` (`WC:cal/sync/reencrypt.ts`).
- An attendee may not change shared cards. Their changes go through the
  personal and partstat routes, or `attendee_delete_single_edit`
  (`WC:shared/api/calendars.ts`).

### Reminders

`Notifications` entries are `{Type, Trigger}`: type 0 mail, 1 device; trigger
a relative iCalendar duration. `null` means the calendar's defaults and `[]`
none (`WC:cal/veventHelper.ts`, `toApiNotifications`). At most 10
(`WC:shared/calendar/constants.ts`, `MAX_NOTIFICATIONS`). Changing only
reminders and colour, including on someone else's invitation, is
`PUT .../events/{id}/personal` with `{Notifications, Color}`
(`WC:app/getUpdatePersonalEventPayload.ts`).

## 3. What go-proton-api lacks

In `vendor/github.com/ProtonMail/go-proton-api`:

- **Calls:** `calendar_event.go` only counts, lists and gets. There is none for
  sync, personal part, attendee answer, upgrade or canonical addresses.
- **Types:** `CalendarEvent` has no `AddressKeyPacket`, `AddressID`,
  `Notifications`, `Color` or `IsPersonalSingleEdit`. `protonsdk/ical.go`
  (`rawEvent`) already decodes most of what reading needs. There are no request
  types.
- **Primary key:** `CalendarKeys.Unlock` returns a keyring that has lost
  `CalendarKeyFlagPrimary`. Choose the key by flag, then `CalendarKey.Unlock`.
- **Test server:** `server/` has no calendar routes. Tests extend the fake in
  `protonsdk/fixture_test.go`.

No change to go-proton-api is needed to send the request. `addHooks`
(`protonsdk/api.go`) already reroutes a library call. A hook runs before resty
serialises the body
(`vendor/github.com/go-resty/resty/v2/client.go`, `execute`), so it can also set
the method to `PUT` and set the body. Authentication and token refresh stay the
library's.

One hazard: go-proton-api retries a request that got no response or a dropped
connection (`response.go`, `catchDialError`, `catchDropError`), so a create
can be sent twice. Whether the server refuses the second `UID` with
`Overwrite: 0` is *unverified*.

### Cryptographic steps

All exist; none needs code of our own.

| step | existing call |
|---|---|
| unlock address and calendar keys | `proton.Unlock`, `CalendarKey.Unlock`, `crypto.NewKeyRing` |
| new session key | `crypto.GenerateSessionKey` |
| wrap it to the calendar or an attendee | `KeyRing.EncryptSessionKey` |
| recover it from a stored packet | `KeyRing.DecryptSessionKey` |
| encrypt a card | `SessionKey.Encrypt(crypto.NewPlainMessage(bytes))` |
| sign a card | `KeyRing.SignDetached(crypto.NewPlainMessage(bytes))`, `GetArmored` |
| RSVP comment | `SessionKey.EncryptAndSignWithContext`, `crypto.NewSigningContext` |
| attendee token (a hash, not OpenPGP) | none in go-proton-api or gopenpgp; Go's `crypto/sha1` |

That packets from the vendored gopenpgp are accepted by the server and read by
Proton's apps is *unverified*.

## 4. Upstream or here

| option | for | against |
|---|---|---|
| Propose upstream and wait | no hook; shared maintenance | no date; upstream has no calendar writes or test routes to build on; a call alone still leaves the cards to us |
| **Carry it here** (recommended) | works with the pinned version; same pattern as calendar reads; small | we follow the web client's changes ourselves |

Posting upstream is the owner's decision; nothing has been posted.

## 5. First slice

Two operations, `calendar_event_save` (create without `id`, update with it) and
`calendar_event_delete`, for **one event with no attendees and no
repetition**.

- Refuse an input with `ATTENDEE`, `ORGANIZER`, `RRULE`, `RECURRENCE-ID` or
  `EXDATE`, and a stored event with any of them, attendees or an
  `AddressKeyPacket`. This applies to delete too: deleting a meeting without
  mailing a cancellation would mislead its guests.
- Require a calendar with `can_write`.
- Create: new `UID` (random, `...@proton.me`, `WC:cal/helper.ts`), `DTSTAMP`,
  `SEQUENCE:0`, `Notifications: null`, `Color: null`.
- Update: fetch the event first. As `contact_save` does, refuse one that cannot
  be read or whose signature is not `verified`, so that nothing is lost or
  newly signed. Keep `UID`, `Notifications`, `Color` and both session keys;
  raise `SEQUENCE` when times change.
- `VALARM` in the input is ignored in this slice, because events as read
  include the calendar's default reminders.
- Times are UTC, have a `TZID`, or are dates; `DTEND` of an all-day event is
  exclusive. Limits: title and location 255, description 3000, `UID` 191
  (`MAX_CHARS_API`).

Done when:

1. Tests against the fake server check the method, path and body of create,
   update and delete; decrypt each card with the fixture's keys; verify each
   binary signature; and see the card split of section 1.
2. A test reads a written event back through `calendar_events` with
   `signature: "verified"`.
3. A test shows an update reusing the session keys and sending no key packet.
4. Each refusal above, and a per-entry error in a successful reply, has a test
   and a documented error code.
5. The README documents both operations, and `docs/live-testing.md` has a step
   that creates, changes and deletes an event, checked in Proton's web app.

Later, in order: reminders and colour; repetition; answering invitations;
inviting.
