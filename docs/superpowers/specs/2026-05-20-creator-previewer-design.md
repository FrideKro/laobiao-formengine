# Creator + Previewer 设计文档

## 概述

构建一个 AI 驱动的表单 Schema 创建工具，帮助业务人员通过自然语言对话生成、编辑和预览 FormEngine 表单 Schema。

### 核心价值

- **降低门槛**：业务人员无需了解 JSON Schema 语法，通过对话即可创建表单
- **提高效率**：AI 自动分析需求文档，快速生成可用的 schema
- **实时预览**：所见即所得，编辑即时反映到表单预览

### 目标用户

业务人员（非技术人员），需要创建 OA 审批表单、数据录入表单等，但不具备 JSON Schema 技术背景。

---

## 架构设计

### 整体架构

```
┌────────────────────────────────────────────────────────────┐
│                    Creator + Previewer                     │
│                    (/creator 路由)                         │
├────────────────────────────────────────────────────────────┤
│  ┌─────────────────────┐  ┌─────────────────────────────┐  │
│  │      Creator        │  │       Previewer             │  │
│  │  (对话式 AI 交互)   │  │  (可视化 + 代码 + 预览)     │  │
│  │                     │  │                             │  │
│  │  ┌───────────────┐  │  │  ┌───────────────────────┐  │  │
│  │  │ 对话面板      │  │  │  │ 模式切换              │  │  │
│  │  │ - 消息列表    │  │  │  │ - 可视化编辑          │  │  │
│  │  │ - 输入框      │  │  │  │ - JSON 代码           │  │  │
│  │  │ - 文件上传    │  │  │  │ - 表单预览            │  │  │
│  │  └───────────────┘  │  │  └───────────────────────┘  │  │
│  └─────────────────────┘  └─────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │  AI API 代理     │
                    │  (OpenAI 兼容)   │
                    └──────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │       LLM        │
                    │ (Claude/GPT/等)  │
                    └──────────────────┘
```

### 路由结构

```
src/app/
├── page.tsx              # 现有开发预览页面（保持不变）
├── creator/
│   └── page.tsx          # Creator + Previewer 主页面
└── api/
    └── ai/
        └── route.ts      # AI API 代理（处理 CORS 和流式响应）
```

---

## 功能设计

### 1. Creator（对话式 AI 交互）

#### 1.1 输入方式

**文本输入**

- 输入框：支持多行文本输入
- 快捷提示：提供常见表单类型的快速输入模板

**文件上传**

- 支持格式：Word (.docx)、PDF、纯文本 (.txt)、Markdown (.md)
- 文件大小限制：10MB
- 上传后自动提取文本内容发送给 AI

#### 1.2 对话流程

**初始生成流程**

```
用户上传文档/输入需求
    ↓
AI 分析需求，提出确认问题（1-3 个）
    ↓
用户确认或补充
    ↓
AI 生成 Schema
    ↓
右侧 Previewer 实时显示
```

**对话编辑流程**

```
用户：把请假类型改成下拉选择
AI：已更新，请假类型字段已改为下拉选择
    ↓
右侧 Previewer 实时更新

用户：添加一个附件上传字段
AI：已添加附件字段，请问放在哪个分区？
用户：放在请假详情分区
AI：已添加到请假详情分区
    ↓
右侧 Previewer 实时更新
```

#### 1.3 AI 提示词设计

**系统提示词**

- 角色定义：表单 Schema 生成专家
- 能力说明：理解业务需求，生成符合 FormEngine 规范的 JSON Schema
- 输出格式：要求输出标准 JSON 格式

**上下文管理**

- 维护完整的对话历史
- 每次编辑时携带当前 Schema 状态
- 支持多轮对话上下文

### 2. Previewer（可视化 + 代码 + 预览）

#### 2.1 三种模式

**可视化编辑模式**

- 字段列表：以卡片形式展示所有字段
- 拖拽排序：支持字段拖拽调整顺序
- 属性面板：点击字段打开属性配置面板
- 分区管理：支持添加、删除、重命名分区
- 布局调整：支持调整分区列数（1-4 列）

**JSON 代码模式**

- 代码编辑器：使用 Monaco Editor 或 CodeMirror
- 语法高亮：JSON 语法高亮
- 格式化：一键格式化 JSON
- 校验：实时校验 JSON 格式和 Schema 规范
- 错误提示：显示具体的错误位置和修复建议

**表单预览模式**

- 实时渲染：使用 FormEngine 渲染当前 Schema
- 交互测试：支持填写表单、测试交互逻辑
- 数据收集：可查看收集的表单数据
- 响应式：支持不同屏幕尺寸预览

#### 2.2 模式切换

- 三种模式之间无缝切换
- 切换时自动同步数据
- 编辑任一模式都会实时更新其他模式

### 3. 数据流

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Creator   │ ──▶│  Schema     │ ──▶│  Previewer  │
│  (AI 生成)  │     │  (状态)     │     │  (渲染)     │
└─────────────┘     └─────────────┘     └─────────────┘
                          │
                          ▼
                    ┌─────────────┐
                    │  保存/导出  │
                    └─────────────┘
```

**Schema 状态管理**

- 使用 React Context 或 Zustand 管理 Schema 状态
- 所有模式共享同一个 Schema 状态
- 状态变更时自动触发重新渲染

---

## AI 集成

### 配置方式

**配置文件**：`config.json`（项目根目录）

```json
{
  "ai": {
    "provider": "openai",
    "apiUrl": "https://api.openai.com/v1",
    "apiKey": "${OPENAI_API_KEY}",
    "model": "gpt-4",
    "temperature": 0.7,
    "maxTokens": 4096,
    "prompts": {
      "system": "你是一个表单 Schema 生成专家...",
      "generate": "根据以下需求生成表单 Schema：",
      "edit": "根据以下指令修改当前 Schema："
    }
  }
}
```

**环境变量支持**

- 配置文件中可使用 `${ENV_VAR}` 语法引用环境变量
- 环境变量优先级高于配置文件
- 敏感信息（API Key）建议使用环境变量

**环境变量列表**

| 变量名           | 说明          | 示例                        |
| ---------------- | ------------- | --------------------------- |
| `AI_API_URL`     | AI API 地址   | `https://api.openai.com/v1` |
| `AI_API_KEY`     | AI API Key    | `sk-xxxxxxxxxxxx`           |
| `AI_MODEL`       | 模型名称      | `gpt-4`                     |
| `AI_TEMPERATURE` | 温度参数      | `0.7`                       |
| `AI_MAX_TOKENS`  | 最大 token 数 | `4096`                      |

### 配置优先级

1. 环境变量（最高优先级）
2. 配置文件中的值
3. 默认值（最低优先级）

### 配置加载逻辑

```typescript
interface AIConfig {
  provider: string;
  apiUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

function loadAIConfig(): AIConfig {
  // 1. 读取配置文件
  const fileConfig = readConfigFile('config.json');

  // 2. 解析环境变量引用
  const resolvedConfig = resolveEnvVars(fileConfig.ai);

  // 3. 环境变量覆盖
  return {
    provider: process.env.AI_PROVIDER || resolvedConfig.provider || 'openai',
    apiUrl: process.env.AI_API_URL || resolvedConfig.apiUrl,
    apiKey: process.env.AI_API_KEY || resolvedConfig.apiKey,
    model: process.env.AI_MODEL || resolvedConfig.model || 'gpt-4',
    temperature: Number(process.env.AI_TEMPERATURE) || resolvedConfig.temperature || 0.7,
    maxTokens: Number(process.env.AI_MAX_TOKENS) || resolvedConfig.maxTokens || 4096,
  };
}
```

### API 调用

**OpenAI 兼容协议**

```
POST /v1/chat/completions
```

**请求格式**

```json
{
  "model": "gpt-4",
  "messages": [
    { "role": "system", "content": "系统提示词（从配置读取）" },
    { "role": "user", "content": "用户消息" }
  ],
  "temperature": 0.7,
  "max_tokens": 4096,
  "stream": true
}
```

**响应处理**

- 流式响应：使用 SSE (Server-Sent Events) 接收
- 解析响应：提取 AI 生成的 Schema JSON
- 错误处理：处理 API 调用失败、超时等情况

### 提示词配置

**配置文件结构**

```json
{
  "ai": {
    "provider": "openai",
    "apiUrl": "https://api.openai.com/v1",
    "apiKey": "${OPENAI_API_KEY}",
    "model": "gpt-4",
    "temperature": 0.7,
    "maxTokens": 4096,
    "prompts": {
      "system": "你是一个表单 Schema 生成专家...",
      "generate": "根据以下需求生成表单 Schema：",
      "edit": "根据以下指令修改当前 Schema："
    }
  }
}
```

**提示词类型**

| 提示词     | 说明       | 使用场景           |
| ---------- | ---------- | ------------------ |
| `system`   | 系统提示词 | 定义 AI 角色和能力 |
| `generate` | 生成提示词 | 首次生成 Schema    |
| `edit`     | 编辑提示词 | 修改现有 Schema    |

**默认系统提示词**

```
你是一个表单 Schema 生成专家。你的任务是根据用户的需求描述，生成符合 FormEngine 规范的 JSON Schema。

## 输出格式要求

1. 输出必须是有效的 JSON 格式
2. 必须包含 docType、docTitle、sections 字段
3. 每个 section 必须有 key、title、fields 字段
4. 每个 field 必须有 key、type 字段

## 支持的字段类型

- string: 单行文本
- number: 数字
- boolean: 开关
- date: 日期
- datetime: 日期时间
- textarea: 多行文本
- select: 下拉选择
- radio: 单选
- checkbox: 多选
- file: 文件上传
- object: 嵌套对象
- divider: 分隔线
- description: 说明文本

## 输出示例

{
  "docType": "leave_request",
  "docTitle": "请假申请表",
  "sections": [
    {
      "key": "basic",
      "title": "基本信息",
      "layout": 2,
      "fields": [
        { "key": "applicant", "type": "string", "label": "申请人", "required": true }
      ]
    }
  ]
}
```

**提示词变量支持**

- 提示词中可使用 `${variable}` 语法引用变量
- 支持的变量：`currentSchema`（当前 Schema JSON）、`userInput`（用户输入）

---

## 界面设计

### 页面布局

```
┌─────────────────────────────────────────────────────────────┐
│  Header: Creator + Previewer           [保存] [导出] [重置] │
├───────────────────────────┬─────────────────────────────────┤
│                           │                                 │
│        Creator            │         Previewer               │
│     (左侧 40%)            │        (右侧 60%)               │
│                           │                                 │
│  ┌─────────────────────┐  │  ┌───────────────────────────┐  │
│  │ 对话历史            │  │  │ [可视化] [JSON] [预览]    │  │
│  │                     │  │  ├───────────────────────────┤  │
│  │ AI: 请描述您的需求  │  │  │                           │  │
│  │                     │  │  │   (内容区域)              │  │
│  │ 用户: 我需要...     │  │  │                           │  │
│  │                     │  │  │                           │  │
│  │ AI: 好的，已生成... │  │  │                           │  │
│  │                     │  │  │                           │  │
│  └─────────────────────┘  │  └───────────────────────────┘  │
│  ┌─────────────────────┐  │                                 │
│  │ [上传文件] [输入...]│  │                                 │
│  └─────────────────────┘  │                                 │
│                           │                                 │
└───────────────────────────┴─────────────────────────────────┘
```

### 响应式设计

- **桌面端**：左右分栏布局
- **平板端**：左右分栏，可拖拽调整比例
- **移动端**：上下布局，Creator 在上，Previewer 在下

### 交互细节

**Creator 区域**

- 消息气泡：用户消息靠右，AI 消息靠左
- 流式显示：AI 响应逐字显示
- 加载状态：显示 AI 正在思考的动画
- 文件上传：支持拖拽上传和点击上传

**Previewer 区域**

- 模式切换：Tab 形式切换三种模式
- 可视化编辑：
  - 字段卡片：显示字段名、类型、是否必填
  - 拖拽手柄：字段左侧显示拖拽手柄
  - 属性面板：右侧滑出或弹窗显示
- JSON 编辑：
  - 行号显示
  - 语法高亮
  - 错误波浪线提示
- 表单预览：
  - 真实表单渲染
  - 可填写测试
  - 数据输出面板

---

## 技术实现

### 依赖库

**新增依赖**

- `@monaco-editor/react`：JSON 代码编辑器
- `react-beautiful-dnd`：拖拽排序
- `zustand`：状态管理（或使用 React Context）
- `lucide-react`：图标库（已有）

**现有依赖复用**

- `FormEngine`：表单预览渲染
- `Tailwind CSS`：样式
- `shadcn/ui`：UI 组件

### 核心组件

```
src/app/creator/
├── page.tsx                    # 主页面
├── components/
│   ├── Creator/
│   │   ├── ChatPanel.tsx       # 对话面板
│   │   ├── MessageList.tsx     # 消息列表
│   │   ├── MessageBubble.tsx   # 消息气泡
│   │   ├── InputBar.tsx        # 输入栏
│   │   └── FileUpload.tsx      # 文件上传
│   ├── Previewer/
│   │   ├── PreviewerPanel.tsx  # 预览器主面板
│   │   ├── ModeTabs.tsx        # 模式切换
│   │   ├── VisualEditor.tsx    # 可视化编辑器
│   │   ├── JsonEditor.tsx      # JSON 编辑器
│   │   └── FormPreview.tsx     # 表单预览
│   └── shared/
│       ├── SchemaContext.tsx   # Schema 状态管理
│       └── AIClient.ts        # AI API 客户端
└── hooks/
    ├── useChat.ts              # 对话逻辑
    ├── useSchema.ts            # Schema 操作
    └── useAI.ts                # AI API 调用
```

### API 路由

```
src/app/api/
└── ai/
    └── route.ts                # AI API 代理
```

**代理原因**

- 避免前端暴露 API Key
- 处理 CORS 问题
- 统一错误处理
- 支持流式响应

---

## 数据模型

### Schema 状态

```typescript
interface SchemaState {
  docType: string;
  docTitle: string;
  sections: Section[];
  calculations?: CalculationDef[];
  rules?: RuleDef[];
}
```

### 对话消息

```typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  schema?: SchemaState; // AI 生成的 Schema（仅 assistant 消息）
}
```

### AI 配置

```typescript
interface AIConfig {
  provider: string; // AI 提供商（openai、claude 等）
  apiUrl: string; // API 地址
  apiKey: string; // API Key
  model: string; // 模型名称
  temperature: number; // 温度参数
  maxTokens: number; // 最大 token 数
}
```

---

## 保存与导出

### 保存功能

- **保存到项目**：将 Schema 保存为 JSON 文件到 `public/schemas/` 目录
- **自动命名**：根据 docType 自动生成文件名
- **版本管理**：支持覆盖保存或创建新版本

### 导出功能

- **导出 JSON**：下载 Schema 为 JSON 文件
- **导出到剪贴板**：复制 Schema JSON 到剪贴板
- **生成代码**：生成 FormEngine 初始化代码片段

---

## 错误处理

### AI 错误

- **API 调用失败**：显示错误提示，支持重试
- **响应解析失败**：提示用户重新描述需求
- **生成的 Schema 无效**：显示具体错误，支持手动修正

### 编辑错误

- **JSON 格式错误**：实时提示错误位置
- **Schema 规范错误**：显示违反的规范和修复建议
- **字段 key 重复**：自动检测并提示

### 预览错误

- **Schema 加载失败**：显示错误信息
- **渲染异常**：捕获异常并显示友好提示

---

## 后续扩展

### P0（核心功能）

- [ ] 基础对话生成
- [ ] 可视化编辑器
- [ ] JSON 编辑器
- [ ] 表单预览
- [ ] 保存/导出

### P1（增强功能）

- [ ] 历史对话管理
- [ ] Schema 模板库
- [ ] 批量字段操作
- [ ] 撤销/重做

### P2（高级功能）

- [ ] 多人协作
- [ ] Schema 版本对比
- [ ] 批量导入导出

---

## 部署与配置

### Docker 部署

**Dockerfile 结构**

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

**Docker Compose 配置**

```yaml
version: '3.8'
services:
  creator:
    build: .
    ports:
      - '3000:3000'
    environment:
      - AI_API_URL=${AI_API_URL}
      - AI_API_KEY=${AI_API_KEY}
      - AI_MODEL=${AI_MODEL}
    volumes:
      - ./schemas:/app/public/schemas
      - ./config.json:/app/config.json
```

### 环境变量配置

| 变量名       | 说明        | 示例                        |
| ------------ | ----------- | --------------------------- |
| `AI_API_URL` | AI API 地址 | `https://api.openai.com/v1` |
| `AI_API_KEY` | AI API Key  | `sk-xxxxxxxxxxxx`           |
| `AI_MODEL`   | 模型名称    | `gpt-4`                     |
| `PORT`       | 服务端口    | `3000`（默认）              |

**配置方式**

- 开发环境：`.env.local` 文件
- 生产环境：Docker 环境变量或 `.env` 文件

### 网络部署

- **内网发布**：部署在内网环境，通过内网 IP 访问
- **IP 限制**：通过网络层或反向代理限制可访问 IP
- **无权限控制**：暂不实现用户登录和权限管理

---

## 存储设计

### 存储架构

```
src/lib/storage/
├── index.ts              # 存储接口定义
├── local-storage.ts      # 本地文件存储实现
└── types.ts              # 存储类型定义
```

### 存储接口

```typescript
interface SchemaStorage {
  // 保存 Schema
  save(name: string, schema: SchemaState): Promise<void>;
  // 读取 Schema
  load(name: string): Promise<SchemaState>;
  // 列出所有 Schema
  list(): Promise<SchemaInfo[]>;
  // 删除 Schema
  delete(name: string): Promise<void>;
  // 重命名 Schema
  rename(oldName: string, newName: string): Promise<void>;
}

interface SchemaInfo {
  name: string;
  docType: string;
  docTitle: string;
  updatedAt: string;
  createdAt: string;
}
```

### 本地文件存储

**存储位置**

- 开发环境：`./schemas/` 目录
- 生产环境：Docker 挂载卷 `/app/public/schemas/`

**文件命名**

```
schemas/
├── leave_request.json      # 请假申请表
├── expense_report.json     # 费用报销单
├── purchase_request.json   # 采购申请
└── index.json              # Schema 列表索引
```

**index.json 格式**

```json
{
  "schemas": [
    {
      "name": "leave_request",
      "docType": "leave_request",
      "docTitle": "请假申请表",
      "updatedAt": "2026-05-20T10:00:00Z",
      "createdAt": "2026-05-20T10:00:00Z"
    }
  ]
}
```

### 扩展性设计

**接口抽象**

- 所有存储操作通过 `SchemaStorage` 接口
- 本地存储是默认实现
- 未来可添加数据库实现（PostgreSQL、MongoDB 等）

**切换方式**

```typescript
// 环境变量控制存储类型
const storageType = process.env.STORAGE_TYPE || 'local';

const storage: SchemaStorage = storageType === 'database' ? new DatabaseStorage() : new LocalStorage();
```

**数据库实现预留**

```typescript
class DatabaseStorage implements SchemaStorage {
  // 实现相同的接口方法
  // 可使用 Prisma、Drizzle 等 ORM
}
```

---

## 已确认事项

| 事项         | 决策              | 说明                                         |
| ------------ | ----------------- | -------------------------------------------- |
| AI API       | OpenAI 兼容协议   | 通过配置文件 + 环境变量配置                  |
| 配置方式     | JSON 配置文件     | 支持 `${ENV_VAR}` 语法引用环境变量           |
| 提示词配置   | 可配置            | 系统提示词、生成提示词、编辑提示词均可自定义 |
| 部署方式     | Docker            | 容器化部署，便于管理                         |
| 存储方式     | 本地文件          | 暂用本地文件，接口抽象便于扩展               |
| 权限控制     | 无                | 内网发布，IP 限制                            |
| 并发控制     | 无                | 暂不处理，未来可加锁机制                     |
| 文件命名     | 自动生成 + 可修改 | 默认用 docType，用户可修改文件名             |
| 界面风格     | 简洁实用          | 功能优先，不过度设计                         |
| 预览交互     | 可填写 + 数据输出 | 完整测试能力，可查看收集的 JSON 数据         |
| 可视化编辑器 | 完整版            | 拖拽排序、属性配置、条件规则、计算字段       |
| 对话历史     | 单次会话          | 刷新页面清空对话，简单直接                   |
| 保存后行为   | 提供选项          | 显示成功提示，提供"继续编辑"和"查看预览"按钮 |
