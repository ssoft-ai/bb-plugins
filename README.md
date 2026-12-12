# bb-plugins

Plugins for [bb](https://github.com/get-bb/bb), an environment that runs several coding
agents at once.

## Problem

bb ships the behaviour its maintainers chose for all of its users. A user whose way of
working needs a behaviour bb lacks either does without it or keeps a fork of bb, into
which every bb release has to be merged. Each plugin here adds one such behaviour without
a fork; the problem it solves is stated in the Goal of its specification,
`docs/spec/<name>.md`.

## Plugins

| Plugin | Does | State |
|---|---|---|
| `bb-plugin-claude-account` | runs a Claude Code thread on the bb server's machine under the account chosen for it among the account folders of claude-accounts | in development |

## Requirements

Each plugin names the bb it needs in `engines.bb` of its `package.json`, and pins
`@get-bb/plugin-sdk` to the SDK of the bb it is built against.

## Documentation

| Document | Holds |
|---|---|
| `docs/adr/` | the architecture decisions |
| `docs/spec/<name>.md` | the goal of each plugin, its behaviour and its acceptance criteria |
| `CONTRIBUTING.md` | how a change reaches `main` |
| `AGENTS.md` | the repository layout and conventions for a coding agent |
| `CHANGELOG.md` | the changes of each release |

## License

MIT, see `LICENSE.md`.
