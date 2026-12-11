import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const ACCOUNT_FOLDER_PREFIX = ".claude-";
const ACCOUNT_RECORD = "claude-accounts.json";
/** The account names claude-accounts accepts. */
const ACCOUNT_NAME = /^[a-z0-9][a-z0-9_-]*$/;

/** The folder of the account `name` in `home`. */
export function accountFolder(home: string, name: string): string {
  return path.join(home, ACCOUNT_FOLDER_PREFIX + name);
}

/** The account folders of claude-accounts in `home`, by account name. */
export async function listAccounts(home: string): Promise<string[]> {
  const entries = await readdir(home);
  const names = entries
    .filter((entry) => entry.startsWith(ACCOUNT_FOLDER_PREFIX))
    .map((entry) => entry.slice(ACCOUNT_FOLDER_PREFIX.length))
    .filter((name) => ACCOUNT_NAME.test(name));
  const listed = await Promise.all(
    names.map(async (name) =>
      (await isFile(path.join(accountFolder(home, name), ACCOUNT_RECORD))) ? name : null,
    ),
  );
  return listed.filter((name) => name !== null).sort();
}

/** Whether `name` names an account folder in `home`. */
export async function isAccount(home: string, name: string): Promise<boolean> {
  return (await listAccounts(home)).includes(name);
}

async function isFile(file: string): Promise<boolean> {
  try {
    return (await stat(file)).isFile();
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
}

function isMissing(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException).code;
  return code === "ENOENT" || code === "ENOTDIR";
}
