---
slug: tuna-desktop-beta-5
title: "Tuna Desktop beta.5: a new shell, and your windows come back"
authors: [james]
tags: [tuna-desktop, ohio, release]
date: 2027-01-01
draft: false
description: "Tuna Desktop 1.0.0-beta.5 has a new shell, reopens your windows after you log in, and adds a scrolling layout, a dock and touchscreen gestures."
---

Tuna Desktop 1.0.0-beta.5 is out. It has a new shell, which is the part of the
desktop you see around your apps: the top bar, the overview and the
notifications. It also reopens your apps when you log back in.

Tuna Desktop is our own version of the GNOME 51 desktop, written in Rust. Your
GNOME apps run on it unchanged. This is still a beta, so use it in a virtual
machine or on a computer you can reinstall.

<!-- truncate -->

## A new shell

The new shell is called Runa. It draws the top bar, overview, notifications,
lock screen and dialogs with [Rune](https://github.com/anomalyco/rune), where
beta.4 used GTK. The old shell is still in the release. It starts by itself on
a computer where Runa cannot draw.

![The overview with three windows, a search box and a row of app icons](/img/blog/tuna-desktop-beta-5/overview.jpg)

The pictures in this post come from our automatic tests. That is why the
wallpaper is plain and the windows are called Alpha, Beta and Gamma.

## Your windows come back

Log out or restart, and your apps open again with their windows where you left
them. This is on by default. To turn it off, use **Reopen Windows After Login**
in Settings.

It has limits today:

- **Most apps come back empty.** The app and its window return, but not the page
  or file you had open. Each app has to add support for that.
- **An app with several windows may bring back only one.** The others return only
  if the app opens them itself.
- **We have tested it only in test sessions.** Nobody has tried it on an
  installed system yet. Save your work before you log out, as you do now.

## Windows in a row

The scrolling layout puts your windows side by side in a long strip, and you
scroll along it. Each workspace has its own strip. Press Super+Shift+T to turn it
on or off. Super is the key with the Windows logo on most keyboards. Hold it
while you move along the strip to see a small map. The first time, Tuna Desktop
offers a short tour with practice windows.

![Two windows side by side, with a small map of the strip at the top](/img/blog/tuna-desktop-beta-5/scrolling-layout.jpg)

## Touchscreen gestures

Three fingers now do more on a touchscreen:

- **In the scrolling layout,** slide them sideways to move along the strip, or up
  and down to change workspace. Four fingers up opens the overview.
- **In the overview of the normal layout,** slide them sideways to change
  workspace.

We tested these gestures with simulated fingers only. Nobody has tried them on a
real touchscreen yet. If you have one, please tell us what happens.

## A dock and a clipboard history

Both are off until you turn them on.

The dock keeps your app icons on screen, on any edge. It can stay there or hide
when a window needs the space.

![The dock at the bottom of the screen, below three open windows](/img/blog/tuna-desktop-beta-5/dock.jpg)

The clipboard history finds things you copied earlier, and you can search it. It
hides passwords behind dots.

![The clipboard history, with one password shown as dots](/img/blog/tuna-desktop-beta-5/clipboard.jpg)

There is more, including dictation that runs on your own computer, screen time
limits and quick settings you can rearrange. The
[release page](https://github.com/tuna-os/tuna-desktop/releases/tag/v1.0.0-beta.5)
has the full list, with more pictures and the fixes.

## How to try it

[Ohio](/docs/ohio) is the image we recommend for Tuna Desktop. It is an alpha.
[Get Ohio](/download#ohio) shows how to install it or run it.

Ohio is built from the newest Tuna Desktop code, not from the numbered releases.
Session restore and the touchscreen gestures were finished last. They reach the
daily build, `ohio:testing`, first and `ohio:stable` later.

Found a problem? Tell us in the
[Tuna Desktop issues](https://github.com/tuna-os/tuna-desktop/issues) or on
[Matrix](https://matrix.to/#/%23tunaos:reilly.asia).
