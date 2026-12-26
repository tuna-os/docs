---
sidebar_position: 20
title: "Default coding agent"
---

Tuna Desktop can open a coding agent for you, and offer a crashed app
to it for diagnosis. Both features are off until you choose an agent: with
`org.tuna.shell default-agent` empty (the default), the shortcut does
nothing and no crash is followed or offered. Tracked in
[#1912](https://github.com/tuna-os/tuna-desktop/issues/1912) (default agent
and shortcut) and [#1913](https://github.com/tuna-os/tuna-desktop/issues/1913)
(crash to agent), epic [#1916](https://github.com/tuna-os/tuna-desktop/issues/1916).

## Choosing an agent

```sh
gsettings set org.tuna.shell default-agent claude   # turn on
gsettings reset org.tuna.shell default-agent        # turn off
```

Two kinds of agent, with the same ids in every TunaOS repo.

**Desktop apps** (Flatpaks), offered when their desktop file is installed:

| Id | Agent | App id | Prompt |
|---|---|---|---|
| `agents` | Agents (TunaOS's own front end to Oh My Pi; the recommended choice) | `org.tunaos.Agents` | `flatpak run org.tunaos.Agents --prompt <text>` |
| `claude-desktop` | Claude | `com.anthropic.ClaudeDesktop` | none: copied to the clipboard |
| `codex-desktop` | ChatGPT (Codex) | `com.openai.ChatGPT` | none: copied to the clipboard |
| `antigravity` | Antigravity | `com.google.Antigravity` | none: copied to the clipboard |

An app is opened by its desktop file. When it cannot take a prompt, the
prompt goes to the clipboard and a notification says "Prompt copied — paste
it into *Agent*".

**CLIs**, offered when their command is on `PATH`, run in a terminal with
the prompt as their first argument:

| Id | Agent | Command |
|---|---|---|
| `omp` | Oh My Pi (the backend of Agents) | `omp` |
| `claude` | Claude Code | `claude` |
| `codex` | Codex | `codex` |
| `gemini` | Gemini CLI | `gemini` |
| `opencode` | OpenCode | `opencode` |
| `copilot` | GitHub Copilot CLI | `copilot` |
| `agy` | Antigravity CLI | `agy` |
| `crush` | Crush | `crush` |
| `grok` | Grok | `grok` |
| `pi` | Pi | `pi` |

The ids are shared with Compass, which reads this key on Tuna. An unknown
id counts as empty. Tuna installs none of these agents; one that is not
installed is not run, and a notification says so. Tuna sends nothing
anywhere itself: what the agent does with the network is up to the agent
you chose.

The registry, terminal choice and argv live in `crates/agent`
(`tuna-agent`), which links no toolkit and is unit-tested.

## Opening the agent

`org.tuna.shell.keybindings open-agent` opens the agent: a desktop app
directly, a CLI in a terminal. It
is unbound by default (GNOME 51 has no such shortcut); bind it in Settings >
Keyboard > View and Customize Shortcuts > System, or:

```sh
gsettings set org.tuna.shell.keybindings open-agent "['<Shift><Control><Super>a']"
```

A CLI's terminal is the first of:

1. `xdg-terminal-exec`, when installed;
2. GNOME's preferred terminal, `org.gnome.desktop.default-applications.terminal`
   `exec` with `exec-arg`, when that program is installed;
3. `ptyxis`, `kgx`, `gnome-terminal`, `ghostty`, `foot`.

The agent starts in your home directory. The shell does the lookups off its
main loop (`crates/shell-gtk/src/default_agent.rs`).

## Crash to agent

`tuna-crash-agent` (`share/systemd/user/tuna-crash-agent.service`, wanted by
`tuna-session.target`) is a separate session process. While no agent is
chosen it only watches the setting. Once one is, it runs

```sh
journalctl --follow --lines=0 --output=json \
    MESSAGE_ID=fc2e22bc6ee647b6b90729ab34a250b1 COREDUMP_UID=<your uid>
```

and, for each new systemd-coredump entry of one of your processes, shows a
notification "*app* crashed" with a **Diagnose with *Agent*** button. Each
executable is offered at most once every 10 minutes, and at most 3 crashes
a minute in all, so a crash loop does not flood the screen. Clearing the
setting stops `journalctl` and forgets pending offers.

Pressing the button:

1. writes a brief to `$XDG_RUNTIME_DIR/tuna-crash/<time>-<pid>.md` (the
   directory `0700`, the file `0600`, both gone at logout) holding the
   executable, signal, unit, package and version (from the ELF package note,
   else `rpm -qf`, `pacman -Qo` or `dpkg -S`), the Tuna Desktop version,
   `coredumpctl info` and the last 200 journal lines of the crashed unit up
   to the crash. It never copies the core file;
2. opens the agent with the prompt "Diagnose this crash. The brief is at
   *path*. Explain the likely cause, check for an existing upstream bug
   report, and draft one, but ask me before filing anything.": a CLI in a
   terminal (in a `systemd-run --user --scope` of its own, so restarting the
   service never closes it), Agents with `--prompt`. An app that cannot take
   a prompt is opened and the prompt copied with `wl-copy` (wl-clipboard),
   the service having no window of its own; the notification that follows
   carries the prompt too, so it can be copied by hand without
   wl-clipboard.

The brief can hold paths, window titles or other text the crashed app
logged; it stays on your machine until the agent you chose reads it.

The service needs systemd-coredump, and your coredump entries readable from
your session (`coredumpctl list` shows them without `sudo`). It talks to
`org.freedesktop.Notifications` directly and only acts on an action from
the server that showed the notification.

## Not yet

- A nested or VM proof that presses the shortcut and drives a coredump
  through the notification; the ledger row `P-EX-DEFAULT-AGENT` cites unit tests
  only.
- A Settings page to choose the agent; `gsettings` or an image's dconf
  defaults set it today.
