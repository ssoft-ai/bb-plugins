# ADR-0002: A plugin sets the Claude config folder of each thread

## Context

bb runs Claude Code through its Claude Code provider, which starts `claude` with the
environment of the thread: bb's global variables, then the project's variables, then what
plugins contribute. Claude Code reads its login and state from the folder
`CLAUDE_CONFIG_DIR` names, `~/.claude` and `~/.claude.json` by default. An account is
therefore a config folder.

Requirements:
- the account is chosen per thread, and several accounts run at once;
- the accounts are the user's existing config folders, with their existing logins;
- bb itself stays unmodified.

## Decision

The default account is bb's own global variable: the user sets `CLAUDE_CONFIG_DIR` as a
global variable of bb to the folder of an account (ADR-0003), and sets it in no project.
It serves every thread without a choice and every request serving no thread.

The plugin `bb-plugin-claude-account` changes the account of one thread only. It registers
an environment resolver for the provider `claude-code` with
`bb.providers.experimental_contributeEnv`. For a thread running on the bb server's own
machine, bb's primary host, whose plugin metadata names a listed account (ADR-0003), the
resolver returns `CLAUDE_CONFIG_DIR` set to that account's folder. In every other case it
returns nothing, and bb's variables apply.

The thread's plugin metadata keeps the choice as an account name, never as a path: any API
client, another plugin or the thread's own agent can write that metadata, so the resolver
accepts only a name the list of accounts holds.

## Alternatives Considered

| Alternative | Rejected because |
|---|---|
| The built-in Account Pooler | it switches accounts by quota with logins of its own; no account can be chosen for a thread, and Remote Control and claude.ai connectors are off in its threads |
| `CLAUDE_CONFIG_DIR` in bb's variables alone | one account per project at most; a thread cannot change it |
| Server and project defaults in the plugin settings | they repeat bb's global and project variables, and requests serving no thread, such as the usage and the skill picker, take no plugin contribution |
| A wrapper executable named by `BB_CLAUDE_CODE_EXECUTABLE`, reading the thread's account by `BB_THREAD_ID` | the choice reaches it only through the same resolver, a file, or a bb API call, and it is a second program to keep on each host that has to pass bb's version and installation probes |
| A fork of bb | every bb release, one to two weeks apart, has to be merged into it |

## Consequences

- Every request serving no thread, such as the model list, the login check, the usage and
  the skill picker, follows the default account, whichever account a thread runs under.
- Without the global variable, Claude Code runs in `~/.claude` and `~/.claude.json`, under
  no account of claude-accounts: without a login, or under a login made before
  claude-accounts, which claude-accounts leaves there.
- A thread whose chosen account is missing, or whose resolver throws or exceeds five
  seconds, runs under the default account.
- The thread's own agent, like any API client or plugin, can write the thread's plugin
  metadata and so move its next turn to any listed account; every listed account is the
  user's own.
- A thread switched to an account of another claude-accounts group, the default account
  included, finds neither its session, kept in the store of its first group, nor an
  introduction, and loses its conversation.
- bb starts `claude` without the claude-accounts launcher, so no `sync` runs before a
  turn: the accounts are introduced to each other only when each starts through its
  launcher.
- A global variable reaches every machine enrolled in bb, so Claude Code on another
  machine gets a path of the bb server's home, a folder that holds no login there; the
  plugin serves no thread on those machines.
- `experimental_contributeEnv` is experimental and may change with a bb release; the plugin
  is checked after every bb update.

Qualities traded: a per-thread choice without changing bb is bought with a dependency on
an experimental bb interface.

## Assumptions

The decision stops holding when one of these does:

- Claude Code reads every path from `CLAUDE_CONFIG_DIR`, `.claude.json` included.
- No project sets `CLAUDE_CONFIG_DIR`: bb passes a project's variables to the turns of its
  threads above the global ones, so in a project setting it every thread without a choice
  runs under that folder.
- A plugin contribution wins over bb's global and project variables
  (bb's `docs/configuration.md`, Machine environment), and global variables reach every
  command bb runs on a machine.
- bb calls the resolver for every start, resume, fork and turn of a thread
  (bb's `plugins/bb-guide/skills/bb-plugin-authoring/references/providers.md`), and
  restarts the Claude Code session before the next turn when its environment changed.
- No credential reaches `claude` besides the login of the folder: no
  `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN`, and no Account
  Pooler routing of Claude Code.
- Every account a thread switches to shares the store of the account the thread ran under,
  and has started through its claude-accounts launcher after the last `/login` of either
  account.
