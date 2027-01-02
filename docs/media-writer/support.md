---
sidebar_position: 8
title: "Get help"
---

## If the computer is at risk, go back first

If the new system does not work and you need your old one, go back before you
ask for help. Use the instructions that you saved before the move: "Save
Go-Back Instructions…" in the Linux app and in the macOS app, "Save these
instructions" in the Windows app.

- Do not remove the old system.
- Do not erase, format or repartition the drive.
- If "Go Back" in the app says that the start entry for the old system is
  missing or incomplete, nothing was changed and the computer did not restart.
  The app has not checked whether the files of the old system are complete.
  Stop, and ask for help with "Get Help" on that page.
- If the instructions do not work, stop. Leave the drive unchanged and ask for
  help from a phone or another computer.

## Where to ask

Open an issue in
[tuna-os/escape-hatch](https://github.com/tuna-os/escape-hatch/issues/new?template=newcomer-help.yml).
You need a GitHub account.

In the Linux app, the page of a failed move has a "Get Help" button. It shows a
draft of the issue. "Open on GitHub" fills the form with it in your browser.
Nothing is published until you submit the form. The app attaches nothing.

The same dialog has "Make a Report". Save the report
(`escape-hatch-report.txt`), read all of it, then drag the file into the
Diagnostics box of the issue, or use the attach control there. From a phone,
copy the file to the phone first.

No response time is promised.

## If you have no GitHub account

You can do these steps on a phone.

1. Open [https://github.com/signup](https://github.com/signup).
2. Enter your email address, a password and a user name.
3. Enter the code that GitHub sends to your email address.

## To send it later or from another device

Use "Get Help", then "Save Draft…". Also choose "Make a Report", then "Save…".
Copy both files to a phone or another drive. Open the link in the draft, sign
in, copy the text into the form and attach the report.

## Make a report

A report is a file that you attach to the issue. Nothing is sent for you.
**Read the report before you post it.**

### Linux app

After a failed move, choose **Get Help**, then **Make a Report**. On other
failure pages:

1. On the failure page, choose **Show Details**.
2. Choose **Make a Report**.
3. Read the text, then choose **Save…**.

Private data is removed from this report, but some can be missed.

### Mac app

After a move or a USB write failed, choose **Get Help** on the page that says
so. The window shows the whole draft of an issue: the step where it stopped,
whether macOS still starts, the Mac model and what you expected. The draft
holds no error text, file names or names of people. Nothing is sent until you
choose **Open on GitHub** and then **Submit new issue**. With no GitHub account,
choose **Open on GitHub**, then **Sign up**, and come back to the same link. To
send it later or from a phone, choose **Save Draft…** and copy the file to the
phone.

To attach details, choose **Make a Report** in the same window, read the text,
then choose **Save…** and drag the saved file into the issue. The Mac report
holds only versions, the Mac model, the step that failed, check results and
error codes. It holds no log and no message text.

### Windows app

After an installation stopped, choose **Get Help** on the page that says so.
The page that opens after a restart, and the page of an interrupted
installation, have the same button.
The window shows the whole draft of an issue: the step where it stopped, what
the app knows about Windows, and what you expected. The draft holds no error
text, file names or names of people. Nothing is sent until you choose **Open on
GitHub** and then **Submit new issue**. With no GitHub account, choose **Open on
GitHub**, then **Sign up**, and come back to the same link. To send it later or
from a phone, choose **Save Draft** and copy the file to the phone. If the
computer is at risk, go back to Windows first.

To attach details, choose **Make a Report** in the Get Help window, or on the
USB writer's failure screens. The report opens in a window: read every line.
It holds the versions, Windows and its architecture, the step where it stopped,
check results and the app's messages, with passwords, keys, addresses and names
of people and of the computer removed. Some private data can be missed, so read
it. Nothing is sent. Choose **Save…**, and drag the saved
`escape-hatch-report.txt` into the issue.

The Windows app has a repair folder only after an installation did not finish.

1. On the page that says so, choose **Read installation details** and give
   Windows permission.
2. Open **Technical details**. The line "Details saved to" names the folder.
3. Read each file in the folder. Private data is removed, but some can be
   missed.
4. Attach the files to the issue, or compress the folder to one ZIP file and
   attach that. Windows can ask for administrator permission for some files.

If the app does not show that line, write the issue without the folder.

## What to include

- The report, if you can make one.
- The maker and model of the computer.
- The old system and the new system.
- What you wanted to do.
- What happened, and the step where it stopped.
- Whether it happens again when you try again.
- The text under "Technical Details", if the page has it.
- A photo of the screen.

## What to remove first

Issues are public. Before you post text, a file or a photo, remove:

- passwords;
- recovery keys;
- names of people and of the computer;
- Wi-Fi network names and email addresses;
- serial numbers;
- lists of installed or chosen apps, for example in the text that **Show
  Details** shows in the Linux app.
