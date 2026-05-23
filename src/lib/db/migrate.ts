import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { db } from "./index";

export async function runMigrations() {
  console.log("运行数据库迁移...");
  await migrate(db, { migrationsFolder: "./src/lib/db/migrations" });
  console.log("迁移完成");
}
