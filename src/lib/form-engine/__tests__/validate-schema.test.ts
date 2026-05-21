import { describe, expect, it } from "bun:test";
import { validateSchema } from "../validate-schema";

describe("validateSchema", () => {
  // ── 基础结构 ──

  it("非对象输入返回错误", () => {
    const errors = validateSchema(null);
    expect(errors.length).toBe(1);
    expect(errors[0].path).toBe("$");
    expect(errors[0].message).toContain("对象");
  });

  it("缺少 sections 返回错误", () => {
    const errors = validateSchema({});
    expect(errors.length).toBe(1);
    expect(errors[0].path).toBe("$.sections");
  });

  it("sections 非数组返回错误", () => {
    const errors = validateSchema({ sections: "not-array" });
    expect(errors.length).toBe(1);
    expect(errors[0].path).toBe("$.sections");
  });

  it("空 sections 数组通过验证", () => {
    const errors = validateSchema({ sections: [] });
    expect(errors.length).toBe(0);
  });

  // ── Section 验证 ──

  it("section 非对象返回错误", () => {
    const errors = validateSchema({ sections: [null] });
    expect(errors.length).toBe(1);
    expect(errors[0].path).toBe("$.sections[0]");
    expect(errors[0].message).toContain("对象");
  });

  it("section 缺少 key 返回错误", () => {
    const errors = validateSchema({
      sections: [{ title: "分区", fields: [] }],
    });
    expect(errors.some((e) => e.path.includes("key"))).toBe(true);
  });

  it("section key 为空字符串返回错误", () => {
    const errors = validateSchema({
      sections: [{ key: "  ", title: "分区", fields: [] }],
    });
    expect(errors.some((e) => e.path.includes("key"))).toBe(true);
  });

  it("section 缺少 title 返回错误", () => {
    const errors = validateSchema({
      sections: [{ key: "s1", fields: [] }],
    });
    expect(errors.some((e) => e.path.includes("title"))).toBe(true);
  });

  // ── 普通 Section 的 fields 验证 ──

  it("普通 section 缺少 fields 返回错误", () => {
    const errors = validateSchema({
      sections: [{ key: "s1", title: "分区" }],
    });
    expect(errors.some((e) => e.message.includes("fields"))).toBe(true);
  });

  it("普通 section 空 fields 通过验证", () => {
    const errors = validateSchema({
      sections: [{ key: "s1", title: "分区", fields: [] }],
    });
    expect(errors.length).toBe(0);
  });

  // ── 表格 Section 验证 ──

  it("表格 section 缺少 columns 返回错误", () => {
    const errors = validateSchema({
      sections: [{ key: "s1", title: "表格", type: "table" }],
    });
    expect(errors.some((e) => e.message.includes("columns"))).toBe(true);
  });

  it("表格 section 空 columns 通过验证", () => {
    const errors = validateSchema({
      sections: [{ key: "s1", title: "表格", type: "table", columns: [] }],
    });
    expect(errors.length).toBe(0);
  });

  it("表格 section 忽略 fields 字段", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "表格",
          type: "table",
          columns: [{ key: "c1", type: "string", label: "列1" }],
        },
      ],
    });
    expect(errors.length).toBe(0);
  });

  // ── Field 验证 ──

  it("field 非对象返回错误", () => {
    const errors = validateSchema({
      sections: [{ key: "s1", title: "分区", fields: [null] }],
    });
    expect(errors.some((e) => e.message.includes("Field"))).toBe(true);
  });

  it("field 缺少 key 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [{ type: "string", label: "名称" }],
        },
      ],
    });
    expect(errors.some((e) => e.path.includes("key"))).toBe(true);
  });

  it("field 缺少 type 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [{ key: "f1", label: "名称" }],
        },
      ],
    });
    expect(errors.some((e) => e.path.includes("type"))).toBe(true);
  });

  it("field 无效 type 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [{ key: "f1", type: "invalid", label: "名称" }],
        },
      ],
    });
    expect(errors.some((e) => e.message.includes("invalid"))).toBe(true);
  });

  it("有效字段类型全部通过", () => {
    const types = [
      "string",
      "number",
      "boolean",
      "date",
      "datetime",
      "textarea",
      "select",
      "radio",
      "checkbox",
      "file",
      "object",
      "divider",
      "description",
    ];
    for (const type of types) {
      const field: Record<string, unknown> = { key: "f1", type, label: "测试" };
      if (["select", "radio", "checkbox"].includes(type)) {
        field.options = [{ label: "选项1", value: "1" }];
      }
      if (type === "object") {
        field.children = [];
      }
      const errors = validateSchema({
        sections: [{ key: "s1", title: "分区", fields: [field] }],
      });
      expect(errors.length).toBe(0);
    }
  });

  // ── select/radio/checkbox 必须有 options ──

  it("select 缺少 options 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [{ key: "f1", type: "select", label: "选择" }],
        },
      ],
    });
    expect(errors.some((e) => e.message.includes("options"))).toBe(true);
  });

  it("radio 空 options 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [{ key: "f1", type: "radio", label: "单选", options: [] }],
        },
      ],
    });
    expect(errors.some((e) => e.message.includes("options"))).toBe(true);
  });

  it("checkbox 有 options 通过验证", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [
            {
              key: "f1",
              type: "checkbox",
              label: "多选",
              options: [{ label: "A", value: "a" }],
            },
          ],
        },
      ],
    });
    expect(errors.length).toBe(0);
  });

  // ── object 必须有 children ──

  it("object 缺少 children 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [{ key: "f1", type: "object", label: "嵌套" }],
        },
      ],
    });
    expect(errors.some((e) => e.message.includes("children"))).toBe(true);
  });

  it("object 有空 children 通过验证", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [{ key: "f1", type: "object", label: "嵌套", children: [] }],
        },
      ],
    });
    expect(errors.length).toBe(0);
  });

  // ── 嵌套 children 递归验证 ──

  it("嵌套 children 中的无效字段被检测到", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [
            {
              key: "f1",
              type: "object",
              label: "嵌套",
              children: [
                { type: "string", label: "子字段" }, // 缺 key
              ],
            },
          ],
        },
      ],
    });
    expect(errors.some((e) => e.path.includes("children[0]") && e.path.includes("key"))).toBe(true);
  });

  it("深层嵌套 children 被递归验证", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区",
          fields: [
            {
              key: "f1",
              type: "object",
              label: "外层",
              children: [
                {
                  key: "f2",
                  type: "object",
                  label: "内层",
                  children: [{ key: "f3", type: "invalid_type", label: "深层" }],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(errors.some((e) => e.message.includes("invalid_type"))).toBe(true);
    expect(errors.some((e) => e.path.includes("children[0].children[0]"))).toBe(true);
  });

  // ── Column 验证 ──

  it("column 非对象返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "表格",
          type: "table",
          columns: [null],
        },
      ],
    });
    expect(errors.some((e) => e.message.includes("Column"))).toBe(true);
  });

  it("column 缺少 key 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "表格",
          type: "table",
          columns: [{ type: "string", label: "列" }],
        },
      ],
    });
    expect(errors.some((e) => e.path.includes("key"))).toBe(true);
  });

  it("column 缺少 type 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "表格",
          type: "table",
          columns: [{ key: "c1", label: "列" }],
        },
      ],
    });
    expect(errors.some((e) => e.path.includes("type"))).toBe(true);
  });

  it("column 缺少 label 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "表格",
          type: "table",
          columns: [{ key: "c1", type: "string" }],
        },
      ],
    });
    expect(errors.some((e) => e.path.includes("label"))).toBe(true);
  });

  it("column 无效 type 返回错误", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "表格",
          type: "table",
          columns: [{ key: "c1", type: "invalid", label: "列" }],
        },
      ],
    });
    expect(errors.some((e) => e.message.includes("invalid"))).toBe(true);
  });

  it("有效 column 通过验证", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "表格",
          type: "table",
          columns: [
            { key: "name", type: "string", label: "姓名" },
            { key: "age", type: "number", label: "年龄" },
          ],
        },
      ],
    });
    expect(errors.length).toBe(0);
  });

  // ── 多 section 综合 ──

  it("多 section 各自独立验证", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "普通分区",
          fields: [{ key: "f1", type: "string", label: "字段" }],
        },
        {
          key: "s2",
          title: "表格分区",
          type: "table",
          columns: [{ key: "c1", type: "string", label: "列" }],
        },
      ],
    });
    expect(errors.length).toBe(0);
  });

  it("多个 section 的错误路径互不干扰", () => {
    const errors = validateSchema({
      sections: [
        {
          key: "s1",
          title: "分区1",
          fields: [{ key: "f1", type: "string", label: "字段" }],
        },
        {
          key: "s2",
          title: "分区2",
          // 缺少 fields
        },
      ],
    });
    expect(errors.some((e) => e.path === "$.sections[1].fields")).toBe(true);
    // 第一个 section 不应有错误
    expect(errors.filter((e) => e.path.startsWith("$.sections[0]")).length).toBe(0);
  });

  // ── 完整 Schema 示例 ──

  it("完整有效 Schema 通过验证", () => {
    const schema = {
      docType: "contract",
      docTitle: "测试合同",
      sections: [
        {
          key: "basic",
          title: "基本信息",
          fields: [
            { key: "name", type: "string", label: "合同名称", required: true },
            { key: "amount", type: "number", label: "金额" },
            { key: "signed", type: "boolean", label: "是否签署" },
            { key: "date", type: "date", label: "签署日期" },
            {
              key: "type",
              type: "select",
              label: "合同类型",
              options: [
                { label: "采购", value: "purchase" },
                { label: "服务", value: "service" },
              ],
            },
            {
              key: "contact",
              type: "object",
              label: "联系人",
              children: [
                { key: "phone", type: "string", label: "电话" },
                { key: "email", type: "string", label: "邮箱" },
              ],
            },
          ],
        },
        {
          key: "items",
          title: "明细项",
          type: "table",
          columns: [
            { key: "name", type: "string", label: "名称" },
            { key: "qty", type: "number", label: "数量" },
            { key: "price", type: "number", label: "单价" },
          ],
          minRows: 1,
          maxRows: 10,
        },
      ],
    };
    const errors = validateSchema(schema);
    expect(errors.length).toBe(0);
  });
});
