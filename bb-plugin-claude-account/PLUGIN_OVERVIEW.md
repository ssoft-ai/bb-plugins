Choose the Claude Code account each thread on the bb server's machine runs under, among
the account folders of claude-accounts.

## What you get

- An **Account** entry in the thread menu of a Claude Code thread on the bb server's
  machine: your accounts and "default".
- A row under the thread header that names the thread's account.

## How it works

The plugin lists the folders `~/.claude-<name>` of the bb server's home that hold
`claude-accounts.json`. For a thread with a chosen account it sets `CLAUDE_CONFIG_DIR` to
that folder from the next turn, so Claude Code uses that account's login and settings. A
thread without a choice runs as bb runs it without the plugin. Nothing leaves the machine.
