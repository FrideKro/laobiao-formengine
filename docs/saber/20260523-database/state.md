# state.md

## 项目当前状态

- 当前阶段：Phase 1 - 基础数据库支持（已完成）
- 当前目标：实现 SQLite + Drizzle ORM 的模板 CRUD 功能
- 当前负责人：AI Agent
- 最后更新时间：2026-05-23

---

# 1. 项目目标（Project Goal）

为 LaoBiao FormEngine 引入数据库支持，替换现有的 JSON 文件存储，实现表单模板的完整 CRUD 操作、导入导出功能，并支持配置切换到 PostgreSQL 和 MySQL。

---

# 2. 当前架构（Current Architecture）

## 现有架构

- **存储方式**：JSON 文件存储在 `public/schemas/` 目录
- **索引方式**：`index.json` 文件记录所有 schema 元数据
- **存储层**：`LocalSchemaStorage` 类实现 `SchemaStorage` 接口
- **API 层**：`/api/schemas` 路由处理 CRUD 操作
- **模板数据**：硬编码在 `schema-templates.ts` 中

## 目标架构

- **存储方式**：SQLite 数据库（默认）
- **ORM**：Drizzle ORM
- **存储层**：`TemplateRepository` 类
- **服务层**：`TemplateService` 类
- **API 层**：`/api/templates` RESTful 路由
- **配置系统**：环境变量 + 配置文件

---

# 3. 当前约束（Current Constraints）

- 必须保持零配置即可启动的开发体验
- 必须支持渐进式升级到生产级数据库
- 必须保持 FormEngine 框架无关（不引入 React 依赖）
- 必须保持表达式求值器安全（不使用 eval/Function）
- 必须使用 Bun 作为包管理器
- 必须使用 Biome 进行代码检查
- 必须使用 tsup 构建库

---

# 4. 当前阶段目标（Current Phase Objective）

实现 SQLite + Drizzle ORM 的基础模板 CRUD 功能，包括：
- 数据库 schema 定义和迁移
- Repository 层实现
- Service 层实现
- API 路由实现
- 现有 JSON 数据迁移

---

# 5. 当前最小可验证步骤（Next Smallest Valid Step）

已完成所有步骤。

---

# 6. 当前实施范围（Current Scope）

允许修改：
- `src/lib/db/**`（新建）
- `src/lib/repositories/**`（新建）
- `src/lib/services/**`（新建）
- `src/lib/errors.ts`（新建）
- `src/app/api/templates/**`（新建）
- `scripts/migrate-data.ts`（新建）
- `drizzle.config.ts`（新建）
- `package.json`（添加依赖）
- `.env.example`（添加数据库配置）

禁止修改：
- `src/lib/form-engine/**`（核心引擎）
- `src/app/creator/**`（设计器 UI）
- 现有的 `/api/schemas` 路由（保持兼容）

---

# 7. 已完成内容（Completed）

- [x] 设计规范文档
- [x] 规范审阅通过
- [x] 实施计划创建
- [x] 安装 Drizzle ORM 和 better-sqlite3 依赖
- [x] 创建数据库配置文件（database.config.ts）
- [x] 创建 Drizzle schema 定义（schema.ts）
- [x] 创建数据库连接（index.ts）
- [x] 创建迁移配置（drizzle.config.ts）
- [x] 创建迁移脚本（migrate.ts）
- [x] 创建初始化脚本（init.ts）
- [x] 生成数据库迁移文件
- [x] 验证数据库 CRUD 功能
- [x] 创建错误类型定义（errors.ts）
- [x] 创建 Repository 层实现
- [x] 验证 Repository 层功能
- [x] 创建 Service 层实现
- [x] 验证 Service 层功能
- [x] 创建 API 路由实现
- [x] 验证 API 端点功能
- [x] 创建数据迁移脚本
- [x] 验证数据迁移功能
- [x] 更新 .env.example 文件
- [x] 更新 package.json 脚本
- [x] 更新 .gitignore 文件

---

# 8. 当前进行中（In Progress）

- 无

---

# 9. 当前阻塞问题（Current Blockers）

无

---

# 10. 开放问题（Open Questions）

- 是否需要在 Phase 1 就支持 PostgreSQL/MySQL？
- 现有 JSON 数据迁移是否需要在 Phase 1 完成？

---

# 11. 风险（Risks）

- ~~better-sqlite3 需要原生编译，可能在某些环境有问题~~（已解决：使用 bun:sqlite）
- 数据库文件路径需要正确配置，避免权限问题
- 现有 JSON 数据迁移可能丢失部分元数据

---

# 12. 技术债务（Technical Debt）

- 暂时保留现有 `/api/schemas` 路由，后续统一到 `/api/templates`
- 暂时不支持模板版本管理，后续扩展

---

# 13. 架构决策记录（ADR References）

- ADR-001：选择 SQLite 作为默认数据库
- ADR-002：选择 Drizzle ORM 作为数据访问层
- ADR-003：采用混合配置方式（环境变量 + 配置文件）
- ADR-004：采用混合迁移策略（开发自动，生产手动）

---

# 14. 本阶段验证要求（Validation Requirements）

- [x] 数据库 schema 迁移成功执行
- [x] Repository 层单元测试通过
- [x] Service 层单元测试通过
- [x] API 端点集成测试通过
- [x] 现有 JSON 数据成功迁移到数据库
- [x] 应用启动时自动创建数据库和表

---

# 15. 最近变更（Recent Changes）

## 2026-05-23

- 完成设计规范文档
- 通过规范审阅
- 创建实施计划
- 安装 Drizzle ORM 和 better-sqlite3 依赖
- 创建数据库配置、schema、连接、迁移等文件
- 生成数据库迁移文件
- 验证数据库 CRUD 功能
- 解决 better-sqlite3 在 Bun 中不支持的问题，改用 bun:sqlite
- 创建错误类型定义
- 创建 Repository 层实现并验证
- 创建 Service 层实现并验证
- 创建 API 路由实现并验证
- 解决 Next.js 服务器兼容性问题，使用 better-sqlite3
- 创建数据迁移脚本并验证
- 更新 .env.example、package.json、.gitignore 文件

---

# 16. 下一阶段候选目标（Candidate Next Steps）

- Phase 2：添加模板版本管理和权限控制
- Phase 3：支持 PostgreSQL/MySQL
- Phase 4：添加缓存和全文搜索
- Phase 5：批量操作和 Webhook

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
- 禁止静默更改架构

---

# 18. 当前建议执行命令（Suggested Next Command）

请阅读：
- design.md
- state.md

然后：
1. 提交所有更改到 git
2. 更新 state.md 为完成状态
3. 输出完成摘要

禁止：
- 大规模重构
- 修改无关模块
- 提前优化
- 跳过验证
