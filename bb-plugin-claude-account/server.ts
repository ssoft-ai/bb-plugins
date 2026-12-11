import {
  type BbPluginApi,
  defineRpcContract,
  experimental_PluginRpcRefusal,
  type ExperimentalPluginProviderEnvContext,
} from "@get-bb/plugin-sdk";
import { homedir } from "node:os";
import { z } from "zod";

import { accountFolder, isAccount, listAccounts } from "./accounts";
import { CHOICE_CHANGED } from "./realtime";

type PluginMetadata = Awaited<ReturnType<BbPluginApi["sdk"]["threads"]["getPluginMetadata"]>>;

const CLAUDE_CODE = "claude-code";
const CHOICE_KEY = "account";
const SDK_MAX_THREAD_IDS_PER_REQUEST = 200;

export const rpcContract = defineRpcContract({
  /**
   * The accounts, and the thread choice of each of `threadIds` that is a
   * `claude-code` thread on the own machine.
   */
  thread_accounts: {
    input: z.object({ threadIds: z.array(z.string().min(1)) }),
    output: z.object({
      accounts: z.array(z.string()),
      threads: z.array(z.object({ threadId: z.string(), choice: z.string().nullable() })),
    }),
  },
  /** Sets the thread choice, or clears it with `account: null`. */
  choose_account: {
    input: z.object({ threadId: z.string().min(1), account: z.string().nullable() }),
    output: z.object({}),
  },
});

/** The plugin, reading the accounts of the folder `home`. */
export function createPlugin({ home }: { home: string }) {
  return async function plugin(bb: BbPluginApi): Promise<void> {
    async function configDirOf(context: ExperimentalPluginProviderEnvContext) {
      if (context.threadId === null) return [];
      const { primaryHostId } = await bb.sdk.system.config();
      if (context.hostId !== primaryHostId) return [];
      const choice = readChoice(
        await bb.sdk.threads.getPluginMetadata({ threadId: context.threadId }),
      );
      if (choice === null || !(await isAccount(home, choice))) return [];
      return [
        {
          name: "CLAUDE_CONFIG_DIR",
          value: accountFolder(home, choice),
          reason: `Claude Code account ${choice} chosen for the thread`,
          recordValue: true,
        },
      ];
    }

    bb.providers.experimental_contributeEnv(CLAUDE_CODE, configDirOf);

    bb.rpc.register(rpcContract, {
      thread_accounts: async ({ threadIds }) => {
        const [accounts, { primaryHostId }] = await Promise.all([
          listAccounts(home),
          bb.sdk.system.config(),
        ]);
        if (primaryHostId === null) return { accounts, threads: [] };
        const threads = [];
        for (const ids of inChunks(threadIds, SDK_MAX_THREAD_IDS_PER_REQUEST)) {
          const ownThreadIds = (
            await bb.sdk.threads.list({
              threadIds: ids,
              hostId: primaryHostId,
              limit: ids.length,
              includeHidden: true,
            })
          )
            .filter((thread) => thread.providerId === CLAUDE_CODE)
            .map((thread) => thread.id);
          if (ownThreadIds.length === 0) continue;
          const metadata = await bb.sdk.threads.experimental_listPluginMetadata({
            threadIds: ownThreadIds,
          });
          const choices = new Map(
            metadata.threads.map((row) => [row.threadId, readChoice(row.metadata)]),
          );
          for (const threadId of ownThreadIds) {
            threads.push({ threadId, choice: choices.get(threadId) ?? null });
          }
        }
        return { accounts, threads };
      },
      choose_account: async ({ threadId, account }) => {
        if (account !== null && !(await isAccount(home, account))) {
          throw new experimental_PluginRpcRefusal({
            code: "invalid",
            message: `No claude-accounts account named ${account}`,
          });
        }
        await bb.sdk.threads.updatePluginMetadata(
          account === null
            ? { threadId, remove: [CHOICE_KEY] }
            : { threadId, set: { [CHOICE_KEY]: account } },
        );
        bb.realtime.publish(CHOICE_CHANGED, { threadId });
        return {};
      },
    });
  };
}

function readChoice(metadata: PluginMetadata): string | null {
  const choice = metadata[CHOICE_KEY];
  return typeof choice === "string" ? choice : null;
}

function inChunks<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    chunks.push(items.slice(start, start + size));
  }
  return chunks;
}

export default createPlugin({ home: homedir() });
