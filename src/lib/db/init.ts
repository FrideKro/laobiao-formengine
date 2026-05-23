import { runMigrations } from "./migrate";

export async function initializeDatabase() {
  if (process.env.NODE_ENV === "development") {
    await runMigrations();
    return;
  }

  console.log("生产环境，请手动运行迁移：");
  console.log("  bun run db:migrate");
}
