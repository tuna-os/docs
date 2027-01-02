---
sidebar_position: 47
title: "Notification content and limits"
---

What the shell accepts in a notification, for people writing senders.
The parity evidence is in the ledger rows [P-NT-01](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-NT-01.md),
[P-NT-02](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-NT-02.md), [P-NT-03](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-NT-03.md) and
[P-NT-06](https://github.com/tuna-os/tuna-desktop/blob/main/docs/parity/P-NT-06.md).

## Body markup

`org.freedesktop.Notifications` advertises `body-markup`. A `Notify` body is
sanitized (`crates/shell-host/src/body_markup.rs`) before a banner or a date
menu card draws it:

| Sent | Shown |
|---|---|
| `<b>`, `<i>`, `<u>`, without attributes | Bold, italic, underlined |
| `<a href="...">`, with that one quoted attribute and an `http://`, `https://` or `mailto:` target without spaces or control characters | A link; a click opens it with the default app and does not activate the notification |
| `<img ...>` | Nothing. The source is never read or fetched, and the `alt` text is not shown |
| `&amp;` `&lt;` `&gt;` `&quot;` `&apos;`, and numeric references except to control characters | The character |
| Anything else: other tags, attributes or link targets, unbalanced or crossing tags, a link inside a link, other entities, a bare `<` or `&` | Literal text |

Tag names may be in either case. In a collapsed group, links work once the
group is expanded. The lock screen and screen readers get the same body as
plain text, without its tags.

A sender whose `Notify` body is plain text (a file name, an app name) must
escape it when `GetCapabilities` lists `body-markup`: `&` as `&amp;`, `<` as
`&lt;` and `>` as `&gt;`, or a tag or entity in it is read as markup. The
summary and the action labels are always plain text and are not escaped.
Tuna's own `Notify` senders do this: the uninstall notices
(`crates/shell-gtk/src/app_remove.rs`), `tuna-crash-agent` and the Files
Tailscale extension.

Bodies from `org.gtk.Notifications` and the notices the shell files itself
are plain text: a tag in them is always shown as typed.

## Collapsed and expanded

A banner or a date menu card opens on one line of title and one of body, line
breaks drawn as spaces. Expanded, by the arrow in its header, it shows up to
six lines of body and the action buttons. A banner draws that arrow only while
the pointer is on it, and its action buttons span its width, in equal shares
when their labels fit that way. The pointer coming onto a banner expands it and gives it the keyboard until the pointer
leaves; the session's shortcuts keep working meanwhile, and an open menu keeps
the keyboard until it closes.

A click on a banner or a date menu card, or Enter or Space with the keyboard
focus on it, runs the notification's `default` action. Without one it opens the
sender's app, when the notification names an installed one, and the app's other
`Notify` notifications leave with it, except `resident` ones; without an
installed app, it clears the other non-resident `Notify` notifications from the
same sending process and app name when known. In a collapsed
group a click expands the group instead. The default action or an action button
emits `ActionInvoked` (or activates the `org.gtk.Notifications` app); the
notification then leaves both the banner and the date menu, with
`NotificationClosed` reason 2 for a `Notify` sender. A `Notify`
with the `resident` hint stays instead, on its banner and in the date menu,
and its actions can be used again, for a sender that updates it in place.
A banner that times out or is closed stays in the date menu.
A notice the shell files itself keeps its buttons in the date menu after its
banner is gone, until one of them is used or the notice is replaced or removed:

| Notice | Buttons | In the date menu |
| --- | --- | --- |
| Screen time and break reminders | Take, Delay, Skip | kept |
| Removable media | the apps that open it | kept |
| Held and unsynced cloud-drive files | Review, Remove Folder | kept |
| Cloud-drive conflict | Show Conflict | kept |
| Saved screenshot or recording, with Gradia | Open in Gradia, OCR | kept (a Tuna addition) |
| Extension stopped, and extensions' own notices | Restart, Details, the extension's | kept (a Tuna addition) |
| Pinned or unpinned app, and other things to undo | Undo | none: GNOME 51 marks it transient |

Thunderbolt, captive-portal and window-attention notices have no button, only a
click on the card. A restart of the shell forgets what its buttons did, so the
cards of notices filed before it draw none.

## Images

A picture sent with a `Notify` (an avatar, a preview) is drawn beside the
text in the banner and the date menu card, apart from the app icon in the
card's header. It is drawn at GNOME's 48 px, or 16 px for a `-symbolic` theme
name. The lock screen does not show it.

The first usable hint of these is taken; an invalid one, or one over a limit
below, counts as not sent:

1. `image-data`, then its old name `image_data`: raw pixels, `(iiibiiay)`,
   with 8 bits per sample and either 3 channels without alpha or 4 with it.
   The last row may leave out its padding.
2. `image-path`, then its old name `image_path`: an icon-theme name (no `/`
   or `:`), an absolute path, or a `file://` URI with no host or `localhost`.
3. `icon_data`, the oldest name of `image-data`.

Nothing in a notification makes the shell download anything: any other URI
scheme or host is ignored. A picture, from pixels or from a file, is copied to
`$XDG_RUNTIME_DIR/tuna-shell/notification-icons` when the notification
arrives, so the sender may delete its file once `Notify` returns. The copy is
removed when no notification shows it any more. An update (`replaces_id`)
without an image hint clears the picture.

The specification has no capability for the image hints, so
`GetCapabilities` does not list one. `org.gtk.Notifications` senders use the
notification's `icon` instead.

## Inline reply

As a Tuna addition, beyond GNOME 51, a sender can take a typed reply in the
banner. A `Notify` sender uses the extension KDE Plasma introduced:

- `GetCapabilities` lists `inline-reply`.
- An action with the key `inline-reply` is drawn as a button with its label
  ("Reply" when empty). It opens a one-line field in the banner with a Send
  button. Enter sends; Escape collapses the field. The banner stays while the
  field is open, and an update (`replaces_id`) keeps what was typed.
- Sending emits `NotificationReplied(id, text)` with the text as typed, instead
  of `ActionInvoked`, and dismisses the banner. A notification takes one reply;
  a blank one is not sent. Like the interface's other signals it is broadcast
  on the session bus, not addressed to the sender alone.

The lock screen never offers the field, and locking the session discards an
unsent reply. Date menu cards draw the other actions once expanded, but no
reply button.
KDE's `x-kde-reply-*` hints are not read.

An `org.gtk.Notifications` sender gives a button the `purpose`
`im.reply-with-text`, as version 2 of the Notification portal names it. The
button opens the same field; its `label` may be left out ("Reply" is shown).
Any other purpose is a plain button. The banner offers one reply field: further
reply buttons are not drawn. Sending an update with the same id replaces the
notification, so unlike with `replaces_id` an open field closes and its text is
lost. The text comes back last in the action's parameter array, in the
portal's documented order, where a button without a `target` leaves it out:

| Button's `action` | The app receives |
|---|---|
| `app.NAME` | `org.freedesktop.Application.ActivateAction(NAME, [target, text], platform_data)` |
| Any other | `ActionInvoked(app_id, id, action, [target, platform_data, text], platform_data)`, a broadcast signal |

A sandboxed app that sends through the portal gets the field only with a
patched backend: xdg-desktop-portal removes `purpose` unless its backend
reports version 2 of the Notification interface. The downstream
xdg-desktop-portal-gnome 51.0 RPM patch is merged in tuna-os/tunaos-packages
([PR #1518](https://github.com/tuna-os/tunaos-packages/pull/1518), for
[tunaos-packages#1511](https://github.com/tuna-os/tunaos-packages/issues/1511)).
With that patched build, on a session whose `XDG_CURRENT_DESKTOP` includes
`Tuna`, the backend reports version 2, so the portal keeps the purpose. With a
stock backend, sandboxed apps do not get the field. The patch does not cover
Arch-based images, including Marlin. No nested proof covers a reply through
the portal: the Ubuntu proof image uses a stock backend, G-GTK-NOTIFY-PORTAL
goes through the portal for a plain button only, and G-GTK-NOTIFY-REPLY proves
a direct `org.gtk.Notifications` call, which needs no patch.

## Conversations

The date menu groups notifications per app, as GNOME 51 does. As a Tuna
addition, two or more notifications of one conversation stack as their own
group, with their count beside the group's Close or Collapse button. A sender
names the conversation:

- `Notify`: the string hint `x-tuna-thread`, any non-empty identifier, along
  with the standard `category` hint. Notifications share a conversation when
  both are equal; a missing `category` counts as empty. A `category` alone
  names no conversation. `GetCapabilities` lists `x-tuna-thread`.
- `org.gtk.Notifications`: the prefix of the notification's own id, which is
  everything before its last `:` or `/`. The prefix counts only if it has a
  character other than `:` and `/`, and something follows the separator:
  `room-7:42` is in `room-7` and `chat/alice/9` in `chat/alice`, while
  `new-mail`, `:4` and `room:` name none.

Two apps never share a conversation, whatever they send. A notification alone
in its conversation, or without one, stays in its app's group. An update
(`replaces_id`) without `x-tuna-thread` takes the notification out of its
conversation. Banners, Do Not Disturb, the per-app settings and the lock
screen, which groups by app, ignore conversations.

## Limits

| What | Limit | Beyond it |
|---|---|---|
| Body | 16 KB (16384 bytes) as sent, tags included | Cut at a character boundary, then sanitized: a tag whose end was cut off is literal text |
| Nested markup | 16 levels | Deeper tags are literal text |
| App name, summary, action label | 1024 bytes each | Cut at a character boundary |
| Icon, desktop entry, action key, sound | 4096 bytes each | Dropped |
| `category`, `x-tuna-thread` | 4096 bytes each | Neither is used: the notification has no conversation |
| Actions | 8 | The rest are dropped |
| `image-data` size | 1024x1024 pixels | The hint is skipped |
| Stored picture: `image-data` as PNG, or the `image-path` file | 4 MiB (4194304 bytes), regular files only | The hint is skipped |
| `image-path` theme name | 4096 bytes | The hint is skipped |
