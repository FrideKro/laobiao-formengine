# 控制台大更新设计规范

## 概述

对 LaoBiao FormEngine 控制台进行大更新，新增模板管理模块，重构页面结构，提取可复用组件

### 设计目标

1. 新增模板管理模块，支持完整 CRUD、分类、标签、批量操作、导入导出
2. 将 creator 更名为 editor，功能拆分为独立组件
3. 提取 FormViewer 为共享组件，editor 复用它
4. 引入 shadcn/ui 组件库
5. 采用模块化架构，便于后续扩展

> **注**：版本管理功能（历史版本、回滚）不在本次迭代范围内，后续扩展

### 技术选型

- **UI 组件库**：shadcn/ui（已配置）
- **路由**：Next.js App Router
- **布局**：侧边栏导航
- **状态管理**：React Hooks（局部状态）
- **数据库**：SQLite + Drizzle ORM（Phase 1 已完成，见 `src/lib/db/schema.ts`）
- **API**：RESTful `/api/templates`（Phase 1 已完成）

### 数据模型

数据库 schema 已在 Phase 1 实现，模板表核心字段：

| 字段        | 类型          | 说明                    |
| ----------- | ------------- | ----------------------- |
| id          | text (PK)     | 唯一标识                |
| name        | text (unique) | 模板名称                |
| docType     | text          | 文档类型                |
| docTitle    | text          | 文档标题                |
| description | text          | 描述                    |
| category    | text          | 分类                    |
| tags        | text (JSON)   | 标签数组                |
| version     | integer       | 版本号                  |
| status      | text          | 状态（draft/published） |
| schemaJson  | text          | Schema JSON             |
| createdAt   | text          | 创建时间                |
| updatedAt   | text          | 更新时间                |

详细的 schema 定义见 `src/lib/db/schema.ts`，API 路由见 `src/app/api/templates/`

### Creator 迁移策略

现有 `/creator` 页面将逐步迁移：

1. **第一阶段**：新建 `/templates` 和 `/templates/new` 路由，新旧并存
2. **第二阶段**：将 creator 中的核心组件（SchemaList、ChatPanel、PreviewerPanel）重构为独立组件
3. **第三阶段**：将 `/creator` 重定向到 `/templates`，移除旧路由

迁移期间旧路由通过 `redirect()` 保持兼容，不会产生死链

---

## 架构设计

### 整体架构

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # 根布局（包含侧边栏）
│   ├── page.tsx                  # 重定向到 /dashboard
│   ├── dashboard/                # 首页（仪表盘）
│   │   └── page.tsx
│   ├── editor/                   # 表单编辑器（原 creator）
│   │   └── page.tsx
│   ├── templates/                # 模板管理
│   │   └── page.tsx
│   ├── data/                     # 数据管理
│   │   └── page.tsx
│   ├── analytics/                # 统计分析
│   │   └── page.tsx
│   ├── settings/                 # 系统设置
│   │   └── page.tsx
│   └── api/                      # API 路由
│       ├── templates/
│       ├── schemas/
│       └── ai/
├── modules/                      # 功能模块
│   ├── dashboard/                # 仪表盘模块
│   ├── editor/                   # 编辑器模块
│   ├── templates/                # 模板管理模块
│   ├── data/                     # 数据管理模块
│   ├── analytics/                # 统计分析模块
│   └── settings/                 # 系统设置模块
├── components/                   # 共享组件
│   ├── ui/                       # UI 基础组件
│   ├── layout/                   # 布局组件
│   │   ├── Sidebar.tsx           # 侧边栏
│   │   └── Header.tsx            # 顶部栏
│   ├── form-engine/              # 表单引擎组件
│   │   ├── FormViewer.tsx        # 表单预览（只读）
│   │   └── FormEditor.tsx        # 表单编辑器（复用 FormViewer）
│   └── shared/                   # 其他共享组件
├── hooks/                        # 共享 hooks
├── lib/                          # 工具库
│   ├── db/                       # 数据库
│   ├── form-engine/              # 表单引擎核心
│   └── utils/                    # 工具函数
└── types/                        # 类型定义
```

### 模块结构

```
modules/templates/
├── components/                   # 模块组件
│   ├── TemplateList.tsx          # 模板列表
│   ├── TemplateDetail.tsx        # 模板详情
│   ├── TemplateEditor.tsx        # 模板编辑器
│   └── TemplatePreview.tsx       # 模板预览
├── hooks/                        # 模块 hooks
│   ├── useTemplates.ts           # 模板数据管理
│   └── useTemplateEditor.ts      # 编辑器状态管理
├── api/                          # 模块 API
│   └── template-api.ts           # API 调用
├── types/                        # 模块类型
│   └── template.ts               # 类型定义
└── index.ts                      # 模块入口
```

---

## 模块划分

### 模块清单

| 模块       | 路由                   | 功能                            | 优先级 |
| ---------- | ---------------------- | ------------------------------- | ------ |
| 仪表盘     | `/dashboard`           | 首页，展示概览信息              | P1     |
| 模板管理   | `/templates`           | 模板 CRUD、分类、标签、批量操作 | P1     |
| 表单编辑器 | `/templates/edit/[id]` | 编辑模板（通过模板管理进入）    | P1     |
| 数据管理   | `/data`                | 表单数据查看、导出              | P2     |
| 统计分析   | `/analytics`           | 使用统计、数据分析              | P3     |
| 系统设置   | `/settings`            | 应用配置、偏好设置              | P2     |

### 页面流程

```
/dashboard           → 仪表盘（概览）
/templates           → 模板列表（管理视图）
/templates/new       → 新建模板（编辑视图）
/templates/edit/[id] → 编辑模板（编辑视图）
/templates/view/[id] → 预览模板（预览视图）
```

### 模块依赖关系

```
┌─────────────────────────────────────────────────────┐
│                    共享层                           │
│  components/  hooks/  lib/  types/                  │
└─────────────────────────────────────────────────────┘
         ↑                     ↑
┌────────────┐           ┌─────────────┐
│  仪表盘    │           │  模板管理   │
│  模块      │           │  模块       │
└────────────┘           └─────────────┘
                                ↑
                         ┌─────────────┐
                         │  表单编辑器 │
                         │  (子模块)   │
                         └─────────────┘
```

### 模板管理模块视图

1. **列表视图**（默认）
   - 模板列表（分页、搜索、筛选）
   - 批量操作
   - 快速操作（编辑、预览、删除）

2. **编辑视图**（新增/编辑）
   - 复用 FormViewer 组件
   - AI 对话生成 Schema
   - JSON 编辑器
   - 保存/导出功能

3. **预览视图**
   - 只读表单预览
   - 导出功能

---

## 侧边栏导航

### 侧边栏结构

```
┌─────────────────────────────────────────────────────┐
│  LAO BIAO                              [收起按钮]   │
│  表单引擎                                           │
├─────────────────────────────────────────────────────┤
│                                                     │
│  仪表盘                                             │
│                                                     │
│  模板管理                                           │
│     ├─ 全部模板                                     │
│     ├─ 新建模板                                     │
│     └─ 分类管理                                     │
│                                                     │
│  ─────────────────────────────────────────────────  │
│                                                     │
│  设置                                               │
│  帮助                                               │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### 侧边栏功能

1. **品牌标识**
   - 显示应用名称「LAO BIAO」
   - 显示副标题「表单引擎」
   - 支持收起/展开

2. **主导航**
   - 仪表盘：展示概览信息
   - 模板管理：展开显示子菜单
     - 全部模板：模板列表
     - 新建模板：创建新模板
     - 分类管理：管理模板分类

3. **底部导航**
   - 设置：应用配置
   - 帮助：帮助文档

### 交互行为

1. **收起状态**
   - 只显示图标
   - 悬停显示工具提示
   - 宽度：64px

2. **展开状态**
   - 显示图标和文字
   - 宽度：256px

3. **响应式**
   - 桌面端：默认展开
   - 移动端：默认收起，点击展开

4. **当前页面高亮**
   - 主导航项高亮
   - 子菜单展开时父菜单高亮

---

## 模板管理模块

### 页面结构

```
┌─────────────────────────────────────────────────────┐
│  侧边栏  │  模板管理                                │
│          │  ┌─────────────────────────────────────┐ │
│          │  │  搜索、筛选、批量操作               │ │
│          │  ├─────────────────────────────────────┤ │
│          │  │  模板列表                           │ │
│          │  │  ┌─────┐ ┌─────┐ ┌─────┐            │ │
│          │  │  │模板1│ │模板2│ │模板3│            │ │
│          │  │  └─────┘ └─────┘ └─────┘            │ │
│          │  │  ┌─────┐ ┌─────┐ ┌─────┐            │ │
│          │  │  │模板4│ │模板5│ │模板6│            │ │
│          │  │  └─────┘ └─────┘ └─────┘            │ │
│          │  ├─────────────────────────────────────┤ │
│          │  │  分页                               │ │
│          │  └─────────────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

### 视图切换

1. **列表视图**（默认）
   - 路由：`/templates`
   - 展示所有模板
   - 支持搜索、筛选、分页
   - 批量操作

2. **编辑视图**（新增/编辑）
   - 路由：`/templates/new` 或 `/templates/edit/[id]`
   - 复用 FormEditor 组件
   - AI 对话生成 Schema
   - JSON 编辑器
   - 保存/导出功能

3. **预览视图**
   - 路由：`/templates/view/[id]`
   - 复用 FormViewer 组件
   - 只读预览
   - 导出功能

### 列表视图功能

1. **搜索和筛选**
   - 关键词搜索（名称、标题、描述）
   - 分类筛选
   - 状态筛选（草稿/已发布）
   - 标签筛选

2. **模板卡片**
   - 显示：名称、标题、分类、标签、状态、更新时间
   - 操作：编辑、预览、复制、删除、导出

3. **批量操作**
   - 全选/取消全选
   - 批量删除
   - 批量导出
   - 批量修改状态

4. **分页**
   - 每页数量：12/24/48
   - 页码导航

### 编辑视图功能

1. **表单信息**
   - 名称（必填）
   - 标题（必填）
   - 描述
   - 分类
   - 标签

2. **Schema 编辑**
   - AI 对话生成
   - JSON 编辑器
   - 可视化编辑器（可选）

3. **预览**
   - 实时预览
   - 切换预览模式

4. **操作**
   - 保存
   - 导出 JSON
   - 导出 HTML
   - 复制

### 预览视图功能

1. **表单预览**
   - 只读模式
   - 完整表单展示

2. **操作**
   - 编辑（跳转到编辑视图）
   - 导出 JSON
   - 导出 HTML
   - 复制

---

## 表单编辑器模块

### 页面结构

```
┌───────────────────────────────────────────────────────────────────┐
│  侧边栏  │  编辑模板                                [保存] [导出] │
│          │  ┌───────────────────────────────────────────────────┐ │
│          │  │  名称: [________]  标题: [________]               │ │
│          │  │  描述: [________]  分类: [________]  标签: [tag1] │ │
│          │  ├───────────────────────┬───────────────────────────┤ │
│          │  │                       │                           │ │
│          │  │  编辑器               │  预览                     │ │
│          │  │  [可视化] [JSON]      │  [表单] [数据]            │ │
│          │  │  ┌───────────────┐    │  ┌─────────────────────┐  │ │
│          │  │  │               │    │  │                     │  │ │
│          │  │  │               │    │  │  FormViewer         │  │ │
│          │  │  │  编辑区域     │    │  │  (只读预览)         │  │ │
│          │  │  │               │    │  │                     │  │ │
│          │  │  │               │    │  │                     │  │ │
│          │  │  └───────────────┘    │  │                     │  │ │
│          │  │  ┌───────────────┐    │  │                     │  │ │
│          │  │  │  AI 交互框    │    │  │                     │  │ │
│          │  │  │  [输入框]     │    │  │                     │  │ │
│          │  │  │  状态: 空闲   │    │  │                     │  │ │
│          │  │  └───────────────┘    │  └─────────────────────┘  │ │
│          │  └───────────────────────┴───────────────────────────┘ │
└───────────────────────────────────────────────────────────────────┘
```

### 布局结构

```
┌─────────────────────────────────────────────────────┐
│  顶部区域（少量位置）                               │
│  - 表单信息：名称、标题、描述、分类、标签           │
│  - 操作按钮：保存、导出、取消                       │
├───────────────────────┬─────────────────────────────┤
│                       │                             │
│  左侧                 │  右侧                       │
│  ┌───────────────┐    │  预览                       │
│  │  编辑器       │    │  - 表单预览 TAB             │
│  │  [可视化]     │    │  - 数据结果 TAB             │
│  │  [JSON]       │    │                             │
│  │  ┌─────────┐  │    │  ┌─────────────────┐        │
│  │  │ 编辑    │  │    │  │                 │        │
│  │  │ 区域    │  │    │  │  FormViewer     │        │
│  │  └─────────┘  │    │  │  (只读预览)     │        │
│  │  ┌─────────┐  │    │  │                 │        │
│  │  │ AI 交互 │  │    │  └─────────────────┘        │
│  │  │ 框      │  │    │                             │
│  │  └─────────┘  │    │                             │
│  └───────────────┘    │                             │
│                       │                             │
└───────────────────────┴─────────────────────────────┘
```

### AI 交互框

```
┌──────────────────────────────────┐
│  [输入框] 请描述你想要的表单...  │
│  状态: 正在分析用户意图          │
└──────────────────────────────────┘
```

### 状态信息类型

| 状态   | 显示内容         | 颜色 |
| ------ | ---------------- | ---- |
| 空闲   | 空               | 灰色 |
| 分析中 | 正在分析用户意图 | 蓝色 |
| 生成中 | 正在生成 Schema  | 蓝色 |
| 成功   | 表单更新成功     | 绿色 |
| 错误   | 错误信息         | 红色 |

### 组件结构

```typescript
// src/components/form-engine/FormEditor.tsx
interface FormEditorProps {
  initialSchema?: Schema;
  initialMetadata?: TemplateMetadata;
  onSave: (schema: Schema, metadata: TemplateMetadata) => void;
  onCancel: () => void;
  className?: string;
}

interface TemplateMetadata {
  name: string;
  docTitle: string;
  description?: string;
  category?: string;
  tags?: string[];
}

// 编辑器区域
interface EditorAreaProps {
  schema: Schema;
  mode: 'visual' | 'json';
  onModeChange: (mode: 'visual' | 'json') => void;
  onChange: (schema: Schema) => void;
}

// 预览区域
interface PreviewAreaProps {
  schema: Schema;
  activeTab: 'form' | 'data';
  onTabChange: (tab: 'form' | 'data') => void;
}

// AI 交互框
interface AIPromptProps {
  onSubmit: (prompt: string) => void;
  status: 'idle' | 'analyzing' | 'generating' | 'success' | 'error';
  statusMessage?: string;
}
```

---

## 组件提取

### 提取的组件

| 组件         | 路径                                                | 功能         | 复用场景             |
| ------------ | --------------------------------------------------- | ------------ | -------------------- |
| FormViewer   | `src/components/form-engine/FormViewer.tsx`         | 只读表单预览 | 编辑器、预览页、打印 |
| FormEditor   | `src/components/form-engine/FormEditor.tsx`         | 表单编辑器   | 模板编辑、新建模板   |
| Sidebar      | `src/components/layout/Sidebar.tsx`                 | 侧边栏导航   | 所有页面             |
| TemplateCard | `src/modules/templates/components/TemplateCard.tsx` | 模板卡片     | 模板列表             |
| AIPrompt     | `src/components/shared/AIPrompt.tsx`                | AI 交互框    | 编辑器               |

### FormViewer 组件

```typescript
// src/components/form-engine/FormViewer.tsx
interface FormViewerProps {
  schema: Schema;
  readonly?: boolean;
  data?: Record<string, unknown>;
  onChange?: (data: Record<string, unknown>) => void;
  className?: string;
}

// 功能
-只读表单预览 - 支持数据绑定 - 支持样式自定义 - 支持打印;
```

### FormEditor 组件

```typescript
// src/components/form-engine/FormEditor.tsx
interface FormEditorProps {
  initialSchema?: Schema;
  initialMetadata?: TemplateMetadata;
  onSave: (schema: Schema, metadata: TemplateMetadata) => void;
  onCancel: () => void;
  className?: string;
}

interface TemplateMetadata {
  name: string;
  docTitle: string;
  description?: string;
  category?: string;
  tags?: string[];
}

// 功能
- 表单信息编辑
- Schema 编辑（可视化/JSON）
- AI 交互
- 实时预览
- 保存/导出
```

### Sidebar 组件

```typescript
// src/components/layout/Sidebar.tsx
interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  className?: string;
}

interface SidebarItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  path?: string;
  children?: SidebarItem[];
}

// 功能
-导航菜单 - 收起 / 展开 - 当前页面高亮 - 响应式;
```

### TemplateCard 组件

```typescript
// src/modules/templates/components/TemplateCard.tsx
interface TemplateCardProps {
  template: Template;
  onEdit: (id: string) => void;
  onPreview: (id: string) => void;
  onDelete: (id: string) => void;
  onExport: (id: string) => void;
  className?: string;
}

// 功能
-模板信息展示 - 快速操作按钮 - 选中状态;
```

### AIPrompt 组件

```typescript
// src/components/shared/AIPrompt.tsx
interface AIPromptProps {
  onSubmit: (prompt: string) => void;
  status: 'idle' | 'analyzing' | 'generating' | 'success' | 'error';
  statusMessage?: string;
  placeholder?: string;
  className?: string;
}

// 功能
-用户输入 - 状态显示 - 快捷键支持;
```

---

## shadcn/ui 集成

### 引入的组件

| 组件       | 用途       | 优先级 |
| ---------- | ---------- | ------ |
| Button     | 操作按钮   | P1     |
| Input      | 输入框     | P1     |
| Select     | 下拉选择   | P1     |
| Textarea   | 多行输入   | P1     |
| Card       | 卡片容器   | P1     |
| Tabs       | 标签页切换 | P1     |
| Badge      | 标签展示   | P1     |
| Table      | 数据表格   | P1     |
| Dialog     | 对话框     | P1     |
| Sheet      | 侧边抽屉   | P1     |
| Sidebar    | 侧边栏导航 | P1     |
| ScrollArea | 滚动区域   | P1     |
| Separator  | 分隔符     | P2     |
| Alert      | 提示信息   | P2     |
| Form       | 表单验证   | P2     |

### 引入方式

```bash
# 批量引入
bunx shadcn@latest add button input select textarea card tabs badge table dialog sheet sidebar scroll-area separator alert form
```

---

## 路由结构

### 路由清单

| 路由                   | 页面     | 功能                   | 优先级 |
| ---------------------- | -------- | ---------------------- | ------ |
| `/`                    | 根页面   | 重定向到 `/dashboard`  | P1     |
| `/dashboard`           | 仪表盘   | 首页，展示概览信息     | P1     |
| `/templates`           | 模板管理 | 模板列表（管理视图）   | P1     |
| `/templates/new`       | 新建模板 | 表单编辑器（创建模式） | P1     |
| `/templates/edit/[id]` | 编辑模板 | 表单编辑器（编辑模式） | P1     |
| `/templates/view/[id]` | 预览模板 | 表单预览（只读）       | P1     |
| `/templates/import`    | 导入模板 | 模板导入               | P2     |
| `/settings`            | 系统设置 | 应用配置               | P2     |
| `/help`                | 帮助文档 | 帮助信息               | P3     |

### 路由结构

```
src/app/
├── layout.tsx                    # 根布局（包含侧边栏）
├── page.tsx                      # 重定向到 /dashboard
├── dashboard/
│   └── page.tsx                  # 仪表盘页面
├── templates/
│   ├── page.tsx                  # 模板列表页面
│   ├── new/
│   │   └── page.tsx              # 新建模板页面
│   ├── edit/
│   │   └── [id]/
│   │       └── page.tsx          # 编辑模板页面
│   ├── view/
│   │   └── [id]/
│   │       └── page.tsx          # 预览模板页面
│   └── import/
│       └── page.tsx              # 导入模板页面
├── settings/
│   └── page.tsx                  # 系统设置页面
├── help/
│   └── page.tsx                  # 帮助文档页面
└── api/
    ├── templates/
    │   ├── route.ts              # 模板 CRUD API
    │   ├── [id]/
    │   │   └── route.ts          # 单个模板 API
    │   ├── import/
    │   │   └── route.ts          # 导入模板 API
    │   └── export/
    │       └── [id]/
    │           └── route.ts      # 导出模板 API
    ├── schemas/
    │   └── route.ts              # Schema API（保留兼容）
    └── ai/
        └── route.ts              # AI API
```

---

## 测试策略

### 单元测试

- 组件测试：FormViewer、FormEditor、Sidebar、TemplateCard、AIPrompt
- Hook 测试：useTemplates、useTemplateEditor
- 工具函数测试

### 集成测试

- 页面测试：仪表盘、模板管理、编辑器
- API 测试：模板 CRUD、导入导出
- 路由测试：页面跳转、参数传递

### E2E 测试

- 用户流程：创建模板、编辑模板、预览模板
- 批量操作：选择、删除、导出
- 响应式：桌面端、移动端

---

## 部署考虑

### 开发环境

- 使用 SQLite 数据库
- 自动运行迁移
- 零配置即可启动

### 生产环境

- 建议使用 PostgreSQL
- 手动运行迁移
- 配置环境变量
- 定期备份数据库

---

## 未来扩展

### 可能的扩展点

1. **数据管理模块** — 表单数据查看、导出
2. **统计分析模块** — 使用统计、数据分析
3. **系统设置模块** — 应用配置、偏好设置
4. **用户管理** — 用户认证、权限控制
5. **模板市场** — 公共模板分享和下载
6. **版本管理** — 模板历史版本、回滚（后续迭代）
7. **协作编辑** — 多人同时编辑模板
8. **API 文档** — 自动生成 API 文档

---

## 总结

本设计为 LaoBiao FormEngine 控制台进行了大更新，主要包括：

1. **新增模板管理模块** — 支持完整 CRUD、分类、标签、批量操作、导入导出
2. **重构页面结构** — 采用模块化架构，便于后续扩展
3. **提取可复用组件** — FormViewer、FormEditor、Sidebar 等
4. **引入 shadcn/ui** — 统一 UI 组件库
5. **优化用户体验** — 侧边栏导航、单页面多视图

该设计完全符合项目 CLAUDE.md 中的约束：

- 保持 FormEngine 框架无关
- 避免过度抽象和工程化
- 支持渐进式修改
- 不引入全局状态管理
