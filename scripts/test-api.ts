import { runMigrations } from "../src/lib/db/migrate";

const BASE_URL = "http://localhost:3000/api/templates";

async function testApi() {
  console.log("测试 API 端点功能...\n");

  await runMigrations();

  // 1. 测试创建模板
  console.log("1. 测试创建模板...");
  const createResponse = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "api_test_form",
      docType: "form",
      docTitle: "API 测试表单",
      description: "这是一个 API 测试表单",
      category: "测试",
      tags: ["API", "测试"],
      schema: {
        docType: "form",
        docTitle: "API 测试表单",
        sections: [
          {
            key: "basic",
            title: "基本信息",
            fields: [{ key: "name", type: "string", label: "姓名", required: true }],
          },
        ],
      },
    }),
  });

  if (createResponse.ok) {
    const created = await createResponse.json();
    console.log(`   ✓ 创建成功: ${created.id}\n`);

    // 2. 测试查询单个模板
    console.log("2. 测试查询单个模板...");
    const getResponse = await fetch(`${BASE_URL}/${created.id}`);
    if (getResponse.ok) {
      const found = await getResponse.json();
      console.log(`   ✓ 查询成功: ${found.docTitle}\n`);
    } else {
      console.log(`   ✗ 查询失败: ${getResponse.status}\n`);
    }

    // 3. 测试列表查询
    console.log("3. 测试列表查询...");
    const listResponse = await fetch(`${BASE_URL}?page=1&limit=10`);
    if (listResponse.ok) {
      const list = await listResponse.json();
      console.log(`   ✓ 列表查询成功: ${list.total} 个模板\n`);
    } else {
      console.log(`   ✗ 列表查询失败: ${listResponse.status}\n`);
    }

    // 4. 测试更新模板
    console.log("4. 测试更新模板...");
    const updateResponse = await fetch(`${BASE_URL}/${created.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        docTitle: "API 测试表单（已更新）",
        status: "published",
      }),
    });

    if (updateResponse.ok) {
      const updated = await updateResponse.json();
      console.log(`   ✓ 更新成功: 版本 ${updated.version}\n`);
    } else {
      console.log(`   ✗ 更新失败: ${updateResponse.status}\n`);
    }

    // 5. 测试导入模板
    console.log("5. 测试导入模板...");
    const importResponse = await fetch(`${BASE_URL}/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schema: {
          docType: "form",
          docTitle: "导入的表单",
          sections: [],
        },
      }),
    });

    if (importResponse.ok) {
      const imported = await importResponse.json();
      console.log(`   ✓ 导入成功: ${imported.name}\n`);
    } else {
      console.log(`   ✗ 导入失败: ${importResponse.status}\n`);
    }

    // 6. 测试导出模板
    console.log("6. 测试导出模板...");
    const exportResponse = await fetch(`${BASE_URL}/export/${created.id}`);
    if (exportResponse.ok) {
      const exported = await exportResponse.json();
      console.log(`   ✓ 导出成功: ${exported.name}\n`);
    } else {
      console.log(`   ✗ 导出失败: ${exportResponse.status}\n`);
    }

    // 7. 测试删除模板
    console.log("7. 测试删除模板...");
    const deleteResponse = await fetch(`${BASE_URL}/${created.id}`, {
      method: "DELETE",
    });

    if (deleteResponse.ok) {
      console.log("   ✓ 删除成功\n");
    } else {
      console.log(`   ✗ 删除失败: ${deleteResponse.status}\n`);
    }
  } else {
    console.log(`   ✗ 创建失败: ${createResponse.status}\n`);
  }

  console.log("所有 API 测试完成！");
  process.exit(0);
}

testApi().catch((error) => {
  console.error("测试失败:", error);
  process.exit(1);
});
