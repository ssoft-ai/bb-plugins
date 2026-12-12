# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Each plugin is versioned on its own: an entry names the plugin it changes, and a release
heading names the plugin and its version, `## [<name> X.Y.Z] - YYYY-MM-DD`, tagged
`bb-plugin-<name>/vX.Y.Z`. A release moves under its heading only the entries naming that
plugin.

## [Unreleased]

### Added

- `claude-account`: an Account entry in the thread menu of a Claude Code thread on the bb
  server's machine runs the thread under a claude-accounts account from its next turn, and
  a row under the thread header names the thread's account.
