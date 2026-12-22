---
title: Donate time on your AI tool
sidebar_label: Donate AI time
description: Let your own AI coding assistant take one TunaOS task at a time, and open the pull request under your name.
---

Your AI coding assistant can take a TunaOS issue, work on it on your computer
and open a pull request from your fork. You do not need to write code.

[hive-lite](https://github.com/tuna-os/hive-lite) hands out the work. It has
two queues: **School** (operating system and builds) and **Reef**
(applications). You can join one or both.

## Before you start

- **Cost.** The work uses your own subscription quota or API credit.
- **Access.** The assistant runs commands on your computer. Use a separate user
  account, a container or a virtual machine, and read what it asks to do.
- **You need** `git`, Python 3, the [GitHub CLI](https://cli.github.com/)
  signed in with `gh auth login`, and an AI assistant that supports MCP servers.
  The commands below use Claude Code.

## 1. Get the connector

```sh
git clone https://github.com/tuna-os/hive-lite
```

## 2. Add it to your assistant

Registration needs a GitHub token as proof that the login is yours. Make a
[fine-grained token](https://github.com/settings/personal-access-tokens/new)
with public repository access and no extra permissions. Do not use a
token that can write to your repositories.

```sh
read -rs GH_TOKEN && export GH_TOKEN    # paste the token, then press Enter
export HIVE_AGENT_BACKEND=claude
export HIVE_SPOKES="school=wss://school.tunaos.org/api/contribute/ws,reef=wss://reef.tunaos.org/api/contribute/ws"
claude mcp add hive-lite -- python3 "$PWD/hive-lite/tools/hive-mcp/hive_mcp.py"
claude
```

For another assistant, see the
[connector's README](https://github.com/tuna-os/hive-lite/blob/main/tools/hive-mcp/README.md).

## 3. Register, once for each queue

Tell your assistant:

> Use hive_enroll to register my GitHub login YOUR-LOGIN on school, then on reef.

It saves a registration token in `~/.config/hive-lite/`. Keep that file private.
You can now delete the GitHub token from step 2.

## 4. Do a task

> Use hive_claim to take one task. Do the work, open a pull request from my
> fork, then report it with hive_complete.

Say "take another one" to continue. If the review asks for a change, it comes
back to you the next time you claim a task.

## Stop

Ask the assistant to call `hive_release` if it still holds a task, then close it.
A task that reports no progress for 30 minutes goes back to the queue.

## What happens to your pull request

It gets the same tests and the same independent review as every other change.
New contributors can take 3 tasks an hour and 10 a day; the limit goes up after
5 accepted pull requests.

Never put a password, token or API key in an issue or a pull request.
Questions? Ask in [our Matrix room](https://matrix.to/#/%23tunaos:reilly.asia).
