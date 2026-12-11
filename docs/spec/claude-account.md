# Specification: bb-plugin-claude-account

## Goal

As a person holding several Claude Code accounts in the folders of claude-accounts, I want
to choose the account each bb thread runs under, so that a thread continues under another
account when one reaches its usage limit, and threads of several accounts run at once.
bb runs every Claude Code thread of a project in one config folder, `~/.claude` or the one
`CLAUDE_CONFIG_DIR` names in bb's variables, and its Account Pooler switches accounts by
quota with logins of its own: neither lets the user choose the account of a thread.

The decisions behind it: [ADR-0002](../adr/0002-a-plugin-sets-the-claude-config-folder-of-each-thread.md)
and [ADR-0003](../adr/0003-accounts-are-the-account-folders-of-claude-accounts.md).

## Terms

| Term | Meaning |
|---|---|
| account | a folder `~/.claude-<name>` of the bb server's home holding `claude-accounts.json`, with `<name>` an account name |
| account name | lowercase letters, digits, `_` and `-`, starting with a letter or a digit, as claude-accounts names an account |
| default account | the account bb's global variable `CLAUDE_CONFIG_DIR` names, set by the user; where none is set, Claude Code runs in `~/.claude`, which is no account (ADR-0002) |
| thread choice | the account name chosen for one thread, kept in the thread's plugin metadata |
| own machine | the machine bb names `primaryHostId`, where the bb server runs; none where bb names no primary host |

## Accounts

The plugin lists the accounts each time it needs them, sorted by name.

## Choosing an Account

The user picks an account, or "default" to clear the thread choice, in the thread menu of
a `claude-code` thread on the own machine. The default account is set as a global
variable in bb's settings, not in the plugin.

bb copies none of the source thread's plugin metadata into a fork, so a forked thread, like
a new one, starts with no thread choice, under the default account, unless the request
creating it passes one.

## Environment Given to Claude Code

| Thread | The plugin contributes |
|---|---|
| `claude-code` on the own machine, thread choice naming a listed account | `CLAUDE_CONFIG_DIR` set to the absolute path of that account's folder |
| any other: no thread choice, a choice naming no listed account, another machine, no own machine, another provider, a request serving no thread | nothing; bb's variables apply |

## Display

| Thread | Thread header | Thread menu |
|---|---|---|
| `claude-code` on the own machine, thread choice naming a listed account | the account name | the accounts and "default", the thread choice marked |
| `claude-code` on the own machine, thread choice naming no listed account | the name, marked missing | the accounts and "default", none marked |
| `claude-code` on the own machine, no thread choice | "default" | the accounts and "default", "default" marked |
| another machine, no own machine, another provider | nothing | no entry |

## Acceptance Criteria

Each criterion is observed through bb's testing kits: `@get-bb/plugin-sdk/testing` for the
variables the plugin's resolver returns, `@get-bb/plugin-sdk/testing/app` for what the
plugin renders. A thread is a `claude-code` thread on the own machine unless a criterion
says otherwise.

- **ACCT-1.** Given folders `.claude-cmt` holding `claude-accounts.json` and `.claude-lab`
  holding none, when the accounts are listed, then `cmt` is listed and `lab` is not.
- **ACCT-2.** Given a folder `.claude-Bad` holding `claude-accounts.json`, when the accounts
  are listed, then `Bad` is not listed.
- **ACCT-3.** Given accounts `oxa`, `and` and `cmt`, when the accounts are listed, then they
  come in the order `and`, `cmt`, `oxa`.
- **ACCT-4.** Given a thread choice `cmt`, when bb starts a turn of the thread, then the
  plugin contributes `CLAUDE_CONFIG_DIR` set to the absolute path of `~/.claude-cmt`.
- **ACCT-5.** Given the case below, when bb resolves the environment, then the plugin
  contributes nothing:

  | Case |
  |---|
  | a thread with no thread choice |
  | a thread choice `../x` |
  | a thread choice whose folder was deleted |
  | a thread choice `cmt` on another machine |
  | a thread choice `cmt` while bb names no own machine |
  | a request serving no thread, such as listing the models |
  | a thread of another provider |

- **ACCT-6.** Given a thread choice `cmt`, when the user picks `and` in the thread menu,
  then the plugin contributes `CLAUDE_CONFIG_DIR` set to the absolute path of
  `~/.claude-and` for the thread's next turn.
- **ACCT-7.** Given a thread choice `cmt`, when the user picks "default" in the thread
  menu, then the plugin contributes nothing for the thread.
- **ACCT-8.** Given the thread of each row of the Display table, when the thread header and
  the thread menu are shown, then they show what that row states.

## Out of Scope

- macOS, which claude-accounts does not support.
- Threads on a machine other than the own machine.
- Switching a thread between accounts of different claude-accounts groups, the default
  account included (ADR-0002).
- A project setting `CLAUDE_CONFIG_DIR`: its threads without a usable thread choice run
  under that folder while the header shows "default" (ADR-0002).
- Introducing the accounts to each other: claude-accounts `sync` does it when an account
  starts through its launcher.
