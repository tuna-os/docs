---
sidebar_position: 6
title: "Five-person newcomer test"
---

**Status: all sessions not run.** The test for issue
[#1135](https://github.com/tuna-os/escape-hatch/issues/1135).

Can a non-technical person, on a real computer, move to a new system and get
back safely? CI and modelled results do not answer this question.

## Before recruitment

Do not invite anyone until all of these are ready:

- the golden path ([#1127](https://github.com/tuna-os/escape-hatch/issues/1127)),
  which sets the featured desktop, the path for each starting system, the
  build and the go-back method. This page does not choose them;
- the preflight check ([#1128](https://github.com/tuna-os/escape-hatch/issues/1128));
- the Bootables picker
  ([tuna-os/bootables#147](https://github.com/tuna-os/bootables/issues/147)) on
  [bootables.org](https://bootables.org);
- one named facilitator, who also files the issues.

**Mac is on hold.** The [Mac testing checklist](https://github.com/tuna-os/escape-hatch/blob/main/macos/docs/TESTING-CHECKLIST.md)
forbids a destructive install on Mac hardware. A Mac session must not write to
a disk until that gate is clear. Until then, mark it "not run". It does not
count as a session or a completion.

## The other two protocols

Both cover Windows only and keep their own exit criteria:

- [Fresh-eyes usability protocol](https://github.com/tuna-os/escape-hatch/blob/main/windows/docs/manual-testing.md#fresh-eyes-usability-protocol-milestone-m51--10-criterion-1):
  its rule of silent observation also applies here.
- [Alpha adopter program](https://github.com/tuna-os/escape-hatch/blob/main/windows/docs/alpha-adopter-program.md): its
  eligibility and stop rules also apply to a Windows session here.

This test covers Windows, Mac and Linux. It is needed to call the golden path
newcomer-safe, but it is not enough. The release gate of
[#1127](https://github.com/tuna-os/escape-hatch/issues/1127) must pass too, and
the two Windows protocols do not replace this test. One session counts for
another protocol only if it also meets all the rules of that protocol.

## Participants

Recruit five adults. Include at least one each who starts from Windows, Mac and
Linux. Each one:

- says that they are non-technical;
- did not work on Escape Hatch, TunaOS or Bootables, and did not try this flow;
- brings or borrows a real computer that the golden path supports. A virtual
  machine does not count;
- has permission to install software and to change how the computer starts.

Do not accept a managed work or school computer without written permission.

## Backup and spare computer

Use a spare computer where possible. A computer is spare only if nobody needs
it or any data on it. A borrowed computer needs the written permission of its
owner, who must be told that it can lose data or be unable to start.

Every computer that is not spare, own or borrowed, needs all of these before
the session:

- a copy of the important files of everyone who uses it on another device, with
  one file opened from that copy to check it;
- the recovery key, if the disk is encrypted (BitLocker or FileVault), and the
  account password;
- a way to recover the old system.

Every session, on a spare computer too, needs a second device for help, a
charger, and time to finish the go-back step.

Never accept the only computer that a person needs for work or school. Do not
turn off encryption or a company policy to make a computer qualify.

A backup check before the session is for safety. It does not replace the
backup question in the session, which the facilitator asks and does not explain.

## Set up the computer

Do this with the participant before the session:

- Put a few copies of files that they recognise on the old system. Use neutral
  file names, and no faces or personal data in the files. Keep the originals
  elsewhere. These are "your files" on the task card.
- Make sure that they have the password of the old account and of the Wi-Fi
  network. This matters most on a spare or borrowed computer.

The facilitator also checks, without the participant, that the picker offers
the golden path for this computer. If it offers another path or no safe option,
do not start a session on this computer. File an issue.

## Consent and privacy

Before the session, explain in plain words and get a written yes:

- the test can fail, and can lose data or leave the computer unable to start;
- the screen and, if they agree, their voice are recorded. A camera on the
  screen is needed for the restart and boot menu;
- the private recording can show account, file and network names and serial
  numbers. These are removed from anything published;
- they can stop at any time, with no reason, and ask to delete their recording;
- what is published: an anonymised summary and issues with no personal data.
  They can read the text about their session before it is posted. Others can
  copy a public post, so it may not be possible to erase it.

Never record passwords or recovery keys: stop or cover the recording while one
is on the screen or said aloud. Point cameras at the screen, not at faces. In
notes, issues and the summary, call participants P1 to P5 and leave out names,
account names, file names, network names and serial numbers. Attach no picture
to an issue until you have removed these from it.

Keep recordings, consent and contacts out of git and GitHub. Store them where
only the facilitator can read them. Delete the recordings and contacts within
30 days after the summary is published, or within 90 days after the session if
no summary is published by then.

## Facilitator rules and stop rules

The facilitator gives the task card and stays silent. To a question, say only:
"Do what you think is right from what you see."

**Intervene only to prevent data loss.** This includes damage that stops the
old system from starting. Record each intervention. A session with one does not
count as complete.

Stop the session when:

- the participant wants to stop;
- the participant leaves the golden path: they choose another desktop or path,
  or the picker gives them no option. Stop before the install. A wrong choice
  in the picker is a drop-off at step 1;
- the screen shows a disk or partition change that the golden path does not list;
- a file is missing, the old system does not start, or recovery is uncertain.

After data loss or a failed go-back, help the participant recover first. Run no
more sessions until the cause is fixed.

## Task card

Read the card to the participant. Do not add steps.

1. Start at [bootables.org](https://bootables.org). Choose a system with the
   picker.
2. Say what you would lose if this went wrong, and how you have it saved.
3. Get the app and install the system you chose.
4. Restart into the new system. Use the boot menu if the computer shows one.
5. Connect to Wi-Fi, open one of your own files, and sign in with your password.
6. Go back to your old system. Open the same file there.

A step passes only if:

1. the participant chooses the golden-path desktop and path;
2. they name what they could lose, and where a copy of it really is;
3. the golden-path system is installed;
4. the new system starts;
5. Wi-Fi connects, their file opens and their password works, all three;
6. the old system starts and the same file opens there.

A session is **complete** only if all six steps pass with no intervention, and
the old system starts again by default. A stopped session is not complete. It
stays one of the five; do not replace it.

## Session record (blank)

Copy this for each session.

| Field | Value |
|---|---|
| Participant, date | P_, not run |
| Starting system and computer model | |
| Build, image and golden-path version | |
| Spare, own or borrowed computer; owner permission; backup checked | |
| Desktop and path chosen in the picker | |
| Result | not run / complete / not complete / stopped |
| Drop-off step (1–6) | |
| Interventions | |

| Task | Time | Pass / fail | Confusion or fright (screen, what happened) | Issue |
|---|---|---|---|---|
| 1. Picker | | | | |
| 2. Backup comprehension | | | | |
| 3. Download and install | | | | |
| 4. Reboot and boot menu | | | | |
| 5. Wi-Fi | | | | |
| 5. Files | | | | |
| 5. Password | | | | |
| 6. Go back | | | | |

## Issues, retests and the gate

File each blocker or fright point as its own issue, and link it from #1135. A
blocker stops the task. A fright point makes the participant afraid for their
computer or data, even if they continue. Also note a pause of 5 seconds or more
in the record.

The golden path is **not newcomer-safe** until five sessions have run, at least
one from each starting system, and:

- at least 4 of the 5 are complete, including go-back, and every data loss or
  failed go-back is fixed and retested; or
- each failure is fixed and retested.

For a retest, a fresh participant with the same starting system uses the fixed
build. They must pass the failed step and every step after it, through go-back,
with no intervention. If several steps failed, start at the first one. The
facilitator may prepare the computer up to that step.

A retest is a new record. It does not change the first result, and it is not
one of the five.

The Mac hold therefore also holds this gate.

## Anonymised summary (blank)

Post this on #1135. Leave out details that can identify a person.

| Session | Starting system | Result | Time | Drop-off step | Go-back success | Issues |
|---|---|---|---|---|---|---|
| P1 | | not run | | | | |
| P2 | | not run | | | | |
| P3 | | not run | | | | |
| P4 | | not run | | | | |
| P5 | | not run | | | | |

- Completion rate: not run (complete / sessions run, without retests).
- Median time of the complete sessions: not run.
- Go-back success: not run (successes / attempts, without retests).
- Sessions that did not reach go-back: not run.
- Retests: none.
- Verdict: **not newcomer-safe** (no sessions run).
