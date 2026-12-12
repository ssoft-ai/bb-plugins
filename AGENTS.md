# AGENTS.md - bb-plugins

Plugins for bb, one per folder `bb-plugin-<name>`. The problem: `README.md`; the problem of
each plugin: the Goal of `docs/spec/<name>.md`.

## Repository Layout

```
bb-plugin-<name>/       One plugin: package.json manifest, server.ts, app.tsx, skills/, and
                        tests beside the code, Vitest with @get-bb/plugin-sdk/testing
docs/adr/               Architecture decision records, NNNN-<title>.md
docs/spec/<name>.md     The goal and behaviour of a plugin; the contract its tests check
CHANGELOG.md            Keep a Changelog
```

## Conventions

- `docs/spec/<name>.md` is the contract. A change of behaviour changes the spec, the
  plugin and its tests in the same pull request.
- A plugin's `package.json` sets `engines.bb` to the bb versions it is built and checked
  against.
- A decision that is expensive to reverse gets a record in `docs/adr/` before the code
  implementing it is offered.
- Issues, branches, commits and pull requests: `CONTRIBUTING.md`. `main` takes changes only
  through a pull request merged with a merge commit; an agent merges only on an explicit
  instruction naming that pull request.
- Every user-visible change gets a line under `[Unreleased]` in `CHANGELOG.md`.
- A plugin builds with `npm ci`, then `bb plugin build`, run in its folder; there
  `bb plugin types --check` checks the SDK pin, `npx tsc --noEmit` the types, and `npm test`
  runs the tests. After a bb update, `bb plugin types`, then `npm install`, run in every
  plugin folder, repin the SDK; `package.json` and `package-lock.json` are committed with
  it.
- Never install, reload, enable or configure a plugin in the user's running bb without an
  explicit instruction: the user's bb is not a test bench.
- Never write to the user's real home folder while developing: point `HOME` or
  `USERPROFILE` at a temporary folder.
