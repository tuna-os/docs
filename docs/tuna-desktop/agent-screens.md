---
sidebar_position: 8
title: "Agent screens"
---

An agent screen is a separate headless desktop that a coding agent drives, so
that it does not take your pointer and keyboard
([ADR 0035](https://github.com/tuna-os/tuna-desktop/blob/main/docs/adr/0035-agent-screens.md)). **Only its sandbox is built.** It is off by
default, no package installs it, nothing in the desktop starts it, and it has not had
the security review the ADR requires before it ships.

Still to come: the session driver, the indicator with Stop in Runa, the viewer in the
Agents app, network per screen, and an accessibility bus the driver can read
([#3762](https://github.com/tuna-os/tuna-desktop/issues/3762)).

## Try it

```sh
cargo build -p tuna-agent-screen        # needs bash, and bubblewrap 0.8 or later at /usr/bin/bwrap
TUNA_AGENT_SCREENS=1 target/debug/tuna-agent-screen run -- ls -la /
TUNA_AGENT_SCREENS=1 target/debug/tuna-agent-screen run --share ~/Work -- ls /shared
```

It makes a screen, runs one command on it and deletes the screen. The exit status is
the command's; 125 means that nothing ran, and 130 that it was stopped. The driver will use the library
(`tuna_agent_screen::Screen`), which runs several programs on one screen and gives them
the display of the compositor in `Screen::runtime_dir`.

## What a program on a screen reaches

| | |
|---|---|
| Files | `/usr` and a short list from `/etc` (fonts, GTK, the linker's), read-only. Its own home and `/tmp`. The folder you picked with `--share`, read and write, at `/shared` |
| Sockets | The screen's own display, when it has one. No session or system bus, no accessibility bus, no display of yours, abstract sockets included |
| Network | None, loopback included. There is no switch for it yet |
| Secrets | No keyring service and no kernel keyring. Your environment variables are not passed on |
| Processes | Only the sandbox's own, and no file the launcher's caller left open |
| Privileges | No capabilities, no set-user-ID programs, no user namespaces, no io_uring; sockets only of the Unix, IP and netlink kinds |

**The agent is not in the sandbox.** Only what is started through the launcher is. The
agent keeps your rights, and can read the screen's home and the shared folder.

Your home, a folder that holds it, its hidden folders (`.ssh`, `.config`) and system
folders cannot be shared. A program on the screen
can use a socket in the shared folder, and can change anything there that you later run,
such as a build script or a Git hook.

The home is in `~/.cache/tuna/agent-screens/`. Closing the screen kills every program
on it, then deletes the home. If the launcher itself is killed, its programs die with it and
the next screen deletes what it left.

## When it refuses

There is no weaker mode. A screen first runs a program that does nothing in the full
sandbox, and does not open if that fails: bubblewrap is missing or too old, or the
system does not let it make user namespaces. Ubuntu 24.04 does not, except under an AppArmor
profile that allows it.

## Limits

- Nothing limits memory, processor time or disk space.
- There is no GPU access; apps draw in software.
- Apps in `/opt` and Flatpak apps do not run.
- A browser that needs user namespaces for its own sandbox (Chromium) does not start
  unless its sandbox is turned off.
- The kernel and the screen's compositor are the boundary. What the compositor
  offers its clients is part of the review of the driver.

## Tests

`cargo test -p tuna-agent-screen`. `crates/agent-screen/tests/isolation.rs` makes each attempt both inside
and outside the sandbox. It skips where bubblewrap makes no sandbox, unless
`TUNA_REQUIRE_SANDBOX=1`. `just proof agent-screen-proof` requires it, as the `desktop-proofs`
job does (gates `G-AGENT-SCREEN-*`, ledger row P-EX-AGENT).
