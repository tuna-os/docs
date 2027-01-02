---
sidebar_position: 3
title: "Step counts (opt-in)"
---

The Linux, Mac and Windows apps can count the steps that people reach, to show
where they stop. It is off until the person says yes.

## What is sent

One request for each step, at most once for each run of the app:

```
GET https://bootables.goatcounter.com/count?p=funnel/<name>&e=true
User-Agent: Escape Hatch/app
```

The request has no other parameter, no cookie, no referrer and no identifier of its own.
It has no app or system version, no language, no system name, no error text,
and no file names or contents. As with any request, the server sees the IP
address that it comes from, and the consent question and the switch say so.

The counts go to GoatCounter, the account that bootables.org also counts into.
The names start with `app_` to keep them apart from the website's.

| Name | When |
|---|---|
| `app_open` | The app starts, with counting already on |
| `app_image_chosen` | A system is picked, for a USB stick or to move this computer |
| `app_download_started` | The download for a USB installer starts |
| `app_download_finished` | That download ends well and the next stage starts. A failed download is not counted |
| `app_preflight_pass` | The check of this computer lets the move go on. On a Mac: the check page. On Windows: the install check grants the plan |
| `app_preflight_fail` | The check refuses, finds the system unfit, or cannot finish |
| `app_keep_chosen` | The move is confirmed and keeps the old system. Every move of the Linux and Mac apps does. On Windows only "Switch now, keep" without "Replace Windows" does, and today's Windows app does not offer that choice to people, so it sends none |
| `app_move_finished` | The move ends well, before the restart. On a Mac: the install ends and the recovery steps start |
| `app_move_failed` | The move fails |
| `app_first_boot_ok` | The arrival page of a Windows move ran its checks, and every check is ok or not yet due |
| `app_first_boot_problem` | The same page found a problem, or a check that it could not read |

Not counted: "Try first" and "replace the old system", which the Linux and Mac
apps do not offer. The Windows app offers them. A "Try first" move on Windows
still sends `app_preflight_pass`, `app_move_finished` and `app_move_failed`, but
never `app_keep_chosen`, and neither does "Replace Windows". The Windows app sets
"Switch now, keep" only in its E2E drive mode, which never counts, so Windows
sends no `app_keep_chosen` at all. Do not read those counts as nobody keeping
Windows.
"Go back" happens outside this run of the app, so no app counts it. The first
start of the new system is counted only on a Windows move, and not by the apps
above: the arrival page "Check Your New System" of the new system asks for it.
It has its own switch, **Share whether this check found a problem**, under
"Good to know". It is off until the person turns it on. The page says that the
server sees the IP address. Only the name of the outcome goes out, once, for the
first start of the new system (the boot on which the page ran first), so "Check
again" and later starts do not count. The Linux
and Mac arrival screens do not count yet.

The counts are a sample of the people who said yes. They are not linked
visits: nothing connects one step to another.

A failed request is dropped. Nothing is queued or sent again. Nothing from
before the "yes" is sent later.

## Turn it off

The app asks once, at the first start. Closing the question means no. The
switch **Share step counts** on the start page changes the answer at any time.
Only the answer is stored. On Linux it is in `tunaos-media-writer/funnel` under
`XDG_CONFIG_HOME`. On a Mac it is the preference `shareStepCounts` of the app.
On Windows it is the file `funnel` in `%LocalAppData%\Escape Hatch`, with only
`yes` or `no`. A file that cannot be read, or holds anything else, means no.
If the Windows app cannot store a switch to off, it stops counting at once and
says so, because the old `yes` could start counting again at the next start.
On the arrival page of the new system, the answer is the file `first-boot-count`
in `wootc` under `XDG_CONFIG_HOME`, with only `yes` or `no`. The boot on which the
page ran first is kept in `first-boot-id`, and the boot that was counted in
`first-boot-counted`, both in `wootc` under `XDG_STATE_HOME`. The page never
sends in `--json` mode, which the E2E runs use, or when `WOOTC_FUNNEL_ENDPOINT`
is empty.
Tests, the drive mode (`WOOTC_E2E_DRIVE=1`) of the Windows app and the
`--fake-helper` test mode of the Mac app never count.
