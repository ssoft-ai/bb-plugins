import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

import { listAccounts } from "./accounts";

let home: string;

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), "claude-account-home-"));
});

afterEach(() => {
  rmSync(home, { recursive: true, force: true });
});

function addFolder(name: string, { record }: { record: boolean }): void {
  const folder = path.join(home, `.claude-${name}`);
  mkdirSync(folder);
  if (record) writeFileSync(path.join(folder, "claude-accounts.json"), "{}");
}

test("ACCT-1: lists a folder holding claude-accounts.json and leaves out one without it", async () => {
  addFolder("cmt", { record: true });
  addFolder("lab", { record: false });

  expect(await listAccounts(home)).toEqual(["cmt"]);
});

test("ACCT-2: leaves out a folder whose name is no account name", async () => {
  addFolder("Bad", { record: true });

  expect(await listAccounts(home)).toEqual([]);
});

test("ACCT-3: lists the accounts sorted by name", async () => {
  for (const name of ["oxa", "and", "cmt"]) addFolder(name, { record: true });

  expect(await listAccounts(home)).toEqual(["and", "cmt", "oxa"]);
});
