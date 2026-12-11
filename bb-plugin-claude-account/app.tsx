import { useCallback, useEffect, useMemo, useState } from "react";
import {
  definePluginApp,
  experimental_THREAD_ACTION_GROUPS,
  experimental_showErrorToast,
  useRealtime,
  useRpc,
  type ExperimentalThreadHeaderRowProps,
} from "@get-bb/plugin-sdk/app";
import { CHOICE_CHANGED } from "./realtime";
import type { rpcContract } from "./server";

/** No account name holds a colon, so this id matches no account. */
const DEFAULT_CHOICE = ":default";

interface ThreadAccounts {
  accounts: readonly string[];
  /** The thread choice of each `claude-code` thread on the own machine. */
  choices: ReadonlyMap<string, string | null>;
  choose(threadId: string, account: string | null): void;
}

/** Null until the first answer. */
function useThreadAccounts(threadIds: readonly string[]): ThreadAccounts | null {
  const rpc = useRpc<typeof rpcContract>();
  const [answer, setAnswer] = useState<Omit<ThreadAccounts, "choose"> | null>(null);
  const key = threadIds.join("\n");
  const refetch = useCallback(() => {
    const ids = key === "" ? [] : key.split("\n");
    rpc.call("thread_accounts", { threadIds: ids }).then(
      ({ accounts, threads }) =>
        setAnswer({
          accounts,
          choices: new Map(threads.map(({ threadId, choice }) => [threadId, choice])),
        }),
      (error: unknown) => console.error("claude-account: reading the accounts failed", error),
    );
  }, [rpc, key]);
  useEffect(refetch, [refetch]);
  useRealtime(CHOICE_CHANGED, refetch);
  return useMemo(
    () =>
      answer && {
        ...answer,
        choose: (threadId: string, account: string | null) => {
          rpc.call("choose_account", { threadId, account }).catch((error: unknown) =>
            experimental_showErrorToast({
              error,
              fallbackMessage: "Choosing the account failed",
            }),
          );
        },
      },
    [answer, rpc],
  );
}

/** What the thread header shows for a thread choice. */
function choiceLabel(choice: string | null, accounts: readonly string[]): string {
  if (choice === null) return "default";
  return accounts.includes(choice) ? choice : `${choice} (missing)`;
}

function AccountHeaderRow({ threadId }: ExperimentalThreadHeaderRowProps) {
  const threadIds = useMemo(() => [threadId], [threadId]);
  const data = useThreadAccounts(threadIds);
  if (data === null || !data.choices.has(threadId)) return null;
  const choice = data.choices.get(threadId) ?? null;
  return (
    <div className="px-3 py-1 text-xs text-muted-foreground">
      Account: {choiceLabel(choice, data.accounts)}
    </div>
  );
}

export default definePluginApp((app) => {
  app.slots.experimental_threadHeaderRow({ id: "account", component: AccountHeaderRow });

  app.slots.experimental_threadAction<ThreadAccounts | null>({
    id: "account",
    title: "Account",
    icon: "User",
    group: experimental_THREAD_ACTION_GROUPS.settings,
    order: 100,
    useData: ({ threadIds }) => useThreadAccounts(threadIds),
    item: ({ thread, data }) => {
      if (data === null || !data.choices.has(thread.id)) return null;
      const choice = data.choices.get(thread.id) ?? null;
      return {
        label: "Account",
        detail: choiceLabel(choice, data.accounts),
        icon: "User",
        choices: {
          items: [
            ...data.accounts.map((account) => ({
              id: account,
              label: account,
              selected: account === choice,
            })),
            { id: DEFAULT_CHOICE, label: "default", selected: choice === null },
          ],
        },
        run: ({ value }) => {
          if (value === undefined) return;
          data.choose(thread.id, value === DEFAULT_CHOICE ? null : value);
        },
      };
    },
  });
});
