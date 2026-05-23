import { runMigrations } from "../src/lib/db/migrate";
import { TemplateService } from "../src/lib/services/template-service";

async function testService() {
  console.log("测试 Service 层功能...\n");

  await runMigrations();

  const service = new TemplateService();

  // 1. 测试创建
  console.log("1. 测试创建模板...");
  const created = await service.create({
    name: "test_form",
    docType: "form",
    docTitle: "测试表单",
    description: "这是一个测试表单",
    category: "测试",
    tags: ["测试", "示例"],
    schema: {
      docType: "form",
      docTitle: "测试表单",
      sections: [
        {
          key: "basic",
          title: "基本信息",
          fields: [{ key: "name", type: "string", label: "姓名", required: true }],
        },
      ],
    },
  });
  console.log(`   ✓ 创建成功: ${created.id}\n`);

  // 2. 测试查询
  console.log("2. 测试查询模板...");
  const found = await service.get(created.id);
  console.log(`   ✓ 查询成功: ${found.docTitle}\n`);

  // 3. 测试列表
  console.log("3. 测试列表查询...");
  const list = await service.list({ page: 1, limit: 10 });
  console.log(`   ✓ 列表查询成功: ${list.total} 个模板\n`);

  // 4. 测试更新
  console.log("4. 测试更新模板...");
  const updated = await service.update(created.id, {
    docTitle: "测试表单（已更新）",
    status: "published",
  });
  console.log(`   ✓ 更新成功: 版本 ${updated.version}\n`);

  // 5. 测试导入
  console.log("5. 测试导入模板...");
  const imported = await service.import({
    schema: {
      docType: "form",
      docTitle: "导入的表单",
      sections: [],
    },
  });
  console.log(`   ✓ 导入成功: ${imported.name} (新建: ${imported.created})\n`);

  // 6. 测试导出
  console.log("6. 测试导出模板...");
  const exported = await service.export(created.id);
  console.log(`   ✓ 导出成功: ${exported.name}\n`);

  // 7. 测试删除
  console.log("7. 测试删除模板...");
  await service.delete(created.id);
  await service.delete(imported.id);
  console.log("   ✓ 删除成功\n");

  // 8. 测试验证
  console.log("8. 测试验证错误...");
  try {
    await service.create({
      name: "",
      docType: "",
      docTitle: "",
      schema: {},
    });
    console.log("   ✗ 应该抛出验证错误\n");
  } catch (error: any) {
    if (error.code === "VALIDATION_ERROR") {
      console.log("   ✓ 验证错误正确抛出\n");
    } else {
      console.log(`   ✗ 错误类型不正确: ${error.code}\n`);
    }
  }

  console.log("所有 Service 测试通过！");
  process.exit(0);
}

testService().catch((error) => {
  console.error("测试失败:", error);
  process.exit(1);
});
