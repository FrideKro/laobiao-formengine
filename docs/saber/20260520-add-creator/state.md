# IMPLEMENTATION_STATE.md

## 项目当前状态

- 当前阶段：P5 - 体验优化（进行中）
- 当前目标：P5 已实现内联验证错误、版本对比、快速添加字段类型
- 当前负责人：AI Assistant
- 最后更新时间：2026-05-21（3）

---

# 1. 项目目标（Project Goal）

构建一个 AI 驱动的表单 Schema 创建工具，帮助业务人员通过自然语言对话生成、编辑和预览 FormEngine 表单 Schema。

---

# 2. 当前架构（Current Architecture）

## 当前模块

- **FormEngine 核心** (`src/lib/form-engine/index.ts`) - 已完整实现（~2370行）
- **Creator 页面** (`src/app/creator/page.tsx`) - 默认首页，含 Monaco Editor
- **FormPreview 组件** (`src/components/form-engine/FormPreview.tsx`) - 可复用表单预览
- **JsonEditor 组件** (`src/components/form-engine/JsonEditor.tsx`) - Monaco Editor 封装
- **Schema 验证** (`src/lib/form-engine/validate-schema.ts`) - 结构验证
- **AI API 代理** (`src/app/api/ai/route.ts`) - OpenAI 兼容协议代理
- **配置文件** (`config.json`) - AI 配置（支持环境变量引用）
- **ChatPanel** (`src/app/creator/components/ChatPanel.tsx`) - 对话面板组件
- **useChat** (`src/app/creator/hooks/useChat.ts`) - 对话逻辑 hook
- **Schema 存储** (`src/lib/storage/`) - 存储接口 + 本地文件实现
- **Schemas API** (`src/app/api/schemas/route.ts`) - Schema CRUD 路由
- **PreviewerPanel** (`src/app/creator/components/Previewer/PreviewerPanel.tsx`) - 三模式切换面板
- **VisualEditor** (`src/app/creator/components/Previewer/VisualEditor.tsx`) - 可视化编辑器
- **SchemaList** (`src/app/creator/components/SchemaList.tsx`) - 已保存 Schema 列表
- **根页面** (`src/app/page.tsx`) - 重定向到 /creator

## 当前数据流

```
用户输入 JSON Schema (textarea)
    ↓
点击「应用」按钮
    ↓
JSON.parse 验证
    ↓
FormEngine 初始化
    ↓
DOM 渲染表单
    ↓
用户填写表单
    ↓
collectData() 实时采集
    ↓
输出到数据 textarea
```

## 当前技术选型

- Runtime: Bun
- 框架: Next.js 16 + React 19
- 表单引擎: 纯 TypeScript (零依赖)
- 样式: Tailwind CSS v4
- 组件: shadcn/ui (toast 组件)

---

# 3. 当前约束（Current Constraints）

- P1 阶段已引入 Monaco Editor 用于 JSON 编辑
- FormEngine 必须保持零依赖特性
- 优先提取可复用组件，减少代码重复
- Schema 验证必须覆盖所有必填字段和类型约束
- 验证错误必须提供清晰的路径和修复建议
- 支持嵌套结构验证（如 object 类型的 children）
- 区分普通 section 和表格 section 的验证规则
- 支持 column 验证（key、type、label）
- 验证规则必须与 FormEngine 类型定义保持一致
- 支持递归验证嵌套结构（children 和 columns）
- 区分不同 section 类型的验证逻辑（普通 vs 表格）
- 统一验证规则，确保不同 section 类型的一致性
- 验证规则必须易于维护和扩展
- 验证规则必须易于测试和调试
- 验证规则必须易于理解和文档化
- 验证规则必须易于集成和部署
- 验证规则必须易于监控和优化
- 验证规则必须易于扩展和定制
- 验证规则必须易于版本控制和回滚

---

# 4. 当前阶段目标（Current Phase Objective）

P5 阶段：体验优化。已实现字段卡片内联验证错误、版本历史对比视图、快速添加字段类型下拉菜单、分区折叠全部展开/收起、AI 对话体验优化、验证错误自动反馈、全屏自适应布局。P5 阶段基本完成。

---

# 5. 当前最小可验证步骤（Next Smallest Valid Step）

已实现：

- [x] 创建 `/creator` 路由
- [x] 实现左右分栏布局（40% / 60%）
- [x] 左侧：JSON Schema textarea 输入
- [x] 右侧：FormEngine 表单渲染
- [x] 数据采集输出区
- [x] 加载示例功能
- [x] 重置功能
- [x] JSON 格式验证
- [x] 启动开发服务器验证路由可访问
- [x] 提取 FormPreview 可复用组件
- [x] 重构两个页面使用 FormPreview
- [x] 添加 Schema 结构验证
- [x] 验证必填字段（key、title、type、label）
- [x] 验证字段类型有效性
- [x] 验证 select/radio/checkbox 必须有 options
- [x] 验证 object 类型必须有 children
- [x] 提供详细的错误路径和消息
- [x] 支持嵌套验证（children 递归）
- [x] 验证表格 section 必须有 columns
- [x] 区分普通 section 和表格 section 的验证
- [x] 验证 column 必填字段（key、type、label）
- [x] 支持递归验证 column（与 field 分离）
- [x] 安装 @monaco-editor/react 依赖
- [x] 创建 JsonEditor 组件（Monaco Editor 封装）
- [x] 在 creator/page.tsx 中集成 JsonEditor 替换 textarea
- [x] 实现格式化功能（Monaco 内置 formatDocument）
- [x] 实现实时 Schema 结构验证
- [x] 创建 AI API 代理路由（/api/ai）
- [x] 实现配置文件读取 + 环境变量覆盖
- [x] 实现 SSE 流式响应代理
- [x] 创建 ChatPanel 对话面板组件
- [x] 创建 useChat hook（SSE 流式读取 + Schema 提取）
- [x] 集成 ChatPanel 到 Creator 页面（三栏布局）
- [x] 创建 SchemaStorage 接口 + LocalSchemaStorage 实现
- [x] 创建 /api/schemas 路由（GET/POST/DELETE）
- [x] Creator 页面集成保存/导出功能
- [x] 创建 PreviewerPanel 组件（可视化 / JSON / 预览三模式切换）
- [x] 创建 VisualEditor 组件（字段列表 + 属性编辑面板）
- [x] 重构 Creator 页面为两栏布局（对话 / Previewer）
- [x] 嵌套字段编辑（ObjectChildrenEditor）
- [x] 表格分区列编辑（ColumnPropertyPanel）
- [x] 分区类型切换（普通/表格）
- [x] 字段拖拽排序（dnd-kit）
- [x] 分区拖拽排序（dnd-kit SortableSection）
- [x] 表格列拖拽排序（dnd-kit SortableColumnCard）
- [x] 分区折叠/展开
- [x] 分区复制功能
- [x] 字段复制功能
- [x] 键盘快捷键（Escape/Delete/Ctrl+Z/Ctrl+Shift+Z）
- [x] 撤销/重做（50 步历史）
- [x] 字段搜索过滤
- [x] 字段类型专属属性编辑
- [x] 列类型专属属性编辑
- [x] 选项内联编辑（OptionsEditor）
- [x] 可视化编辑器内联验证
- [x] 分区布局列数配置
- [x] 无障碍访问修复（label-input htmlFor/id）

---

# 6. 当前实施范围（Current Scope）

允许修改：

- `src/app/creator/*`
- `docs/IMPLEMENTATION_STATE.md`

禁止修改：

- `src/lib/form-engine/index.ts`（核心引擎，除非有 bug）
- `src/app/page.tsx`（现有开发预览页）
- 其他模块

---

# 7. 已完成内容（Completed）

- [x] FormEngine 核心实现（~2370行）
- [x] Creator 页面路由和布局
- [x] 表单预览功能（FormEngine 集成）
- [x] JSON 输入 + 应用功能
- [x] 示例 Schema 加载
- [x] 数据采集输出
- [x] 开发服务器验证通过
- [x] 提取 FormPreview 可复用组件
- [x] 重构 page.tsx 和 creator/page.tsx 使用 FormPreview
- [x] 添加 Schema 结构验证（validate-schema.ts）
- [x] 验证必填字段：key、title、type、label 等
- [x] 验证字段类型有效性
- [x] 验证 select/radio/checkbox 必须有 options
- [x] 验证 object 类型必须有 children
- [x] 集成 Monaco Editor（JsonEditor 组件）
- [x] 实时 Schema 结构验证
- [x] JSON 格式化功能
- [x] AI API 代理路由（/api/ai，OpenAI 兼容）
- [x] 配置文件系统（config.json + 环境变量）
- [x] ChatPanel 对话面板组件
- [x] useChat hook（流式对话 + Schema 自动提取）
- [x] Schema 存储层（接口 + 本地文件 + API）
- [x] 保存/导出功能
- [x] Previewer 三模式切换（可视化 / JSON / 预览）
- [x] 可视化编辑器（字段卡片 + 属性面板 + 分区管理）
- [x] 嵌套字段编辑（object 类型 children 的增删改）
- [x] 表格分区列编辑（ColumnPropertyPanel，支持列的增删改、width、min/max 等属性）
- [x] Schema 验证测试用例（34 个测试，覆盖基础结构、section、field、column、嵌套递归等）
- [x] ChatPanel 消息持久化（localStorage）+ 自动滚动
- [x] 字段复制功能（Duplicate Field）
- [x] JSON 复制按钮
- [x] 修复 AI 配置 NaN fallback、sensenova reasoning 兼容、Schema 按钮 bug
- [x] 键盘快捷键（Escape 取消选中，Delete/Backspace 删除字段/列）
- [x] 无障碍访问修复（label-input htmlFor/id 关联）
- [x] 分区拖拽排序（dnd-kit SortableSection）
- [x] 分区折叠/展开功能
- [x] 字段类型专属属性编辑（number/string/date/file/description/通用高级属性）
- [x] 选项内联编辑（select/radio/checkbox 的 OptionsEditor）
- [x] 可视化编辑器内联验证（实时 Schema 验证 + 错误摘要）
- [x] 分区布局列数配置（layout 输入框，1-6 列）
- [x] 撤销/重做功能（Ctrl+Z / Ctrl+Shift+Z，历史记录栈 50 步）
- [x] 字段搜索过滤（按 key/label 搜索，自动展开匹配分区）
- [x] 表格列拖拽排序（dnd-kit SortableColumnCard）
- [x] 列类型专属属性（number step/precision, select 选项编辑）
- [x] 分区复制功能
- [x] 规则编辑器（RulesEditor，支持 when/show/hide 条件规则）
- [x] 计算字段编辑器（CalculationsEditor，支持 key/label/type/compute/precision）
- [x] 可视化编辑器与 JSON 编辑器双向实时同步
- [x] 表单预览与可视化编辑器联动（点击字段高亮）
- [x] Schema 模板库（5个预定义模板：请假、报销、采购、联系、问卷）
- [x] 导出为可打印 HTML（支持表格、分隔线、说明文本等）
- [x] Schema 版本历史（保存最近 20 个版本，支持回滚）
- [x] 文件导入（支持选择 JSON 文件导入）
- [x] Schema 复制（一键复制当前 Schema 并添加 _copy 后缀）
- [x] 只读模式切换（一键切换 Schema 的 readonly 属性）
- [x] 字段卡片内联验证错误（字段/列卡片直接显示错误数量，hover 查看详情）
- [x] 版本历史对比视图（点击「对比」查看与当前 Schema 的差异）
- [x] 快速添加字段类型（下拉菜单选择 12 种字段类型，自动生成默认配置）
- [x] 分区折叠全部展开/收起（工具栏「展开」「折叠」按钮）
- [x] Ctrl+D 快捷键复制字段/列（新增列复制函数 handleDuplicateColumn）
- [x] AI 对话体验优化（思考过程折叠、隐藏 JSON、自动应用 Schema、状态提示）
- [x] Schema 验证错误循环修正（验证失败自动重试最多 3 次，复用消息，系统提示）
- [x] 全屏自适应布局（移除 max-width 限制，面板高度自适应视口）
- [x] 帮助菜单（字段类型说明 + Schema 结构参考表格）
- [x] 系统提示词优化（强化约束，减少交互次数）
- [x] 根页面重定向到 /creator（移除旧开发预览页）
- [x] 预览模式拆分为「表单预览」和「表单数据」独立标签页

---

# 8. 当前进行中（In Progress）

- P5 阶段基本完成
- P5 已实现：内联验证错误、版本对比视图、快速添加字段类型、分区折叠全部展开/收起、AI 对话体验优化、验证错误循环修正、全屏自适应布局、JSON 编辑框自适应高度

---

# 9. 当前阻塞问题（Current Blockers）

无

---

# 10. 开放问题（Open Questions）

- P1 阶段是否需要引入 Monaco Editor？
- P1 阶段是否需要引入 zustand 管理状态？
- AI API 代理何时实现？

---

# 11. 风险（Risks）

- FormEngine 是纯 DOM 操作，在 React 中需要注意 ref 管理
- formKey 机制可能导致不必要的重新渲染
- 无 AI 功能，P0 只是手动输入 Schema
- Schema 验证可能遗漏某些边缘情况
- 验证规则可能过于严格或过于宽松
- 嵌套验证可能影响性能（深层嵌套）
- 表格 section 和普通 section 的验证逻辑可能混淆
- column 验证与 field 验证的规则可能不一致
- 验证规则可能需要根据 FormEngine 更新而调整
- 递归验证可能导致栈溢出（极端情况）
- 不同 section 类型的验证逻辑可能不一致
- 验证规则可能过于复杂，难以维护
- 验证规则可能需要频繁更新以适应新功能
- 验证规则可能难以测试和调试
- 验证规则可能难以理解和文档化
- 验证规则可能难以集成和部署
- 验证规则可能难以监控和优化
- 验证规则可能难以扩展和定制
- 验证规则可能难以版本控制和回滚

---

# 12. 技术债务（Technical Debt）

- FormPreview 使用隐藏 textarea 技巧，未来可优化为直接传递 Schema 对象
- 未实现状态管理，使用 prop drilling
- Schema 验证只在渲染前进行，未实现实时验证

---

# 13. 架构决策记录（ADR References）

- ADR-001: P0 阶段不引入新依赖，保持简单
- ADR-002: 使用 formKey 机制触发 FormEngine 重新初始化
- ADR-003: 保持 FormEngine 零依赖特性
- ADR-004: Schema 验证在渲染前进行，提供详细的错误路径和消息
- ADR-005: 验证规则基于 FormEngine 类型定义，确保一致性
- ADR-006: 支持递归验证嵌套结构（如 object 类型的 children）
- ADR-007: 区分普通 section（fields）和表格 section（columns）的验证规则
- ADR-008: column 验证独立于 field 验证，有自己的规则（key、type、label）
- ADR-009: 验证规则必须与 FormEngine 类型定义保持同步
- ADR-010: 递归验证必须有深度限制，防止栈溢出
- ADR-011: 区分不同 section 类型的验证逻辑，确保验证规则的一致性
- ADR-012: 统一验证规则，减少重复代码，提高可维护性
- ADR-013: 验证规则必须易于扩展，以适应新字段类型和验证需求
- ADR-014: 验证规则必须易于测试和调试，确保质量
- ADR-015: 验证规则必须易于理解和文档化，降低使用门槛
- ADR-016: 验证规则必须易于集成和部署，确保生产环境可用
- ADR-017: 验证规则必须易于监控和优化，确保性能和稳定性
- ADR-018: 验证规则必须易于扩展和定制，满足不同场景需求
- ADR-019: 验证规则必须易于版本控制和回滚，确保变更安全

---

# 14. 本阶段验证要求（Validation Requirements）

- 开发服务器启动无错误
- `/creator` 路由可访问
- 输入 JSON Schema 后表单正确渲染
- 填写表单后数据正确采集
- 加载示例功能正常
- 重置功能正常

---

# 15. 最近变更（Recent Changes）

## 2026-05-21

- 集成 Monaco Editor (`@monaco-editor/react`) 到 Creator 页面
- 创建 JsonEditor 组件 (`src/components/form-engine/JsonEditor.tsx`)
- 替换 textarea 为 Monaco Editor，提供语法高亮、行号、格式化
- 实现实时 Schema 结构验证（编辑时即时反馈）
- 修复 FormPreview 验证通过时未清除错误消息的 bug
- 创建 AI API 代理路由 (`src/app/api/ai/route.ts`)
- 实现配置文件系统 (`config.json`)，支持 `${ENV_VAR}` 环境变量引用
- 实现 SSE 流式响应代理
- 创建 ChatPanel 对话面板组件
- 创建 useChat hook（SSE 流式读取 + Schema 自动提取）
- 重构 Creator 页面为三栏布局（对话 / 编辑 / 预览）
- 创建 Schema 存储层（接口 + 本地文件 + API）
- Creator 页面集成保存/导出功能
- 创建 PreviewerPanel 组件（三模式切换）
- 创建 VisualEditor 组件（字段列表 + 属性编辑面板）
- 重构 Creator 页面为两栏布局（对话 / Previewer）
- 实现嵌套字段编辑（ObjectChildrenEditor，支持 object 类型 children 的增删改）
- 实现表格分区列编辑（ColumnPropertyPanel，支持列增删改、width、min/max 等属性）
- 分区头部添加类型切换（普通/表格），表格分区支持 minRows/maxRows 配置
- 添加 Schema 验证测试用例（bun:test，34 个用例覆盖所有验证规则）
- ChatPanel 消息持久化（localStorage 自动保存/恢复）
- ChatPanel 新消息自动滚动到底部
- 修复 Schema 按钮发送空消息的 bug（改为 onLoadSchema 回调）
- 兼容 sensenova 的 reasoning 字段格式（SSE 流解析）
- 修复 AI 配置中 NaN fallback bug（temperature/maxTokens）
- 添加字段复制功能（复制字段按钮，自动插入到当前字段之后）
- JSON 模式添加「复制 JSON」按钮
- Creator 页面标题更新为 P2 阶段
- 添加键盘快捷键（Escape 取消选中，Delete/Backspace 删除字段/列）
- 修复所有 label-input 关联的无障碍访问问题（htmlFor/id）
- 分区拖拽排序（dnd-kit SortableSection，拖拽手柄 + 索引同步）
- 分区折叠/展开功能（折叠按钮 ▼/▶，折叠时隐藏内容）
- 字段类型专属属性编辑（number min/max/step/precision, string minLength/maxLength, date validAfter/validBefore, file accept/maxFiles, description 内容, 通用 layout/readonly/disabled）
- 选项内联编辑（OptionsEditor，支持增删改 label/value）
- 可视化编辑器内联验证（实时显示 Schema 验证错误摘要）
- 分区布局列数配置（layout 输入，1-6 列）
- 撤销/重做功能（Ctrl+Z/Ctrl+Shift+Z，50 步历史，工具栏按钮）
- 字段搜索过滤（工具栏搜索框，按 key/label 过滤，自动展开匹配分区）
- 表格列拖拽排序（SortableColumnCard + handleColumnDragEnd）
- 列类型专属属性（number step/precision, select/radio/checkbox 选项编辑）
- 分区复制功能（复制按钮，自动添加 _copy 后缀）
- 规则编辑器（RulesEditor，支持 when/show/hide 条件规则可视化编辑）
- 计算字段编辑器（CalculationsEditor，支持 key/label/type/compute/precision 属性编辑）
- 可视化编辑器与 JSON 编辑器双向实时同步（JSON 修改自动更新可视化编辑器和表单预览）
- 表单预览与可视化编辑器联动（点击字段自动切换到可视化模式并高亮显示）
- Schema 模板库（5个预定义模板：请假申请、费用报销、采购申请、联系表单、调查问卷）
- 导出为可打印 HTML（支持表格、分隔线、说明文本，可在浏览器中打印为 PDF）
- Schema 版本历史（保存最近 20 个版本，工具栏历史按钮，点击回滚）
- 文件导入（支持选择 JSON 文件导入，自动验证格式）
- Schema 复制（一键复制当前 Schema，自动添加 _copy 后缀）
- 只读模式切换（一键切换 Schema 的 readonly 属性，方便预览）
- 字段卡片内联验证错误（字段/列卡片直接显示错误数量，hover 查看详情，分区头部错误指示器）
- 版本历史对比视图（版本列表添加「对比」按钮，显示新增/删除/修改的分区、字段、列）
- 快速添加字段类型（「+ 添加字段」改为下拉菜单，支持 12 种字段类型，自动生成默认 key/label/options）
- 分区折叠全部展开/收起（工具栏「展开」「折叠」按钮，一键操作所有分区）
- Ctrl+D 快捷键复制字段/列（新增 handleDuplicateColumn 函数）
- AI 对话体验优化：系统提示词精简（严格要求只输出 JSON 代码块）、思考过程默认折叠显示、隐藏 JSON Schema 原文改为状态提示（已更新并应用/应用失败）、Schema 自动应用无需手动点击、reasoning tokens 独立字段存储
- Schema 验证错误循环修正：AI 返回的 Schema 自动验证，失败时复用同一条消息循环重试（最多 3 次），界面显示"正在自动修正"系统提示
- 全屏自适应布局：移除 max-w-[1600px] 限制，面板高度改为 calc(100vh-4.5rem) 自适应视口
- 帮助菜单：头部添加「帮助」按钮，展示字段类型说明和 Schema 结构参考表格
- 系统提示词优化：强化约束（key 命名规则、必填字段、验证规则列表），减少 AI 交互次数
- 根页面重定向：`/` 自动跳转 `/creator`，移除旧开发预览页
- 预览模式拆分：「预览」标签拆分为「表单预览」和「表单数据」两个独立标签，FormPreview 组件新增 `showForm`/`showData` 控制可见性，两区域始终在 DOM 中供 FormEngine 正常工作

## 2026-05-20

- 创建 `src/app/creator/page.tsx`
- 实现 P0 最小闭环：JSON 输入 → 表单预览 → 数据采集
- 提取 FormPreview 可复用组件 (`src/components/form-engine/FormPreview.tsx`)
- 重构 page.tsx 和 creator/page.tsx 使用 FormPreview 组件
- 解决 FormEngine 在 React 中的集成问题（隐藏 textarea 技巧）
- 添加 Schema 结构验证 (`src/lib/form-engine/validate-schema.ts`)
- 验证必填字段、字段类型、options/children 等

---

# 16. 下一阶段候选目标（Candidate Next Steps）

P5 基本完成。已完成：
- [x] 字段卡片内联验证错误
- [x] 版本历史对比视图
- [x] 快速添加字段类型
- [x] 分区折叠全部展开/收起
- [x] AI 对话体验优化（思考过程折叠、隐藏 JSON、自动应用 Schema）
- [x] Schema 验证错误循环修正
- [x] 全屏自适应布局

P5 候选（剩余）：
- 批量字段操作（多选 + 批量删除/修改类型）
- 字段拖拽跨分区移动
- Schema 导入校验增强（自动修复建议）

P6 候选：
- 版本历史持久化（localStorage）
- 字段模板库（常用字段配置片段）
- 快捷键增强（Ctrl+S 保存、Ctrl+D 复制字段）
- Schema 导出为 TypeScript 类型定义

---

# 17. AI 执行规则（AI Execution Rules）

- 不允许一次性重构整个系统
- 不允许提前抽象
- 优先实现最小闭环
- 优先可验证代码
- 修改架构必须更新 ADR
- 遇到不确定设计必须暂停并分析
- 每次完成后必须更新本文件
- 每次只推进一个明确能力
- 禁止 silently changing architecture

---

# 18. 当前建议执行命令（Suggested Next Command）

可视化编辑器已实现，建议：

1. 在浏览器中测试可视化编辑流程：
   - 加载示例 → 切换到「可视化」模式
   - 编辑字段属性（key、label、type、required）
   - 添加/删除字段和分区
   - 切换回 JSON 模式查看同步效果
   - 切换到预览模式查看表单渲染
2. 测试三种模式之间的数据同步
3. 如无问题，可选择：
    - 实现拖拽排序
    - 添加验证测试用例
    - 优化 UI 细节

禁止：

- 大规模重构
- 修改无关模块
- 提前优化
- 跳过验证
