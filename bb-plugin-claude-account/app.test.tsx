// @vitest-environment jsdom
import type { PluginThreadAction, PluginThreadActionTarget } from "@get-bb/plugin-sdk";
import { experimental_makeActionContext } from "@get-bb/plugin-sdk/testing";
import { loadPluginApp, renderSlot } from "@get-bb/plugin-sdk/testing/app";
import { cleanup } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CHOICE_CHANGED } from "./realtime";

const THREAD = "thr-1";
const ACCOUNTS = ["and", "cmt"];
const MENU_LABELS = ["and", "cmt", "default"];

afterEach(cleanup);

/** The server's answers; a `choice` of undefined means the thread is no
 * `claude-code` thread on the own machine. */
function server(initial: string | null | undefined) {
  const state = { choice: initial };
  const rpc = {
    thread_accounts: () => ({
      accounts: ACCOUNTS,
      threads: state.choice === undefined ? [] : [{ threadId: THREAD, choice: state.choice }],
    }),
    choose_account: () => ({}),
  };
  return { state, rpc };
}

async function renderHeader(choice: string | null | undefined) {
  const app = await loadPluginApp(() => import("./app"));
  const { state, rpc } = server(choice);
  const slot = renderSlot(
    app.threadHeaderRows[0]!,
    { threadId: THREAD, projectId: "prj-1", environment: null },
    { rpc },
  );
  return { slot, state };
}

async function renderMenu(choice: string | null | undefined) {
  const app = await loadPluginApp(() => import("./app"));
  const registration = app.threadActions[0]!;
  const { useData } = registration;
  if (useData === undefined) throw new Error("the Account action reads no data");
  const readData: NonNullable<typeof useData> = useData;
  const target = { id: THREAD } as PluginThreadActionTarget;
  const shown: { entry?: PluginThreadAction | null } = {};
  function Probe() {
    const data = readData({ threadIds: [THREAD], experimental_threads: [target] });
    if (data === undefined || data === null) return null;
    shown.entry = registration.item({ ...experimental_makeActionContext(), thread: target, data });
    return <span>read</span>;
  }
  const slot = renderSlot({ component: Probe }, {}, { rpc: server(choice).rpc });
  await slot.findByText("read");
  return { slot, entry: shown.entry ?? null };
}

function labels(entry: PluginThreadAction | null) {
  return entry?.choices?.items.map((item) => item.label);
}

function marked(entry: PluginThreadAction | null) {
  return entry?.choices?.items.filter((item) => item.selected).map((item) => item.label);
}

test("ACCT-8: a listed thread choice shows its name and is marked in the menu", async () => {
  const { slot } = await renderHeader("cmt");
  expect(await slot.findByText("Account: cmt")).toBeTruthy();
  const { entry } = await renderMenu("cmt");
  expect(labels(entry)).toEqual(MENU_LABELS);
  expect(marked(entry)).toEqual(["cmt"]);
});

test("ACCT-8: a thread choice naming no listed account shows the name marked missing", async () => {
  const { slot } = await renderHeader("gone");
  expect(await slot.findByText("Account: gone (missing)")).toBeTruthy();
  const { entry } = await renderMenu("gone");
  expect(labels(entry)).toEqual(MENU_LABELS);
  expect(marked(entry)).toEqual([]);
});

test("ACCT-8: no thread choice shows default, marked in the menu", async () => {
  const { slot } = await renderHeader(null);
  expect(await slot.findByText("Account: default")).toBeTruthy();
  const { entry } = await renderMenu(null);
  expect(labels(entry)).toEqual(MENU_LABELS);
  expect(marked(entry)).toEqual(["default"]);
});

test("ACCT-8: another machine, no own machine or another provider shows nothing", async () => {
  const { slot } = await renderHeader(undefined);
  await vi.waitFor(() => expect(slot.inspection.rpcCalls).toHaveLength(1));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(slot.container.textContent).toBe("");
  expect((await renderMenu(undefined)).entry).toBeNull();
});

test("ACCT-6: picking an account in the thread menu chooses it for the thread", async () => {
  const { slot, entry } = await renderMenu("cmt");

  entry?.run({ value: "and", requestRename() {} });

  await vi.waitFor(() =>
    expect(slot.inspection.rpcCalls).toContainEqual({
      method: "choose_account",
      input: { threadId: THREAD, account: "and" },
    }),
  );
});

test("ACCT-7: picking default in the thread menu clears the thread choice", async () => {
  const { slot, entry } = await renderMenu("cmt");

  entry?.run({ value: entry.choices?.items.at(-1)?.id, requestRename() {} });

  await vi.waitFor(() =>
    expect(slot.inspection.rpcCalls).toContainEqual({
      method: "choose_account",
      input: { threadId: THREAD, account: null },
    }),
  );
});

test("the thread header follows a choice made elsewhere", async () => {
  const { slot, state } = await renderHeader("cmt");
  await slot.findByText("Account: cmt");

  state.choice = "and";
  await slot.behavior.emitRealtime(CHOICE_CHANGED, { threadId: THREAD });

  expect(await slot.findByText("Account: and")).toBeTruthy();
});
