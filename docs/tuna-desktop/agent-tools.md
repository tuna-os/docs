---
sidebar_position: 10
title: "Coding-agent skill and MCP server"
---

Tuna Desktop ships two things that let a coding agent (Claude Code, Codex,
Gemini CLI, OpenCode and others) configure the desktop on the user's
behalf without hand-editing configuration (#1914, epic #1916):

- **The `tuna-desktop` Agent Skill**, a `SKILL.md` in the
  [Agent Skills](https://agentskills.io) format, installed at
  `/usr/share/tuna-desktop/agent-skill/tuna-desktop/`
  (source: `share/tuna-desktop/agent-skill/tuna-desktop/SKILL.md`). It
  tells an agent what Tuna Desktop is, which settings it honours
  ([settings map](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-map.md)), how extensions are switched, where
  the logs are and how to take a screenshot through the portal, and sets
  the rules: propose a change and wait for the user's confirmation, prefer
  the MCP tools, never edit dconf databases directly.
- **`tuna-mcp`**, a Model Context Protocol server on stdin/stdout
  (`crates/mcp`). Its tools are typed and allowlisted, so an agent cannot
  write a key Tuna does not document or a value the schema does not allow.

Neither is turned on by installing Tuna Desktop. Nothing is added to any
agent's configuration; each user registers them with the agent they use,
as below. Like every AI feature in TunaOS, this is opt-in.

Neither can click, type or see the screen. To drive a separate, headless
desktop for testing, see [agent testing](https://github.com/tuna-os/tuna-desktop/blob/main/docs/agent-testing.md).

## Registering the MCP server

`tuna-mcp` takes no arguments and opens no socket: the agent starts it
as a child process and speaks to it over its standard input and output.

Claude Code:

```sh
claude mcp add tuna -- tuna-mcp
```

Codex (`~/.codex/config.toml`, or `codex mcp add tuna -- tuna-mcp`):

```toml
[mcp_servers.tuna]
command = "tuna-mcp"
```

Gemini CLI (`~/.gemini/settings.json`) and other agents that take a JSON
`mcpServers` map:

```json
{ "mcpServers": { "tuna": { "command": "tuna-mcp" } } }
```

To remove it: `claude mcp remove tuna`, or delete the entry.

## Linking the skill

Link the installed directory into the agent's skills directory, so
package updates reach it:

```sh
# Claude Code
mkdir -p ~/.claude/skills
ln -s /usr/share/tuna-desktop/agent-skill/tuna-desktop ~/.claude/skills/tuna-desktop

# Codex and other agents that read the shared Agent Skills directory
mkdir -p ~/.agents/skills
ln -s /usr/share/tuna-desktop/agent-skill/tuna-desktop ~/.agents/skills/tuna-desktop
```

Use the skills directory your agent's documentation names if it differs
(Codex also reads `$CODEX_HOME/skills`). The skill works without the MCP
server: it then tells the agent to use `gsettings`, which still validates
types, and to record the old value first.

## Tools

| Tool | Writes | What it does |
|---|---|---|
| `list_settings` | no | Without `schema`: the accepted schemas and whether each is installed. With `schema`: every key's type, value, default, allowed values and whether it can be written |
| `get_setting` | no | One key, as above |
| `set_setting` | yes | Set `schema` `key` to `value` (GVariant text as `gsettings set` takes it, or a JSON boolean, number, string array or string map) |
| `reset_setting` | yes | Reset a key to the schema default |
| `list_extensions` | no | Installed Tuna extensions ([extensions](https://github.com/tuna-os/tuna-desktop/blob/main/docs/extensions.md)): id, name, origin, enabled, declared capabilities, invalid manifests |
| `set_extension_enabled` | yes | Add or remove one installed id in `org.tuna.shell.extensions enabled-extensions`, the key the shell and the Extensions app use; returns the capabilities enabling it grants |
| `shell_status` | no | `tuna-mcp` and compositor versions, session type and desktop, the user's `tuna-*` processes, and the `tuna-*`, `org.gnome.SettingsDaemon.*` and `xdg-desktop-portal*` user units |
| `recent_logs` | no | This boot's journal: without `unit`, the `tuna-*` lines under the user's UID (as [troubleshooting](https://github.com/tuna-os/tuna-desktop/blob/main/docs/troubleshooting.md#the-login-returns-to-the-login-screen) reads them); with `unit`, that user unit. `lines` is 1 to 500, default 100 |

Every write answers with `old_value`, `new_value` and an `undo` object
(`{"tool": "set_setting" | "reset_setting" | "set_extension_enabled",
"arguments": {...}}`) that restores the previous state: `reset_setting`
when the key was at its default, otherwise `set_setting` with the old
value. The server's `instructions` and each write tool's description ask
the agent to confirm with the user first; the agent's own permission
prompt for MCP tools is the second gate.

### What the tools refuse

- **Schemas outside the allowlist**, for reading and writing:
  `allowlist::SETTINGS_SCHEMAS` in `crates/mcp/src/allowlist.rs` is the
  `org.tuna.shell.*` and GNOME schemas the [settings map](https://github.com/tuna-os/tuna-desktop/blob/main/docs/settings-map.md)
  documents, and a unit test fails when the two disagree. Notably
  `org.tuna.shell.extensions` is not in it: enabling extensions goes
  through `set_extension_enabled` only, and `revoked-capabilities` and
  `disable-user-extensions` (the user's security controls) are not
  writable at all. `org.tuna.shell.screenshot` is not in it either:
  whether apps may ask for a screen capture is the user's choice.
  Relocatable schemas are refused.
- **Lock screen and idle settings** (`org.gnome.desktop.screensaver`,
  `org.gnome.desktop.session`): readable, never writable
  (`allowlist::READ_ONLY_SCHEMAS`). An agent must not be able to turn off
  screen locking; the user changes these in Settings.
- **Bookkeeping keys** inside allowed schemas (`migrated` flags, lists the
  shell writes for itself, command history): readable, not writable.
- **`org.tuna.shell.strip scripting`**, which lets programs drive the
  scrolling layout over D-Bus: readable, not writable; the user turns it on.
- **Values of the wrong type or out of range**: the value is parsed as a
  GVariant of the key's type and checked with the schema's range, enum or
  flags (`g_settings_schema_key_range_check`); the error lists what is
  allowed.
- **Keys the administrator locked** (dconf lockdown, `is_writable`).
- **Extension ids that are not installed** with a valid manifest.
- **Units outside the session**: `recent_logs` accepts user units starting
  with `tuna-`, `org.gnome.SettingsDaemon.`, `gnome-session`,
  `xdg-desktop-portal`, `xdg-permission-store`, `pipewire`, `wireplumber`
  or `at-spi-dbus-bus`, and runs `journalctl` without a shell.

All writes go through GSettings (never `dconf` or the database file), so
the running shell and compositor see them through their usual change
notifications, and GNOME Settings shows the same values.

## Why no MCP SDK

The server implements the protocol's stdio transport itself on
`serde_json`: newline-delimited JSON-RPC 2.0 with `initialize`, `ping`,
`tools/list`, `tools/call` and client notifications, revisions
2024-11-05 through 2025-11-25. The Rust SDK (`rmcp`) was considered: the
workspace has no `deny.toml` that forbids it, but `rmcp`'s stdio server
runs on a tokio runtime, which the workspace keeps out (see
`crates/identityd/Cargo.toml`), and it adds about 17 crates (schemars,
chrono, darling, futures) for the five methods a tools-only server
answers. The hand-written loop is about 150 lines, synchronous (GIO's
`GSettings` is not `Send`) and tested end to end. Revisit if the server
needs resources, prompts or the HTTP transport.

## Tests

`cargo test -p tuna-mcp` runs against Tuna's real schema, compiled with
`glib-compile-schemas`, and GSettings' memory backend, so it never
touches the user's settings:

- `allowlist` tests: the allowlist and the settings map agree; extension
  and lockdown schemas are refused.
- `writes_to_schemas_outside_the_allowlist_are_refused`,
  `values_are_checked_against_the_key_type_and_range`,
  `set_setting_writes_an_allowed_key_and_returns_the_undo`,
  `extensions_are_switched_through_enabled_extensions`.
- `jsonrpc_handshake_list_and_call_round_trip_over_a_pipe`: initialize,
  the initialized notification, `tools/list` and `tools/call` over an
  in-memory pipe, and the error codes for bad JSON, unknown methods and
  unknown tools.
- `crates/mcp/tests/stdio.rs`: the built `tuna-mcp` binary serves a client session
  on its real stdin and stdout.

The crate's layering rule (`agent-tools` in `.crate-boundaries.toml`)
keeps it to GIO and the extension API: no Wayland, toolkit, D-Bus stack
or shell-control wire.
