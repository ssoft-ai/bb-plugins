# ADR-0001: One repository holds every bb plugin

## Context

The plugins of this repository share their rules of work, their SDK version and the bb
they are built against, and each adds one behaviour a user may want without the others.
bb installs a plugin from a folder, and from one plugin folder of a repository holding
several.

## Decision

One repository, `bb-plugins`, holds every plugin, each in a folder of its own
`bb-plugin-<name>` with its own manifest `package.json`. Decisions, specifications,
contribution rules and the changelog are kept once, at the root.

## Alternatives Considered

| Alternative | Rejected because |
|---|---|
| A repository per plugin | the rules, the decisions and the SDK pin repeat in every repository and drift apart |
| One plugin carrying every feature | its behaviours could not be installed, updated or switched off one without another |
| Plugins inside a fork of bb | every bb release has to be merged into a fork; bb loads plugins without one |

## Consequences

- A change touching two plugins reaches `main` in one pull request.
- Each plugin is installed on its own: `bb plugin install` with its folder.
- Each plugin is versioned on its own, with a tag prefix of its own,
  `bb-plugin-<name>/vX.Y.Z`; the one changelog names the plugin in every entry and every
  release heading.
- A bb update moves the SDK pin of every plugin at once; each plugin is rebuilt and checked.

Qualities traded: consistency of rules and decisions across plugins is bought with a
release process that names the plugin in every tag and changelog heading.

## Assumptions

The decision stops holding when one of these does:

- bb installs a plugin from a local folder, and one plugin of a repository holding several.
