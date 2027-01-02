---
sidebar_position: 9
title: "Driving the desktop from an agent or a script"
---

`scripts/tuna-agent` starts a private, headless Tuna Desktop and drives it the
way Playwright drives a browser: read the screen as text, act on what you read,
check the result. Use it to reproduce a bug, check a change end to end, or take
screenshots, without a VM and without touching your own session.

It is a development tool in this repository. To let an agent change the settings
of the desktop you are using, see [agent tools](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-tools.md) (`tuna-mcp`).

## Start here

```sh
just build                                  # or: just build --release (smoother)
scripts/tuna-agent start                    # ready in about 3 s
scripts/tuna-agent open gnome-calculator
scripts/tuna-agent snapshot
scripts/tuna-agent click button:7
scripts/tuna-agent screenshot calculator.png
scripts/tuna-agent logs --problems          # panics, criticals, shell restarts
scripts/tuna-agent stop
```

It needs `xvfb xdotool scrot dbus at-spi2-core python3-gi` and Tuna's
[build prerequisites](https://github.com/tuna-os/tuna-desktop/blob/main/docs/development.md#prerequisites). `just dev-box` builds a
container that has them.

A snapshot lists every visible control with its role, name, state and a
reference:

```text
screen 1280x800, workspace 0, focused: org.gnome.Calculator
tuna-shell-gtk:
  - window "Top Bar" [ref=e1] at 0,0 1280x32
    - toggle button "Activities" [ref=e2]
gnome-calculator:
  - window "Calculator" [ref=e7] [active] at 460,108 360x616
    - text box [ref=e13] [focused] : "42"
```

## Choose the shell, pool sessions, reach another machine

`start --shell runa` runs `runa-tuna` instead of `tuna-shell-gtk` (found in
`--bin-dir`, `runa/target/{debug,release}` or `RUNA_TARGET_DIR`). `list` shows
each session's shell, size and uptime. `start` and `env` print the variables
(`WAYLAND_DISPLAY`, `DISPLAY`, the buses) that attach another tool to a session;
use `--name` to run several side by side.

`--host USER@HOST` (or `TUNA_AGENT_HOST`) runs any command, `mcp` included, on
that machine over one persistent ssh connection, in its checkout at the same path
(`TUNA_AGENT_REMOTE_ROOT` changes it). `TUNA_AGENT_REMOTE_PREFIX` wraps the
command, e.g. `distrobox enter tuna-build --`. Screenshots are copied back.
Key-based ssh login must work without a prompt.

## Introspect

| Command | Shows |
|---|---|
| `state [--json]` | The compositor's view: windows, workspaces, layers, focus, and open surfaces (overview, app grid, quick settings, calendar, lock) |
| `snapshot --json`, `--diff`, `--app NAME`, `--depth N` | The UI tree as data, only what changed since the last snapshot, or a shorter tree |
| `settings [SCHEMA] [--all]` | GSettings that differ from their defaults |
| `dbus watch [--for SECS] [FILTER]` | Session bus messages; FILTER is a match rule (`interface=org.freedesktop.Notifications`) or text a message holds |
| `logs --follow [SECS]`, `--since 30s` | New log lines as they arrive; the lines after the last action before that time |
| `open-surface NAME`, `close-surface` | NAME is overview, app-grid, quick-settings, calendar, notifications or lock. Opens by the real shortcut or top-bar button; closes with Escape. A lock screen needs its password |

Each is an MCP tool of the same name (`desktop_state`, `desktop_dbus_watch`, ...).

## Steer and verify

- `expect TARGET [--state checked] [--text ...]` asserts. On failure it exits 1 and prints what it saw
  plus a fresh snapshot excerpt. `--state !checked` means not checked.
- `trace start PATH` ... `trace stop` records every action into PATH: `actions.jsonl`, a screenshot and a
  UI diff per step, and `index.html` to replay it.
- `fixture KIND [VALUE]` seeds a bad condition (the 10WH hunt uses these):

| Fixture | Does |
|---|---|
| `notifications N`, `windows N` | Post N notifications, open N windows |
| `apps N`, `accounts N` | Add N launchers, N fake mail accounts (seed before opening the page) |
| `cpu PERCENT` / `cpu off` | Caps the session's processes with a systemd transient scope (`CPUQuota`); needs a reachable systemd user manager |
| `network slow\|drop\|offline\|reset [--latency MS] [--rate KIB]` | Starts a local throttling proxy and sets `HTTP_PROXY` and friends for apps started afterwards |

Each is an MCP tool (`desktop_expect`, `desktop_trace`, `desktop_fixture`).

## Targets

| Target | Means |
|---|---|
| `e13` | That node in the last snapshot. Stale after the UI changes; take a new one |
| `id:system`, `id:dark` | By accessible ID, matched whole. Shown as `[id=…]` in a snapshot; see [below](#prefer-ids-in-tests) |
| `button:Settings`, `Dark Style` | By name, optionally with a role. An exact name wins over a partial one. Several matches are refused and listed; add the role or `--app` |
| `w3` | A window preview in the open overview |
| `640,400` | A screen pixel, as in a screenshot (also at `--scale` other than 1) |

### Prefer IDs in tests

A label changes with the wording and with the user's language; an accessible ID does not. Use `id:` in new
UI tests, and move an existing test over when you touch it. `runa/accessible` is the example: CI runs it in
German.

A Runa element's `.key()` is its ID (AT-SPI's `AccessibleId`), so give a control a test needs a key that
names what it does, not its place in a list. `snapshot --json` has it as `id`. The GTK shell takes fixes
only and sets no IDs of its own, so a test that runs against both shells still targets labels.

Actions wait up to 10 s for their target (`--timeout`) and return once the
compositor stops drawing. `click`, `hover`, `drag` and `scroll` move the real
pointer and `key` and `type` send real key events, so grabs, focus and shortcuts
behave as they do for a person. When a control cannot be aimed at, `click` uses
its accessibility action and says so; `--pointer` makes that an error.
`fill` sets text through accessibility and reads it back.

`scripts/tuna-agent --help` lists every command. `run` executes anything inside
the session: `scripts/tuna-agent run gsettings get org.gnome.desktop.interface color-scheme`.

## From a coding agent, over MCP

The same actions as MCP tools (`desktop_start`, `desktop_snapshot`,
`desktop_click`, …), with screenshots returned as images. From the checkout:

```sh
claude mcp add tuna-desktop-test -- "$PWD/scripts/tuna-agent" mcp
codex mcp add tuna-desktop-test -- "$PWD/scripts/tuna-agent" mcp
```

Nothing is registered for you. An agent without MCP can use the commands above;
`.agents/skills/tuna-agent/SKILL.md` tells it how.

## From Python

```python
import sys
sys.path.insert(0, "scripts/lib")
from tuna_agent import Desktop

with Desktop.launch(name="demo") as desktop:
    desktop.get_by_role("button", "System", app="tuna-shell").click()
    dark = desktop.get_by_role("toggle button", "Dark Style")
    dark.click()
    assert {"checked", "pressed"} & dark.states()
    desktop.screenshot("dark.png")
    print(desktop.logs(problems=True))
```

`scripts/tuna-agent-proof` is a complete example.

## With Playwright

Playwright drives pages; `tuna_agent` drives the desktop around them (tiling,
portals, notifications, the lock screen). Give Playwright the session's
environment and let Chromium use Wayland:

```python
from playwright.sync_api import sync_playwright

with Desktop.launch(name="web") as desktop, sync_playwright() as p:
    env = {k: v for k, v in desktop.session.env.items() if k != "DISPLAY"}
    browser = p.chromium.launch(headless=False, env=env, args=[
        "--ozone-platform=wayland", "--force-renderer-accessibility"])
    page = browser.new_page()
    page.set_content("<input type=file>")
    desktop.key("super+Left")                     # tile the browser
    page.locator("input[type=file]").click()      # opens the portal's file chooser
    print(desktop.snapshot())
```

This needs a Python that has both Playwright and the system's PyGObject, such as
a venv made with `--system-site-packages`. To attach a Playwright or Playwright
MCP that is already running, start Chromium with `--remote-debugging-port` and
connect to it over CDP.

## What is isolated

Each session has its own X server, Wayland socket, session and accessibility
buses, runtime directory, home and settings, so several run side by side
(`--name`, or `TUNA_AGENT_SESSION`). It never sends input to your desktop.
It is not a sandbox: apps and `run` commands have your user's rights, files and
network. A [sandbox for them](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-screens.md) exists and is not wired in yet.

A session's files are in `~/.local/state/tuna-agent/<name>/` (`TUNA_AGENT_HOME`
moves them): `state.json` is the compositor's own account of windows, layers and
focus, `session.log` and `apps.log` hold the output, and `actions.jsonl` lists
what was done. The next `start` with that name deletes them.

## Limits

- No system bus, logind or PAM: network, Bluetooth, power, GNOME Settings and
  unlocking need the [VM lanes](https://github.com/tuna-os/tuna-desktop/blob/main/docs/testing.md).
- Rendering is in software; do not measure performance here.
- `type` is a US keyboard, ASCII only. Use `fill` for other text.
- GTK reports widget positions without CSS padding
  ([report](https://github.com/tuna-os/tuna-desktop/blob/main/docs/upstream-reports/gtk-atspi-extents-ignore-padding.md)). The tool
  allows for it; if a click misses, take a screenshot and click a point.
- An app that publishes no accessibility tree can only be used by point.

## Tests

`scripts/tests/test_tuna_agent.py` needs no display. `just proof agent-proof`
runs the live session that the `desktop-proofs` job runs, after
`just build` (gates `G-AGENT-*`, ledger row P-EX-AGENT).
