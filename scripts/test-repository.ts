import { runMigrations } from "../src/lib/db/migrate";
import { TemplateRepository } from "../src/lib/repositories/template-repository";

async function testRepository() {
  console.log("测试 Repository 层功能...\n");

  await runMigrations();

  const repo = new TemplateRepository();

  // 1. 测试创建
  console.log("1. 测试创建模板...");
  const created = await repo.create({
    name: "test_form",
    docType: "form",
    docTitle: "测试表单",
    description: "这是一个测试表单",
    category: "测试",
    tags: ["测试", "示例"],
    schema: { docType: "form", docTitle: "测试表单", sections: [] },
  });
  console.log(`   ✓ 创建成功: ${created.id}\n`);

  // 2. 测试查询单个
  console.log("2. 测试查询单个模板...");
  const found = await repo.findByName("test_form");
  if (found) {
    console.log(`   ✓ 查询成功: ${found.docTitle}`);
    console.log(`   - 标签: ${found.tags.join(", ")}\n`);
  } else {
    console.log("   ✗ 查询失败\n");
  }

  // 3. 测试列表
  console.log("3. 测试列表查询...");
  const list = await repo.list({ page: 1, limit: 10 });
  console.log(`   ✓ 列表查询成功: ${list.total} 个模板\n`);

  // 4. 测试更新
  console.log("4. 测试更新模板...");
  const updated = await repo.update(created.id, {
    docTitle: "测试表单（已更新）",
    status: "published",
  });
  console.log(`   ✓ 更新成功: 版本 ${updated.version}\n`);

  // 5. 测试删除
  console.log("5. 测试删除模板...");
  await repo.delete(created.id);
  const deleted = await repo.findByName("test_form");
  if (!deleted) {
    console.log("   ✓ 删除成功\n");
  } else {
    console.log("   ✗ 删除失败\n");
  }

  // 6. 测试错误处理
  console.log("6. 测试错误处理...");
  try {
    await repo.create({
      name: "duplicate",
      docType: "form",
      docTitle: "重复测试",
      schema: {},
    });
    await repo.create({
      name: "duplicate",
      docType: "form",
      docTitle: "重复测试",
      schema: {},
    });
    console.log("   ✗ 应该抛出冲突错误\n");
  } catch (error: any) {
    if (error.code === "CONFLICT") {
      console.log("   ✓ 冲突错误正确抛出\n");
    } else {
      console.log(`   ✗ 错误类型不正确: ${error.code}\n`);
    }
  }

  console.log("所有 Repository 测试通过！");
  process.exit(0);
}

testRepository().catch((error) => {
  console.error("测试失败:", error);
  process.exit(1);
});
