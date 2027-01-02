---
sidebar_position: 1
sidebar_label: "TunaOS Agents"
title: "TunaOS Agents"
hide_title: true

status: unknown
source_repo: https://github.com/tuna-os/agents
---

TunaOS's AI assistant (`org.tunaos.Agents`), a GTK 4 and libadwaita app.

![A chat with the agent](https://raw.githubusercontent.com/tuna-os/agents/main/docs/screenshots/chat.png)

It does three things:

- **Chat**: talk to your agent in a native window. Replies stream with Markdown, tool calls show collapsed with their status, Escape stops a reply, the model is picked from the header, and saved chats are listed in the sidebar to resume. The chat is Oh My Pi (`omp --mode rpc`) on the host, which asks before any tool writes or runs something; each question is a dialog, and closing it is a no ([ADR 1](https://github.com/tuna-os/agents/blob/main/docs/adr/0001-host-omp.md)). `agents --prompt "<text>"` opens a new chat with the prompt ready to send, in the running window if there is one; `--new-window` opens another.
- **Accounts**: sign in to the model providers you use (Anthropic, OpenAI, Google, OpenRouter and about a hundred more) and sign out of them. Sign-in goes through Oh My Pi (`omp`), so the credentials are the ones `omp` in the terminal uses.
- **Default Agent**: choose which agent the desktop opens when you ask for help: Agents (recommended), the Claude, ChatGPT/Codex or Antigravity apps, or a command-line agent found on your `PATH`. The default is None, and with None every agent feature stays off. On Tuna Desktop the choice is `org.tuna.shell default-agent`; elsewhere it is this app's own `org.tunaos.Agents default-agent`.

## Requirements

- `omp` 19.6 or later on the host, on `PATH` or in `~/.local/bin`.
- GTK 4.14 and libadwaita 1.5 or later (the Flatpak uses the GNOME 51 runtime).

## Running

```sh
just run                 # the main window
just run --setup         # first-run setup: default agent, then sign-in
just run --prompt "hi"   # how the desktop opens Agents on a prompt
```

Without GTK headers on the host, prefix any recipe with `just sdk` to run it inside the GNOME 51 SDK.

## Flatpak

```sh
just flatpak
flatpak run org.tunaos.Agents
```

The Flatpak runs the host's `omp` through `flatpak-spawn --host`; see [packaging/flatpak/README.md](https://github.com/tuna-os/agents/blob/main/packaging/flatpak/README.md) for why and for every permission.

## License

GPL-3.0-only.
