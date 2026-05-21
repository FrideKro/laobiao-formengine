# LaoBiao - Form Engine

**L**anguage-**A**daptive **O**rchestration for **B**usiness **I**ntelligent **A**daptive **O**perations

[![Version](https://img.shields.io/badge/Version-0.2.0-blue.svg)](https://github.com/your-org/form-engine/releases)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#license)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-1.3-F472B6.svg?logo=bun)](https://bun.sh/)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933.svg?logo=node.js)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16.2-000000.svg?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-61DAFB.svg?logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.3-06B6D4.svg?logo=tailwindcss)](https://tailwindcss.com/)

AI 驱动的表单 Schema 设计器，用自然语言描述需求，AI 自动生成 JSON Schema，实时预览并导出可独立运行的 JS/CSS 文件

```
对话描述需求 → AI 生成 Schema → 实时预览表单 → 导出独立 JS/CSS
```

---

## 功能特性

### Creator 设计器 (`/creator`)

| 能力             | 说明                                                      |
| ---------------- | --------------------------------------------------------- |
| **AI 对话生成**  | 描述需求，自动生成表单 Schema，支持流式输出和思考过程展示 |
| **可视化编辑器** | 拖拽排序字段/分区，内联属性编辑，无需手写 JSON            |
| **实时预览**     | 编辑即渲染，支持表单预览和数据查看双模式                  |
| **模板库**       | 内置请假、报销、采购、联系、问卷等常用模板                |
| **版本历史**     | 保存最近 20 个版本，支持回滚和差异对比                    |
| **导入导出**     | JSON 文件导入、导出 JSON / 可打印 HTML                    |
| **快捷操作**     | 撤销/重做、字段复制、键盘快捷键、字段搜索                 |

### FormEngine 核心

| 能力              | 说明                                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| **13 种字段类型** | string, number, boolean, date, datetime, textarea, select, radio, checkbox, file, object, divider, description |
| **明细表**        | 动态增删行、列定义、合计行                                                                                     |
| **CSS Grid 排版** | 1-6 列栅格，字段跨列                                                                                           |
| **字段间计算**    | `computedFrom` 表达式，递归下降解析器（无 eval）                                                               |
| **条件显隐**      | `rules` 6 种比较操作符                                                                                         |
| **Hooks 扩展**    | onChange、loadOptions、validate、beforeSubmit                                                                  |
| **暗色模式**      | CSS 变量兼容 light / dark                                                                                      |
| **零依赖**        | 纯 TypeScript 实现，无任何外部依赖                                                                             |

---

## 快速开始

### 安装与运行

```bash
# 克隆仓库
git clone https://github.com/FrideKro/laobiao-formengine.git
cd laobiao-formengine

# 安装依赖
bun install

# 启动开发服务器
bun run dev
```

访问 `http://localhost:3000` 即可使用 Creator 设计器

### AI 对话配置（可选）

参照 `.env.example` 创建 `.env`，或直接编辑 `config.json` 来配置 AI 服务

```jsonc
{
  "ai": {
    "provider": "openai", // OpenAI 兼容协议
    "apiKey": "${OPENAI_API_KEY}", // 支持环境变量引用
    "baseUrl": "https://api.openai.com/v1",
    "model": "gpt-4o",
    "temperature": 0.7,
    "maxTokens": 4096,
  },
}
```

支持任何 OpenAI 兼容 API（OpenAI、DeepSeek、GLM、Kimi、MiMo 等）

---

## 构建独立库

```bash
bun run build:lib
```

输出到 `dist/` 目录：

```
dist/
├── form-engine.js            # ESM 格式
├── form-engine.global.js     # IIFE 格式（全局变量 FormEngine）
└── form-engine.css           # 独立样式
```

### 在系统中引用

```html
<link rel="stylesheet" href="form-engine.css" />
<div id="form-container"></div>
<textarea id="schema" hidden>{"title":"我的表单","sections":[...]}</textarea>
<textarea id="formdata" hidden></textarea>

<script type="module">
  import { FormEngine } from './form-engine.js';
  const engine = new FormEngine({
    schemaEl: document.getElementById('schema'),
    outputEl: document.getElementById('formdata'),
    formEl: document.getElementById('form-container'),
  });
  engine.init();
</script>
```

---

## FormEngine API

```typescript
// 字段读写
engine.setFieldValue('contractNo', 'HT-2026-001');
engine.getFieldValue('totalAmount');

// 字段状态控制
engine.setFieldDisabled('supplierName', true);
engine.setFieldVisible('remark', false);

// 校验
engine.validate(); // 同步校验
await engine.asyncValidate(); // 异步校验（含远程校验）

// 事件监听
engine.on('field:change', ({ key, value }) => {
  console.log(`${key} changed to ${value}`);
});
```

### Schema 结构

```jsonc
{
  "title": "表单标题",
  "readonly": false,
  "sections": [
    {
      "key": "section_key",
      "title": "分区标题",
      "layout": 2, // 1-6 列
      "fields": [
        {
          "key": "field_key",
          "type": "string", // 13 种字段类型之一
          "label": "字段名称",
          "required": true,
        },
      ],
    },
  ],
}
```

---

## Hooks 系统

4 个钩子点，满足自定义业务逻辑：

```typescript
const engine = new FormEngine({
  hooks: {
    // 字段值变化时触发
    onChange: {
      supplierName: async (value, _formData, ctx) => {
        const res = await fetch(`/api/supplier/${value}`);
        const data = await res.json();
        ctx.setFieldValue('supplierAddress', data.address);
      },
    },

    // 异步加载选项
    loadOptions: {
      department: async () => {
        const res = await fetch('/api/departments');
        return res.json(); // [{ label: '研发部', value: 'dev' }, ...]
      },
    },

    // 自定义校验
    validate: {
      totalAmount: (value) => {
        if (Number(value) > 1000000) return '超过100万需审批';
        return null;
      },
    },

    // 提交前拦截
    beforeSubmit: async (formData) => {
      await saveToServer(formData);
    },
  },
});
```

HookContext 提供的方法：`setFieldValue`、`getFieldValue`、`setFieldDisabled`、`setFieldVisible`、`setFieldRequired`、`setFieldOptions`

---

## 许可证

本项目采用 [MIT](LICENSE) 许可证
