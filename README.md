# bb-plugins

Plugins for [bb](https://github.com/get-bb/bb), an environment that runs several coding
agents at once.

## Problem

bb starts every Claude Code thread of a project in one config folder: `~/.claude`, or the
folder the `CLAUDE_CONFIG_DIR` variable of the machine or the project names. A user with
several Claude Code accounts, each in a folder of its own `~/.claude-<name>`, cannot
choose the account a thread runs under. The built-in Account Pooler switches accounts by
quota with logins of its own; no account can be chosen for a thread.

## Plugins

| Plugin | Does | State |
|---|---|---|
| `bb-plugin-claude-account` | runs a Claude Code thread on the bb server's machine under the account chosen for it among the account folders of claude-accounts | in development |

## Requirements

bb 0.52 or later. Each plugin pins `@get-bb/plugin-sdk` to the SDK of the bb it is built
against.

## Documentation

| Document | Holds |
|---|---|
| `docs/adr/` | the architecture decisions |
| `docs/spec/<name>.md` | the behaviour of each plugin and its acceptance criteria |
| `CONTRIBUTING.md` | how a change reaches `main` |
| `AGENTS.md` | the repository layout and conventions for a coding agent |
| `CHANGELOG.md` | the changes of each release |

## License

MIT, see `LICENSE.md`.
