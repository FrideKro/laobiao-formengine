# OA 动态表单引擎 (FormEngine)

JSON Schema 驱动的 OA 动态单据录入引擎，纯 JavaScript 实现（无框架依赖），输出独立 JS/CSS 文件，供 OA 流程表单通过 `<script type="module">` 引用

## 核心流程

```
JSON Schema ──解析──→ 渲染动态表单 ──编辑──→ 实时采集数据 ──输出──→ JSON
```

## 功能矩阵

| 能力             | 实现方式                         | 说明                                                                                                           |
| ---------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 13 种字段类型    | Schema 声明                      | string, number, boolean, date, datetime, textarea, select, radio, checkbox, file, object, divider, description |
| 明细表（行项目） | Schema `type: "table"`           | 动态增删行、列定义、合计行、最大/最小行数                                                                      |
| CSS Grid 排版    | Schema `layout` + `span`         | 1-4 列栅格，字段跨列                                                                                           |
| 字段间算术计算   | `computedFrom` 表达式            | 递归下降解析器（无 eval），支持 +,-,\*,/,括号                                                                  |
| 日期范围校验     | `validAfter` / `validBefore`     | 起止日期先后校验，中文错误提示                                                                                 |
| 聚合计算         | `calculations`                   | `SUM(section.column)`, `UPPER_YUAN(field)`                                                                     |
| 条件显隐         | `rules`                          | 6 种比较操作符，show/hide 目标                                                                                 |
| 自定义计算/过滤  | `hooks.onChange`                 | 精确匹配 + 通配符，支持异步（API 调用）                                                                        |
| 自定义校验       | `hooks.validate`                 | 同步/异步，支持通配符                                                                                          |
| API 取值填充字段 | `hooks.onChange` (async)         | 通过 `ctx.setFieldValue()` 批量回填                                                                            |
| 动态更新其他字段 | `ctx.setFieldValue` 等方法       | 禁用、隐藏、必填、选项均可动态操作                                                                             |
| 动态下拉选项     | `hooks.loadOptions`              | 初始化时从 API 加载 select/radio/checkbox 选项                                                                 |
| 提交前拦截       | `hooks.beforeSubmit`             | 异步校验，返回消息可阻止提交                                                                                   |
| 事件系统         | `on()` / `off()`                 | `field:change` 等事件监听                                                                                      |
| 内置校验         | `validate()` / `asyncValidate()` | required, min/max, length, 日期范围                                                                            |

---

## 快速开始

### 安装

```bash
bun install
```

### 构建库产物

```bash
bun run build:lib    # 输出到 dist/
```

产出文件：

```
dist/
├── index.js            # ESM 格式（约 55KB），导出 FormEngine + numberToChineseYuan
├── index.global.js     # IIFE 格式（约 59KB），全局变量 FormEngine
├── index.js.map        # Source map
├── index.global.js.map # Source map
└── form-engine.css     # 独立样式（含 CSS 变量默认值 + 表单引擎样式）
```

### 在 OA 系统中引用

**方式一：ES Module（推荐）**

```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="form-engine.css">
</head>
<body>
  <!-- Schema 输入（可隐藏，由后端填充） -->
  <textarea id="schema" style="display:none"></textarea>
  <!-- 表单渲染容器 -->
  <div id="form-container"></div>
  <!-- 数据输出（可隐藏，用于提交） -->
  <textarea id="formdata" style="display:none"></textarea>

  <script type="module">
    import { FormEngine } from './index.js';

    const engine = new FormEngine({
      schemaEl: document.getElementById('schema'),
      formEl: document.getElementById('form-container'),
      outputEl: document.getElementById('formdata'),
    });
    engine.init();
  </script>
</body>
</html>
```

**方式二：传统 script 标签**

```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="form-engine.css">
</head>
<body>
  <textarea id="schema" style="display:none"></textarea>
  <div id="form-container"></div>
  <textarea id="formdata" style="display:none"></textarea>

  <script src="index.global.js"></script>
  <script>
    var engine = new FormEngine.FormEngine({
      schemaEl: document.getElementById('schema'),
      formEl: document.getElementById('form-container'),
      outputEl: document.getElementById('formdata'),
    });
    engine.init();
  </script>
</body>
</html>
```

### 开发调试

```bash
bun run dev          # 启动开发服务器，端口 3000
```

开发环境使用 Next.js 包装 FormEngine，提供完整的 Demo 页面（合同录入表单演示）

---

## 集成指南

### 加载 Schema

```typescript
// 方式一：从 textarea 读取（init 自动解析）
engine.init();

// 方式二：从 URL 加载
await engine.loadSchemaFromUrl('/api/form-schema/contract');

// 方式三：程序化加载
engine.loadSchema({ docTitle: '报销单', sections: [/* ... */] });
```

### Hooks 配置

```typescript
const engine = new FormEngine({
  schemaEl, formEl, outputEl,
  hooks: {
    // 字段联动：输入后自动从 API 填充
    onChange: {
      supplierName: async (value, _formData, ctx) => {
        const res = await fetch(`/api/supplier/${value}`);
        const data = await res.json();
        ctx.setFieldValue('supplierAddress', data.address);
      },
    },
    // 自定义校验
    validate: {
      totalAmount: (value) => {
        if (Number(value) > 1000000) return '超过100万需总经理审批';
        return null;
      },
    },
    // 动态选项
    loadOptions: {
      city: async (formData) => {
        const res = await fetch(`/api/cities?province=${formData.province}`);
        return await res.json();
      },
    },
    // 提交前拦截
    beforeSubmit: async (formData) => {
      const res = await fetch('/api/check-duplicate', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      const { exists } = await res.json();
      return exists ? '单据编号重复' : null;
    },
  },
});
```

### 公开 API

```typescript
// 字段操作
engine.setFieldValue('contractNo', 'HT-2026-00200');
engine.getFieldValue('totalAmount');
engine.setFieldDisabled('partyBPhone', true);
engine.setFieldVisible('reason', false);
engine.setFieldRequired('taxCert', true);
engine.setFieldOptions('city', options);

// 校验
engine.validate();                           // 同步校验
const result = await engine.asyncValidate(); // 异步校验（含 beforeSubmit）

// 数据
engine.collectAndOutput();                   // 手动触发采集输出

// 事件
engine.on('field:change', ({ key, value }) => { /* ... */ });
engine.off('field:change', handler);

// 生命周期
engine.init();
engine.destroy();
```

### 提交示例

```typescript
async function handleSubmit() {
  const result = await engine.asyncValidate();
  if (!result.valid) {
    console.error('校验失败:', result.errors);
    return;
  }
  const formData = JSON.parse(document.getElementById('formdata').value);
  await fetch('/api/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
}
```

### 主题定制

覆盖 CSS 自定义属性即可自定义主题：

```css
:root {
  --primary: oklch(0.4 0.2 250);    /* 主色 */
  --destructive: oklch(0.6 0.2 25); /* 错误色 */
}
```

支持暗色模式：在页面添加 `.dark` 类名即可切换

---

## Schema 示例

```jsonc
{
  "docTitle": "差旅费报销单",
  "sections": [
    {
      "key": "basicInfo",
      "title": "基本信息",
      "layout": 3,
      "fields": [
        { "key": "applicant", "type": "string", "label": "申请人", "required": true, "layout": 1 },
        {
          "key": "dept",
          "type": "select",
          "label": "部门",
          "required": true,
          "layout": 1,
          "options": [
            { "label": "技术部", "value": "tech" },
            { "label": "产品部", "value": "product" },
          ],
        },
        { "key": "applyDate", "type": "date", "label": "申请日期", "layout": 1 },
      ],
    },
    {
      "key": "details",
      "title": "费用明细",
      "type": "table",
      "minRows": 1,
      "maxRows": 20,
      "columns": [
        { "key": "expenseType", "type": "select", "label": "费用类型", "required": true, "width": "120px" },
        { "key": "amount", "type": "number", "label": "金额", "required": true, "width": "100px", "precision": 2 },
        { "key": "remark", "type": "string", "label": "备注", "width": "auto" },
      ],
      "summary": {
        "totalAmount": { "label": "合计", "sum": "amount", "precision": 2 },
      },
    },
  ],
  "calculations": [
    { "key": "totalAmount", "label": "总金额", "type": "number", "compute": "SUM(details.amount)", "precision": 2 },
    { "key": "upperAmount", "label": "大写金额", "type": "string", "compute": "UPPER_YUAN(totalAmount)" },
  ],
}
```

---

## 项目结构

```
src/
├── lib/
│   └── form-engine/
│       └── index.ts            # FormEngine 核心引擎（~2330 行，零依赖）
├── app/
│   ├── page.tsx                # 开发 Demo 页面
│   ├── form-engine.css         # 表单样式（~660 行，fe- 前缀，无框架依赖）
│   ├── layout.tsx              # Next.js 根布局
│   └── globals.css             # Tailwind CSS 入口（仅开发环境）
├── components/ui/
│   ├── toast.tsx               # Toast 组件（开发环境用）
│   └── toaster.tsx             # Toaster 组件（开发环境用）
├── hooks/
│   └── use-toast.ts            # Toast hook（开发环境用）
└── lib/
    └── utils.ts                # cn() 工具函数（开发环境用）

scripts/
└── build-css.ts                # CSS 构建脚本（合并变量默认值 + 表单样式）

examples/
└── standalone.html             # 独立引用验证 Demo

dist/                           # 构建产物（bun run build:lib）
├── index.js                    # ESM 格式 FormEngine
├── index.global.js             # IIFE 格式 FormEngine（全局变量）
├── index.js.map                # Source map
├── index.global.js.map         # Source map
└── form-engine.css             # 独立样式
```

---

## 命令

```bash
bun run dev          # 开发服务器，端口 3000
bun run build:lib    # 构建独立 JS/CSS 到 dist/
bun run build        # Next.js 生产构建
bun run lint         # ESLint 检查
```

---

## 技术特点

- **纯 JS 引擎**：零框架依赖，可嵌入任何前端项目（React/Vue/jQuery/原生）
- **双格式输出**：ESM（`<script type="module">`）+ IIFE（传统 `<script>` 标签）
- **安全表达式**：递归下降解析器（不用 eval），支持四则运算、括号、一元负号
- **事件委托**：全局 input/change/click 三个监听器，支持动态增删行
- **防递归**：hooks 内调用 `setFieldValue` 不会导致无限循环
- **并发安全**：异步 hook 并发时自动排队处理，不丢失字段变更
- **暗色模式**：CSS 变量兼容 light/dark 主题
- **响应式**：移动端自动切换单列布局
- **可扩展**：通过 hooks 实现任意业务逻辑，无需修改引擎源码

## 技术栈

| 层       | 技术                              |
| -------- | --------------------------------- |
| 引擎     | 纯 TypeScript（零依赖）           |
| 打包     | tsup（ESM + IIFE 双格式输出）     |
| 开发环境 | Next.js 16 + React 19             |
| 样式     | CSS 自定义属性（无框架依赖）      |
| 运行时   | Bun                               |
