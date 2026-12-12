import type { BbPluginApi, ExperimentalPluginProviderEnvContext } from "@get-bb/plugin-sdk";
import { createFakePluginHost } from "@get-bb/plugin-sdk/testing";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

import { createPlugin } from "./server";

type SystemConfig = Awaited<ReturnType<BbPluginApi["sdk"]["system"]["config"]>>;
type PluginMetadata = Awaited<ReturnType<BbPluginApi["sdk"]["threads"]["getPluginMetadata"]>>;
type ThreadList = Awaited<ReturnType<BbPluginApi["sdk"]["threads"]["list"]>>;

const OWN_HOST = "host-own";
const THREAD = "thr-1";

let home: string;

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), "claude-account-home-"));
  for (const name of ["and", "cmt"]) {
    const folder = path.join(home, `.claude-${name}`);
    mkdirSync(folder);
    writeFileSync(path.join(folder, "claude-accounts.json"), "{}");
  }
});

afterEach(() => {
  rmSync(home, { recursive: true, force: true });
});

async function startPlugin({
  primaryHostId = OWN_HOST,
  choice,
}: { primaryHostId?: string | null; choice?: string } = {}) {
  const metadata = new Map<string, PluginMetadata>();
  if (choice !== undefined) metadata.set(THREAD, { account: choice });
  const { bb, harness } = createFakePluginHost({
    pluginId: "claude-account",
    sdk: {
      system: { config: async () => ({ primaryHostId }) as SystemConfig },
      threads: {
        getPluginMetadata: async ({ threadId }) => metadata.get(threadId) ?? {},
        list: async ({ hostId, threadIds = [] }) =>
          (hostId === OWN_HOST
            ? [
                { id: THREAD, providerId: "claude-code" },
                { id: "thr-codex", providerId: "codex" },
              ].filter((thread) => threadIds.includes(thread.id))
            : []) as ThreadList,
        experimental_listPluginMetadata: async ({ threadIds }) => ({
          threads: threadIds.flatMap((threadId) => {
            const found = metadata.get(threadId);
            return found === undefined ? [] : [{ threadId, metadata: found }];
          }),
        }),
        updatePluginMetadata: async ({ threadId, set = {}, remove = [] }) => {
          const next: PluginMetadata = { ...metadata.get(threadId), ...set };
          for (const key of remove) delete next[key];
          metadata.set(threadId, next);
          return next;
        },
      },
    },
  });
  await createPlugin({ home })(bb);
  const resolveEnv = (
    context: Partial<ExperimentalPluginProviderEnvContext> = {},
    providerId = "claude-code",
  ) =>
    harness.behavior.resolveProviderEnv(providerId, {
      threadId: THREAD,
      projectId: "prj-1",
      hostId: OWN_HOST,
      ...context,
    });
  return { harness, resolveEnv };
}

test("ACCT-4: contributes the folder of the chosen account", async () => {
  const { resolveEnv } = await startPlugin({ choice: "cmt" });

  expect(await resolveEnv()).toEqual([
    expect.objectContaining({
      name: "CLAUDE_CONFIG_DIR",
      value: path.join(home, ".claude-cmt"),
    }),
  ]);
});

test.each([
  { case: "a thread with no thread choice", choice: undefined },
  { case: "a thread choice ../x", choice: "../x" },
  { case: "a thread choice whose folder was deleted", choice: "gone" },
  {
    case: "a thread choice cmt on another machine",
    choice: "cmt",
    context: { hostId: "host-other" },
  },
  {
    case: "a thread choice cmt while bb names no own machine",
    choice: "cmt",
    primaryHostId: null,
  },
  {
    case: "a request serving no thread",
    choice: "cmt",
    context: { threadId: null, projectId: null },
  },
  { case: "a thread of another provider", choice: "cmt", providerId: "codex" },
])(
  "ACCT-5: contributes nothing for $case",
  async ({ choice, context, primaryHostId, providerId }) => {
    const { resolveEnv } = await startPlugin({ choice, primaryHostId });

    expect(await resolveEnv(context, providerId)).toEqual([]);
  },
);

test("ACCT-6: contributes the folder of the account picked in the thread menu", async () => {
  const { harness, resolveEnv } = await startPlugin({ choice: "cmt" });

  await harness.behavior.callRpc("choose_account", { threadId: THREAD, account: "and" });

  expect(await resolveEnv()).toEqual([
    expect.objectContaining({ value: path.join(home, ".claude-and") }),
  ]);
  expect(harness.inspection.realtimeSignals).toEqual([
    { channel: "choice-changed", payload: { threadId: THREAD } },
  ]);
});

test("refuses to choose a name that is no listed account", async () => {
  const { harness, resolveEnv } = await startPlugin({ choice: "cmt" });

  await expect(
    harness.behavior.callRpc("choose_account", { threadId: THREAD, account: "lab" }),
  ).rejects.toMatchObject({ code: "invalid" });

  expect(await resolveEnv()).toEqual([
    expect.objectContaining({ value: path.join(home, ".claude-cmt") }),
  ]);
});

test("ACCT-7: contributes nothing once default is picked in the thread menu", async () => {
  const { harness, resolveEnv } = await startPlugin({ choice: "cmt" });

  await harness.behavior.callRpc("choose_account", { threadId: THREAD, account: null });

  expect(await resolveEnv()).toEqual([]);
});

test("ACCT-8: reports the thread choice of claude-code threads on the own machine only", async () => {
  const { harness } = await startPlugin({ choice: "cmt" });

  expect(
    await harness.behavior.callRpc("thread_accounts", { threadIds: [THREAD, "thr-codex"] }),
  ).toEqual({
    accounts: ["and", "cmt"],
    threads: [{ threadId: THREAD, choice: "cmt" }],
  });
});

test("ACCT-8: reports no thread while bb names no own machine", async () => {
  const { harness } = await startPlugin({ choice: "cmt", primaryHostId: null });

  expect(
    await harness.behavior.callRpc("thread_accounts", {
      threadIds: [THREAD],
    }),
  ).toEqual({
    accounts: ["and", "cmt"],
    threads: [],
  });
});

test("ACCT-8: reads the threads of a long list in requests bb accepts", async () => {
  const { harness } = await startPlugin({ choice: "cmt" });
  const others = Array.from({ length: 250 }, (_, index) => `thr-other-${index}`);

  const answer = await harness.behavior.callRpc("thread_accounts", {
    threadIds: [...others, THREAD],
  });

  expect(answer).toEqual({
    accounts: ["and", "cmt"],
    threads: [{ threadId: THREAD, choice: "cmt" }],
  });
  const sizes = harness.inspection.sdk
    .callsTo("threads.list")
    .map(([args]) => (args as { threadIds: string[] }).threadIds.length);
  expect(sizes).toEqual([200, 51]);
});
