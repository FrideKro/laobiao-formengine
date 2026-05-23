import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createDatabase } from "../src/lib/db";
import { templates } from "../src/lib/db/schema";
import { runMigrations } from "../src/lib/db/migrate";

async function migrateJsonToDatabase() {
  console.log("开始迁移 JSON 数据到数据库...\n");

  // 先运行数据库迁移
  await runMigrations();

  const db = createDatabase();
  const schemasDir = join(process.cwd(), "public", "schemas");
  const indexFile = join(schemasDir, "index.json");

  // 读取索引文件
  const index = JSON.parse(readFileSync(indexFile, "utf-8"));
  const schemas = index.schemas || [];

  console.log(`找到 ${schemas.length} 个模板\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const item of schemas) {
    const fileName = `${item.name}.json`;
    const filePath = join(schemasDir, fileName);

    try {
      const schema = JSON.parse(readFileSync(filePath, "utf-8"));
      const now = new Date().toISOString();

      await db.insert(templates).values({
        id: crypto.randomUUID(),
        name: item.name,
        docType: item.docType || item.name,
        docTitle: item.docTitle || item.name,
        description: null,
        category: null,
        tags: JSON.stringify([]),
        version: 1,
        status: "published",
        schemaJson: JSON.stringify(schema),
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || now,
      });

      console.log(`✓ 迁移模板: ${item.name}`);
      successCount++;
    } catch (error) {
      console.error(`✗ 迁移失败: ${item.name}`, error);
      errorCount++;
    }
  }

  console.log(`\n迁移完成: ${successCount} 成功, ${errorCount} 失败`);
  process.exit(0);
}

migrateJsonToDatabase().catch((error) => {
  console.error("迁移失败:", error);
  process.exit(1);
});
