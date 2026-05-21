# LAO BIAO - 动态表单引擎

AI 驱动的动态表单设计器，通过对话生成 JSON Schema，实时预览并导出独立 JS/CSS 文件。

## 核心流程

```
对话描述需求 → AI 生成 Schema → 实时预览表单 → 导出/保存
```

## 功能特性

### Creator 设计器（`/creator`）

- **AI 对话生成**：描述需求，自动生成表单 Schema
- **实时预览**：编辑 JSON 即时渲染表单
- **模板库**：内置常用表单模板
- **导入导出**：支持 JSON 文件导入、导出 JSON/HTML
- **保存管理**：本地存储 Schema，支持复制、只读切换

### FormEngine 核心

| 能力          | 说明                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| 13 种字段类型 | string, number, boolean, date, datetime, textarea, select, radio, checkbox, file, object, divider, description |
| 明细表        | 动态增删行、列定义、合计行                                                                                     |
| CSS Grid 排版 | 1-4 列栅格，字段跨列                                                                                           |
| 字段间计算    | `computedFrom` 表达式，递归下降解析器（无 eval）                                                               |
| 条件显隐      | `rules` 6 种比较操作符                                                                                         |
| Hooks 扩展    | onChange、loadOptions、validate、beforeSubmit                                                                  |
| 暗色模式      | CSS 变量兼容 light/dark                                                                                        |

## 快速开始

```bash
bun install
bun run dev          # 启动开发服务器 http://localhost:3000
```

## 构建独立库

```bash
bun run build:lib    # 输出到 dist/
```

产出：

```
dist/
├── index.js            # ESM 格式
├── index.global.js     # IIFE 格式（全局变量 FormEngine）
└── form-engine.css     # 独立样式
```

### 在系统中引用

```html
<link rel="stylesheet" href="form-engine.css" />
<div id="form-container"></div>

<script type="module">
  import { FormEngine } from './index.js';
  const engine = new FormEngine({
    schemaEl: document.getElementById('schema'),
    formEl: document.getElementById('form-container'),
    outputEl: document.getElementById('formdata'),
  });
  engine.init();
</script>
```

## Hooks 示例

```typescript
const engine = new FormEngine({
  hooks: {
    onChange: {
      supplierName: async (value, _formData, ctx) => {
        const res = await fetch(`/api/supplier/${value}`);
        const data = await res.json();
        ctx.setFieldValue('supplierAddress', data.address);
      },
    },
    validate: {
      totalAmount: (value) => {
        if (Number(value) > 1000000) return '超过100万需审批';
        return null;
      },
    },
  },
});
```

## 公开 API

```typescript
engine.setFieldValue('contractNo', 'HT-2026-001');
engine.getFieldValue('totalAmount');
engine.setFieldDisabled('field', true);
engine.setFieldVisible('field', false);
engine.validate();
await engine.asyncValidate();
engine.on('field:change', ({ key, value }) => {
  /* ... */
});
```

## 项目结构

```
src/
├── app/
│   ├── creator/           # AI 表单设计器页面
│   │   ├── page.tsx       # 主页面
│   │   ├── components/    # ChatPanel, Previewer, SchemaList 等
│   │   ├── hooks/         # useChat（AI 对话）
│   │   └── data/          # schema-templates（模板库）
│   ├── page.tsx           # 重定向到 /creator
│   └── form-engine.css    # 表单引擎样式
├── lib/
│   └── form-engine/
│       └── index.ts       # FormEngine 核心引擎（~2330 行）

scripts/
└── build-css.ts           # CSS 构建脚本

examples/
└── standalone.html        # 独立引用验证 Demo
```

## 技术栈

| 层       | 技术                      |
| -------- | ------------------------- |
| 引擎     | 纯 TypeScript（零依赖）   |
| 打包     | tsup（ESM + IIFE）        |
| 开发环境 | Next.js + React           |
| AI 对接  | Vercel AI SDK             |
| 样式     | CSS 自定义属性 + Tailwind |
| 运行时   | Bun                       |

## 命令

```bash
bun run dev             # 开发服务器，端口 3000
bun run build:lib       # 构建独立 JS/CSS 库产物到 dist/
bun run build           # Next.js 生产构建
bun run lint            # Biome 检查
bun run lint:fix        # Biome 自动修复格式
```
