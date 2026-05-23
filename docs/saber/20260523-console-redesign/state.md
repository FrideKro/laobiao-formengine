# state.md

## 项目当前状态

- 当前阶段：Phase 5 - 表单编辑器布局修正（已完成，未提交）
- 当前目标：所有阶段已完成
- 当前负责人：AI Agent
- 最后更新时间：2026-05-24
- 当前分支：develop
- design.md 路径：docs/saber/20260523-console-redesign/design.md
- 恢复任务时是否必须重读 design.md：否

---

# 1. 项目目标（Project Goal）

对 LaoBiao FormEngine 控制台进行大更新：

- 新增模板管理模块（CRUD、分类、标签、批量操作、导入导出）
- 将 creator 更名为 editor，功能拆分为独立组件
- 提取 FormViewer 为共享组件
- 引入 shadcn/ui 组件库
- 采用模块化架构

---

# 2. 设计摘要（Design Summary）

design.md 第 358-475 行定义了表单编辑器模块的页面结构：

- **布局**：上方元数据表单，下方左侧「编辑器(可视化/JSON) + AI交互框」，右侧「预览(表单/数据)」
- **编辑器区域**：左侧，两个标签页（可视化/JSON），下方 AI 交互框
- **预览区域**：右侧，两个标签页（表单预览/数据结果），使用 FormViewer
- **AI 交互框**：简单输入框 + 状态信息（idle/analyzing/generating/success/error），不是对话式

---

# 3. 当前架构（Current Architecture）

## 路由结构

| 路由                   | 状态 | 说明                                 |
| ---------------------- | ---- | ------------------------------------ |
| `/`                    | 307  | 重定向到 `/dashboard`                |
| `/dashboard`           | 200  | 仪表盘页面                           |
| `/templates`           | 200  | 模板列表（搜索、筛选、批量操作）     |
| `/templates/new`       | 200  | 新建模板（EditorPanel + FormViewer） |
| `/templates/edit/[id]` | 200  | 编辑模板（EditorPanel + FormViewer） |
| `/templates/view/[id]` | 200  | 预览模板（FormViewer）               |
| `/creator`             | 307  | 重定向到 `/templates`                |

## 文件结构

```
src/
├── app/
│   ├── layout.tsx                  # 根布局（SidebarProvider + AppSidebar）
│   ├── page.tsx                    # 重定向 /dashboard
│   ├── form-engine.css             # FormEngine 样式
│   ├── dashboard/page.tsx          # 仪表盘
│   ├── templates/
│   │   ├── page.tsx                # 模板列表
│   │   ├── new/page.tsx            # 新建模板（EditorPanel + FormViewer）
│   │   ├── edit/[id]/page.tsx      # 编辑模板（EditorPanel + FormViewer）
│   │   └── view/[id]/page.tsx      # 预览模板（FormViewer）
│   ├── creator/                    # 旧 creator（组件仍保留，页面重定向）
│   │   ├── page.tsx                # redirect("/templates")
│   │   ├── components/
│   │   │   ├── ChatPanel.tsx       # AI 对话界面（保留，模板页面不使用）
│   │   │   ├── Previewer/
│   │   │   │   ├── PreviewerPanel.tsx  # 四标签面板（保留，模板页面不使用）
│   │   │   │   └── VisualEditor.tsx    # 可视化拖拽编辑器（EditorPanel 复用）
│   │   │   ├── HelpMenu.tsx
│   │   │   └── SchemaList.tsx
│   │   ├── hooks/useChat.ts        # AI 聊天 hook（保留，模板页面不使用）
│   │   └── data/schema-templates.ts
│   └── api/
│       ├── templates/route.ts      # 模板 CRUD API
│       ├── templates/[id]/route.ts  # 单个模板 API
│       ├── templates/export/[id]/route.ts
│       ├── templates/import/route.ts
│       ├── schemas/route.ts        # Schema API（保留兼容）
│       └── ai/route.ts             # AI API
├── modules/templates/
│   ├── api/template-api.ts         # API 客户端
│   ├── hooks/useTemplates.ts       # 模板列表 hook
│   ├── hooks/useTemplateEditor.ts  # 编辑器 hook（自动验证同步）
│   ├── components/TemplateCard.tsx  # 模板卡片
│   └── types/template.ts           # 类型定义
├── components/
│   ├── ui/                         # shadcn/ui 组件（19 个）
│   ├── layout/AppSidebar.tsx       # 侧边栏
│   ├── form-engine/
│   │   ├── EditorPanel.tsx         # 新：编辑器面板（可视化/JSON + AIPrompt）
│   │   ├── FormPreview.tsx         # 表单渲染
│   │   ├── FormViewer.tsx          # 表单预览（tabs）
│   │   ├── FormEditor.tsx          # 旧简化编辑器（保留）
│   │   └── JsonEditor.tsx          # Monaco JSON 编辑器
│   └── shared/AIPrompt.tsx         # AI 交互框（简单输入+状态）
└── lib/
    ├── form-engine/                # 核心引擎（框架无关）
    ├── db/                         # SQLite + Drizzle ORM
    ├── repositories/               # 数据仓库
    └── services/                   # 业务服务
```

## 编辑器页面布局（匹配 design.md）

```
┌─────────────────────────────────────────────────────┐
│  顶部操作栏：[←返回] 编辑模板              [保存]  │
├─────────────────────────────────────────────────────┤
│  元数据表单：名称 | 标题 | 类型 | 分类              │
├───────────────────────────┬─────────────────────────┤
│  左侧 EditorPanel         │  右侧 FormViewer        │
│  ┌─────────────────────┐  │  ┌───────────────────┐  │
│  │ [可视化] [JSON]     │  │  │ [表单] [数据]     │  │
│  │ ┌─────────────────┐ │  │  │ ┌───────────────┐ │  │
│  │ │ 编辑区域        │ │  │  │ │ FormViewer    │ │  │
│  │ │ (VisualEditor   │ │  │  │ │ (只读预览)    │ │  │
│  │ │  或 JsonEditor) │ │  │  │ │               │ │  │
│  │ └─────────────────┘ │  │  │ │               │ │  │
│  │ ┌─────────────────┐ │  │  │ │               │ │  │
│  │ │ AI 交互框       │ │  │  │ │               │ │  │
│  │ │ 状态: 空闲      │ │  │  │ │               │ │  │
│  │ │ [输入框]        │ │  │  │ │               │ │  │
│  │ └─────────────────┘ │  │  │ └───────────────┘ │  │
│  └─────────────────────┘  │  └───────────────────┘  │
└───────────────────────────┴─────────────────────────┘
```

## 技术栈

- Next.js 16.2.6 (App Router)
- React 19.2.6
- Tailwind CSS 4.3.0
- shadcn/ui（手动安装的组件）
- @dnd-kit/core + @dnd-kit/sortable（VisualEditor 拖拽）
- @monaco-editor/react（JsonEditor）
- Drizzle ORM + better-sqlite3（数据库）
- Biome（代码检查）

---

# 4. 当前约束（Current Constraints）

- `src/lib/form-engine/*` 必须保持框架无关（不引入 React）
- 使用 Bun 作为包管理器
- 使用 Biome 进行代码检查
- 不引入全局状态管理
- creator 组件（VisualEditor、ChatPanel 等）直接复用，不修改内部实现
- TypeScript 有 11 个预存错误（后端文件），不影响前端

---

# 5. 已完成内容（Completed）

## 已提交（git）

- [x] Phase 1：基础架构搭建（commit `49c5d45`）
- [x] Phase 2：模板管理模块（commit `cdd689c`）
- [x] Phase 3：表单编辑器模块（commit `a006765`）
- [x] Phase 4：Creator 迁移（commit `81f36a4`）

## 未提交（工作区修改）

- [x] Phase 5：表单编辑器布局修正
  - [x] 创建 EditorPanel 组件（`src/components/form-engine/EditorPanel.tsx`）
  - [x] /templates/new 使用 EditorPanel + FormViewer 布局
  - [x] /templates/edit/[id] 使用 EditorPanel + FormViewer 布局
  - [x] useTemplateEditor 添加 useEffect 自动验证同步 editorValue → schemaJson
  - [x] API 响应格式修复（templates→data 字段映射）
  - [x] useChat 添加 storageKey 参数（保留，模板页面不使用 useChat）

## 未提交文件清单

| 文件                                               | 修改内容                                       |
| -------------------------------------------------- | ---------------------------------------------- |
| `src/components/form-engine/EditorPanel.tsx`       | **新增**：编辑器面板（可视化/JSON + AIPrompt） |
| `src/app/api/templates/route.ts`                   | API 响应格式修复                               |
| `src/app/api/templates/[id]/route.ts`              | API 响应格式修复                               |
| `src/modules/templates/hooks/useTemplateEditor.ts` | 添加 useEffect 自动验证同步                    |
| `src/app/creator/hooks/useChat.ts`                 | 添加 storageKey 参数                           |
| `src/app/templates/new/page.tsx`                   | EditorPanel + FormViewer 布局                  |
| `src/app/templates/edit/[id]/page.tsx`             | EditorPanel + FormViewer 布局                  |
| `docs/saber/20260523-console-redesign/state.md`    | 状态更新                                       |

---

# 6. 当前进行中（In Progress）

- 无（Phase 5 已完成，等待提交）

---

# 7. 当前阻塞问题（Current Blockers）

无

---

# 8. 验证结果（Validation）

- [x] 所有页面 HTTP 200：/dashboard、/templates、/templates/new、/templates/edit/[id]、/templates/view/[id]
- [x] 重定向正常：/ → /dashboard (307)、/creator → /templates (307)
- [x] 修改的文件无 TypeScript 编译错误
- [x] API 返回正确格式：`{data: [...], total, page, limit}`

---

# 9. 风险（Risks）

- EditorPanel 中 VisualEditor 的 parsedSchema 通过 IIFE 计算，每次渲染都重新解析 JSON，大 schema 可能有性能问题
- useTemplateEditor 的 useEffect 在 editorValue 每次变化时验证 schema，频繁编辑可能产生大量验证调用
- creator 组件仍在 `src/app/creator/` 目录下，被 EditorPanel 引用，路径耦合

---

# 10. 技术债务（Technical Debt）

- `src/app/creator/components/` 组件仍在 creator 目录下，但被 EditorPanel 引用
- FormEditor.tsx（旧简化版）和 PreviewerPanel.tsx 当前未被模板页面使用
- TypeScript 11 个预存错误（后端文件）

---

# 11. 架构决策记录（ADR References）

- ADR-001：选择 SQLite 作为默认数据库
- ADR-002：选择 Drizzle ORM 作为数据访问层
- ADR-005：引入 shadcn/ui 组件库
- ADR-006：采用模块化架构（src/modules/）

---

# 12. AI 执行规则（AI Execution Rules）

- 不允许一次性重构整个系统
- 不允许提前抽象
- 优先实现最小闭环
- 优先可验证代码
- 每次完成后必须更新本文件
- 禁止静默更改架构
