# bb-plugin-claude-account

Runs a Claude Code thread of bb on the bb server's machine under the account chosen for it
among the account folders of claude-accounts. The behaviour and its acceptance criteria:
`docs/spec/claude-account.md`.

## Use

- The thread menu of a `claude-code` thread on the bb server's machine has an **Account**
  entry: the accounts and "default". The pick applies from the thread's next turn.
- A row under the thread header names the thread's account, "default", or a chosen account
  whose folder is gone, marked missing.
- "default" runs the thread as bb runs it without the plugin.

## Files

| File | Holds |
|---|---|
| `accounts.ts` | the listing of the account folders `~/.claude-<name>` |
| `server.ts` | the `CLAUDE_CONFIG_DIR` contribution and the RPC methods of the app |
| `app.tsx` | the thread menu entry and the thread header row |
| `realtime.ts` | the channel the server signals a changed choice on |

## Development

```
npm ci
bb plugin types --check
npx tsc --noEmit
npm test
bb plugin build
```
