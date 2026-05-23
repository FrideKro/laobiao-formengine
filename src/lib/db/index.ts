import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { databaseConfig } from "./database.config";
import * as schema from "./schema";

function ensureDir(path: string) {
  const dir = dirname(path);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

export function createDatabase() {
  if (databaseConfig.type !== "sqlite") {
    throw new Error(`当前仅支持 SQLite，不支持: ${databaseConfig.type}`);
  }

  const dbPath = databaseConfig.sqlite?.path;
  ensureDir(dbPath);

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  return drizzle(sqlite, { schema });
}

export const db = createDatabase();

export { type NewTemplate, type Template, templates } from "./schema";
