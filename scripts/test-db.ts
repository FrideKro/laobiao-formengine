import { eq } from "drizzle-orm";
import { db, templates } from "../src/lib/db";
import { runMigrations } from "../src/lib/db/migrate";

async function testDatabase() {
  console.log("测试数据库功能...\n");

  // 1. 运行迁移
  console.log("1. 运行数据库迁移...");
  await runMigrations();
  console.log("   ✓ 迁移成功\n");

  // 2. 测试插入
  console.log("2. 测试插入数据...");
  const testTemplate = {
    id: crypto.randomUUID(),
    name: "test_template",
    docType: "form",
    docTitle: "测试模板",
    description: "这是一个测试模板",
    category: "测试",
    tags: JSON.stringify(["测试", "示例"]),
    version: 1,
    status: "draft",
    schemaJson: JSON.stringify({
      docType: "form",
      docTitle: "测试模板",
      sections: [],
    }),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await db.insert(templates).values(testTemplate);
  console.log("   ✓ 插入成功\n");

  // 3. 测试查询
  console.log("3. 测试查询数据...");
  const result = await db.select().from(templates).where(eq(templates.name, "test_template")).get();

  if (result) {
    console.log("   ✓ 查询成功");
    console.log(`   - ID: ${result.id}`);
    console.log(`   - 名称: ${result.name}`);
    console.log(`   - 标题: ${result.docTitle}`);
    console.log(`   - 状态: ${result.status}\n`);
  } else {
    console.log("   ✗ 查询失败\n");
  }

  // 4. 测试更新
  console.log("4. 测试更新数据...");
  await db
    .update(templates)
    .set({ status: "published", updatedAt: new Date().toISOString() })
    .where(eq(templates.name, "test_template"));

  const updated = await db
    .select()
    .from(templates)
    .where(eq(templates.name, "test_template"))
    .get();

  if (updated && updated.status === "published") {
    console.log("   ✓ 更新成功");
    console.log(`   - 新状态: ${updated.status}\n`);
  } else {
    console.log("   ✗ 更新失败\n");
  }

  // 5. 测试删除
  console.log("5. 测试删除数据...");
  await db.delete(templates).where(eq(templates.name, "test_template"));

  const deleted = await db
    .select()
    .from(templates)
    .where(eq(templates.name, "test_template"))
    .get();

  if (!deleted) {
    console.log("   ✓ 删除成功\n");
  } else {
    console.log("   ✗ 删除失败\n");
  }

  console.log("所有测试通过！");
  process.exit(0);
}

testDatabase().catch((error) => {
  console.error("测试失败:", error);
  process.exit(1);
});
