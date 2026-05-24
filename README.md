# LaoBiao FormEngine

[![License](https://img.shields.io/github/license/FrideKro/laobiao-formengine)](./LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/FrideKro/laobiao-formengine?style=social)](https://github.com/FrideKro/laobiao-formengine/stargazers)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Status](https://img.shields.io/badge/status-active%20development-orange)](#当前状态)

一个面向业务表单场景的开源项目，包含两部分能力：

- 一个用于管理、编辑、预览和保存模板的 Web 控制台
- 一个可独立构建、可嵌入任意页面的 `FormEngine` 表单渲染引擎

项目的核心工作流很直接：

```text
描述业务需求 -> AI 生成或修改 Schema -> 可视化/JSON 编辑 -> 实时预览 -> 保存模板或独立集成
```

适合这样的场景：

- 合同、申请单、报表、维保单等结构化业务表单
- 需要把表单定义以 JSON 形式沉淀为“模板资产”
- 希望在控制台里编辑模板，同时把运行时引擎嵌入到其他系统
- 希望借助 OpenAI 兼容模型，用自然语言辅助生成 Schema

## 当前状态

> [!WARNING]
> 当前项目仍处于开发阶段，功能、接口、数据结构和部署方式都可能继续调整。
>
> 暂不适合用于生产环境，仅供研究、学习和测试使用。

## 特性概览

### 控制台能力

- 模板列表、搜索、筛选、分页、批量删除
- 新建、编辑、预览表单模板
- 可视化编辑和 JSON 编辑双模式
- AI 辅助生成 / 修改 Schema
- 实时表单预览与数据结果查看
- 模板导入 / 导出
- SQLite 持久化存储

### FormEngine 能力

- 13 种字段类型：`string`、`number`、`boolean`、`date`、`datetime`、`textarea`、`select`、`radio`、`checkbox`、`file`、`object`、`divider`、`description`
- 分区布局，支持 `layout` 栅格列数和字段跨列
- 明细表 `section.type = "table"`，支持动态增删行和汇总
- 字段计算 `computedFrom`
- 条件显示 / 隐藏 `rules`
- Hooks 扩展：`onChange`、`loadOptions`、`validate`、`beforeSubmit`
- 同步 / 异步校验
- 纯 DOM 渲染，不依赖 React 运行

## 项目结构

```text
src/app/                      Next.js 控制台与 API
src/components/form-engine/   编辑器与预览器 UI
src/lib/form-engine/          独立表单引擎核心
src/lib/db/                   SQLite + Drizzle
src/modules/templates/        模板模块
public/schemas/               示例 Schema
examples/standalone.html      独立引用示例
```

## 快速开始

### 1. 克隆并安装

```bash
git clone https://github.com/FrideKro/laobiao-formengine.git
cd laobiao-formengine
bun install
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

默认使用 SQLite，数据库文件路径为：

```bash
./data/form-engine.db
```

### 3. 初始化数据库

```bash
bun run db:push
```

### 4. 启动开发环境

```bash
bun run dev
```

启动后访问 [http://localhost:3000](http://localhost:3000)

## AI 配置

项目内置了一个 OpenAI 兼容接口代理，默认读取以下配置：

- `.env` 中的 `AI_API_URL`、`AI_API_KEY`、`AI_MODEL`
- 或根目录下 `config.json` 的 `ai` 配置

示例：

```json
{
  "ai": {
    "provider": "openai",
    "apiUrl": "https://api.openai.com/v1",
    "apiKey": "${OPENAI_API_KEY}",
    "model": "gpt-4",
    "temperature": 0.7,
    "maxTokens": 4096
  }
}
```

支持任意 OpenAI 兼容服务，只要暴露 `/chat/completions` 接口即可

## 常用脚本

```bash
bun run dev           # 启动开发环境
bun run build         # 构建 Next.js 应用
bun run start         # 启动生产构建
bun run lint          # 运行 Biome 检查
bun run lint:fix      # 自动修复格式问题
bun run db:generate   # 生成 Drizzle 迁移
bun run db:migrate    # 执行迁移
bun run db:push       # 推送 schema 到数据库
bun run build:lib     # 构建独立 FormEngine 库
```

## 路由与 API

### 页面路由

- `/dashboard`：仪表盘
- `/templates`：模板管理
- `/templates/new`：创建模板
- `/templates/edit/[id]`：编辑模板
- `/templates/view/[id]`：只读预览

根路径 `/` 会重定向到 `/dashboard`

### API 路由

- `POST /api/ai`：代理 OpenAI 兼容模型
- `GET /api/templates`：模板列表
- `POST /api/templates`：创建模板
- `GET /api/templates/[id]`：模板详情
- `PUT /api/templates/[id]`：更新模板
- `DELETE /api/templates/[id]`：删除模板
- `POST /api/templates/import`：导入模板
- `GET /api/templates/export/[id]`：导出模板

## Schema 说明

这里的 “Schema” 是项目自定义的表单描述结构，不是标准 JSON Schema Draft 规范

一个最小可用示例：

```json
{
  "docType": "leave_form",
  "docTitle": "请假申请单",
  "sections": [
    {
      "key": "basic",
      "title": "基础信息",
      "layout": 2,
      "fields": [
        {
          "key": "applicant",
          "type": "string",
          "label": "申请人",
          "required": true
        },
        {
          "key": "days",
          "type": "number",
          "label": "请假天数"
        }
      ]
    }
  ]
}
```

常见结构要点：

- 普通分区使用 `sections[].fields`
- 明细表分区使用 `sections[].type = "table"` 和 `sections[].columns`
- 对象字段使用 `type: "object"` 和 `children`
- 计算字段依赖 `computedFrom`
- 条件显示依赖顶层 `rules`

可参考：

- [public/schemas/index.json](public/schemas/index.json)
- [public/schemas/elevator-maintenance-contract.json](public/schemas/elevator-maintenance-contract.json)
- [public/schemas/fire-maintenance-contract.json](public/schemas/fire-maintenance-contract.json)

## 独立构建与嵌入

如果你只想使用运行时引擎，而不是整个控制台，可以单独构建库：

```bash
bun run build:lib
```

输出文件位于 `dist/`：

```text
dist/form-engine.js
dist/form-engine.global.js
dist/form-engine.css
```

最小嵌入示例：

```html
<link rel="stylesheet" href="./form-engine.css" />

<div id="form"></div>
<textarea id="schema" hidden>
{
  "docTitle": "示例表单",
  "sections": []
}
</textarea>
<textarea id="output" hidden></textarea>

<script type="module">
  import { FormEngine } from './form-engine.js';

  const engine = new FormEngine({
    schemaEl: document.getElementById('schema'),
    formEl: document.getElementById('form'),
    outputEl: document.getElementById('output'),
  });

  engine.init();
</script>
```

完整示例见 [examples/standalone.html](examples/standalone.html)

## 开发说明

- 前端框架：Next.js App Router + React 19
- 样式方案：Tailwind CSS 4 + shadcn/ui
- 编辑器：Monaco Editor
- 数据层：Drizzle ORM + better-sqlite3
- 构建工具：Bun + tsup + Biome

当前生产可用的数据库实现是 SQLite。配置层已经为其他数据库类型预留了入口，但运行时尚未真正接入

## License

[MIT](./LICENSE)
