# ADR-0003: Accounts are the account folders of claude-accounts

## Context

The plugin offers a list of accounts to choose from. The user keeps each Claude Code account
in a folder `~/.claude-<name>` that the claude-accounts script `claude-account.mjs` creates
over a shared store, and logs in there with `/login`. claude-accounts writes the record
`claude-accounts.json` into each account folder it creates, and into no other folder.

## Decision

The accounts are the folders `~/.claude-<name>` of the bb server's home holding
`claude-accounts.json`, with `<name>` an account name of claude-accounts. The plugin reads
them from disk each time it lists the accounts, and keeps no list of its own.

## Alternatives Considered

| Alternative | Rejected because |
|---|---|
| A list of accounts in the plugin settings | it repeats what the disk holds and goes stale when a folder is added or removed |
| Every folder `~/.claude-<name>` | it lists the stores and copies of config folders too |
| Folders whose `.claude.json` holds `oauthAccount` | parsing a file Claude Code rewrites, to hide an account whose missing login the thread shows on its first turn anyway |
| Logins held by the plugin | a second login of the same account, separate from the folder the user already logged in to |

## Consequences

- An account that the claude-accounts command `add` creates appears in the list without a
  restart of bb.
- An account not logged in, or whose login expired, is listed; a thread under it reports
  the missing login.
- Folders made by hand, without claude-accounts, are not listed.
- Accounts of every claude-accounts group are listed; switching a thread between groups is
  excluded by an assumption of ADR-0002, not by the list.

Qualities traded: a list read in one directory listing is bought with listing accounts
whose login is not checked.

## Assumptions

The decision stops holding when one of these does:

- claude-accounts names an account folder `.claude-<name>` and writes
  `claude-accounts.json` into it, and into no other folder.
- The bb server runs as the user whose home holds the account folders.
