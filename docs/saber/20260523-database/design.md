# 数据库支持设计规范

## 概述

为 LaoBiao FormEngine 引入数据库支持，用于保存表单模板库。默认使用 SQLite，支持配置切换到 PostgreSQL 和 MySQL。

### 设计目标

1. 替换现有 JSON 文件存储为数据库存储
2. 支持完整 CRUD 操作（增删改查、导入导出、批量操作）
3. 扩展模板字段（描述、标签、分类、版本号、状态）
4. 保持零配置即可启动的开发体验
5. 支持渐进式升级到生产级数据库

### 技术选型

- **数据库**：SQLite（默认）、PostgreSQL（可选）、MySQL（可选）
- **ORM**：Drizzle ORM（类型安全、轻量级、多数据库支持）
- **配置方式**：混合方式（环境变量 + 配置文件）
- **迁移策略**：开发环境自动迁移，生产环境手动迁移
- **API 风格**：RESTful

---

## 架构设计

### 整体架构

```
┌─────────────────────────────────────────────────────┐
│                    Next.js 应用                      │
├─────────────────────────────────────────────────────┤
│  API Routes (RESTful)                               │
│  ├── GET    /api/templates                          │
│  ├── POST   /api/templates                          │
│  ├── GET    /api/templates/[id]                     │
│  ├── PUT    /api/templates/[id]                     │
│  ├── DELETE /api/templates/[id]                     │
│  ├── POST   /api/templates/import                   │
│  └── GET    /api/templates/export/[id]              │
├─────────────────────────────────────────────────────┤
│  Service Layer (业务逻辑)                            │
│  └── TemplateService                                │
├─────────────────────────────────────────────────────┤
│  数据访问层 (Drizzle ORM)                            │
│  └── TemplateRepository                             │
├─────────────────────────────────────────────────────┤
│  数据库                                              │
│  ├── SQLite (默认)                                   │
│  ├── PostgreSQL (可选)                               │
│  └── MySQL (可选)                                    │
└─────────────────────────────────────────────────────┘
```

### 目录结构

```
src/
├── lib/
│   ├── db/
│   │   ├── index.ts           # 数据库连接
│   │   ├── schema.ts          # Drizzle schema 定义
│   │   ├── migrate.ts         # 迁移逻辑
│   │   ├── init.ts            # 初始化逻辑（自动迁移）
│   │   ├── database.config.ts # 配置文件
│   │   └── migrations/        # 迁移文件目录
│   ├── repositories/
│   │   └── template-repository.ts
│   ├── services/
│   │   └── template-service.ts
│   └── errors.ts              # 错误类型定义
├── app/
│   └── api/
│       └── templates/
│           ├── route.ts       # 列表和创建
│           └── [id]/
│               └── route.ts   # 单个模板操作
scripts/
└── migrate-data.ts            # 现有 JSON 数据迁移脚本
drizzle.config.ts              # Drizzle Kit 配置（项目根目录）
```

---

## 数据模型

### 数据库表结构

```sql
-- templates 表
CREATE TABLE templates (
  id TEXT PRIMARY KEY,                    -- UUID
  name TEXT NOT NULL UNIQUE,              -- 模板名称（唯一标识）
  doc_type TEXT NOT NULL,                 -- 文档类型
  doc_title TEXT NOT NULL,                -- 文档标题
  description TEXT,                       -- 描述
  category TEXT,                          -- 分类
  tags TEXT DEFAULT '[]',                 -- JSON 数组存储标签
  version INTEGER DEFAULT 1,             -- 版本号
  status TEXT DEFAULT 'draft',           -- 状态：draft/published
  schema_json TEXT NOT NULL,              -- Schema JSON 内容
  created_at TEXT NOT NULL,               -- 创建时间
  updated_at TEXT NOT NULL                -- 更新时间
);

-- 索引
CREATE INDEX idx_templates_name ON templates(name);
CREATE INDEX idx_templates_doc_type ON templates(doc_type);
CREATE INDEX idx_templates_category ON templates(category);
CREATE INDEX idx_templates_status ON templates(status);
```

### TypeScript 类型

```typescript
// 数据库实体
interface Template {
  id: string;
  name: string;
  docType: string;
  docTitle: string;
  description: string | null;
  category: string | null;
  tags: string[];  // JSON 解析后
  version: number;
  status: 'draft' | 'published';
  schemaJson: string;
  createdAt: string;
  updatedAt: string;
}

// 创建请求
interface CreateTemplateRequest {
  name: string;
  docType: string;
  docTitle: string;
  description?: string;
  category?: string;
  tags?: string[];
  schema: Record<string, unknown>;
}

// 更新请求
interface UpdateTemplateRequest {
  docType?: string;
  docTitle?: string;
  description?: string;
  category?: string;
  tags?: string[];
  status?: 'draft' | 'published';
  schema?: Record<string, unknown>;
}
```

### 字段说明

- `id`：UUID 格式，数据库自动生成
- `name`：唯一标识符，用于 URL 和 API 引用
- `tags`：存储为 JSON 字符串，读取时解析为数组
- `version`：每次更新自动递增
- `status`：`draft` 可编辑，`published` 可被使用

---

## API 设计

### 1. 获取模板列表

```
GET /api/templates
```

**查询参数**：
- `category` — 按分类筛选
- `status` — 按状态筛选（draft/published）
- `tag` — 按标签筛选
- `search` — 搜索名称、标题、描述
- `page` — 页码（默认 1）
- `limit` — 每页数量（默认 20）

**响应**：
```json
{
  "templates": [...],
  "total": 100,
  "page": 1,
  "limit": 20
}
```

### 2. 创建模板

```
POST /api/templates
```

**请求体**：
```json
{
  "name": "leave_request",
  "docType": "form",
  "docTitle": "请假申请表",
  "description": "员工请假申请表单",
  "category": "人事",
  "tags": ["请假", "申请"],
  "schema": { ... }
}
```

**响应**：
```json
{
  "id": "uuid",
  "name": "leave_request",
  "version": 1,
  "createdAt": "2026-05-23T..."
}
```

### 3. 获取单个模板

```
GET /api/templates/[id]
```

**响应**：
```json
{
  "id": "uuid",
  "name": "leave_request",
  "docType": "form",
  "docTitle": "请假申请表",
  "description": "员工请假申请表单",
  "category": "人事",
  "tags": ["请假", "申请"],
  "version": 1,
  "status": "draft",
  "schema": { ... },
  "createdAt": "2026-05-23T...",
  "updatedAt": "2026-05-23T..."
}
```

### 4. 更新模板

```
PUT /api/templates/[id]
```

**请求体**（部分更新）：
```json
{
  "docTitle": "请假申请表（新）",
  "status": "published",
  "schema": { ... }
}
```

**响应**：
```json
{
  "id": "uuid",
  "version": 2,
  "updatedAt": "2026-05-23T..."
}
```

### 5. 删除模板

```
DELETE /api/templates/[id]
```

**响应**：
```json
{
  "success": true
}
```

### 6. 导入模板

```
POST /api/templates/import
```

**请求体**：
```json
{
  "name": "leave_request",  // 可选，不传则从 schema.name 或 schema.docType 自动生成
  "schema": { ... },
  "overwrite": false  // true 时按 name 匹配，存在则覆盖；false 时 name 重复则报错
}
```

**name 生成规则**：
1. 优先使用请求体中的 `name`
2. 其次使用 `schema.name`
3. 最后使用 `schema.docType` + 随机后缀

**响应**：
```json
{
  "id": "uuid",
  "name": "leave_request",
  "created": true  // true 表示新建，false 表示覆盖更新
}
```

### 7. 导出模板

```
GET /api/templates/export/[id]
```

**响应**：
```json
{
  "name": "leave_request",
  "docType": "form",
  "docTitle": "请假申请表",
  "schema": { ... },
  "exportedAt": "2026-05-23T..."
}
```

### 错误响应格式

```json
{
  "error": "错误信息",
  "code": "TEMPLATE_NOT_FOUND"
}
```

**错误码**：
- `TEMPLATE_NOT_FOUND` — 模板不存在
- `TEMPLATE_NAME_EXISTS` — 模板名称已存在
- `INVALID_SCHEMA` — Schema 格式无效
- `VALIDATION_ERROR` — 请求参数验证失败

---

## 配置系统

### 配置文件结构

```typescript
// database.config.ts
export interface DatabaseConfig {
  // 数据库类型
  type: 'sqlite' | 'postgresql' | 'mysql';
  
  // SQLite 配置
  sqlite?: {
    path: string;  // 数据库文件路径
  };
  
  // PostgreSQL 配置
  postgresql?: {
    host: string;
    port: number;
    database: string;
    user: string;
    // 密码从环境变量读取
  };
  
  // MySQL 配置
  mysql?: {
    host: string;
    port: number;
    database: string;
    user: string;
    // 密码从环境变量读取
  };
}
```

### 默认配置

```typescript
// database.config.ts
export const databaseConfig: DatabaseConfig = {
  type: process.env.DATABASE_TYPE || 'sqlite',
  
  sqlite: {
    path: process.env.SQLITE_PATH || './data/form-engine.db'
  },
  
  postgresql: {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    database: process.env.PG_DATABASE || 'form_engine',
    user: process.env.PG_USER || 'postgres'
  },
  
  mysql: {
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306'),
    database: process.env.MYSQL_DATABASE || 'form_engine',
    user: process.env.MYSQL_USER || 'root'
  }
};
```

### 环境变量配置

```bash
# .env.example

# 数据库类型：sqlite | postgresql | mysql
DATABASE_TYPE=sqlite

# SQLite 配置
SQLITE_PATH=./data/form-engine.db

# PostgreSQL 配置
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=form_engine
PG_USER=postgres
PG_PASSWORD=your_password

# MySQL 配置
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DATABASE=form_engine
MYSQL_USER=root
MYSQL_PASSWORD=your_password
```

### 数据库连接初始化

```typescript
// src/lib/db/index.ts
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { databaseConfig } from './database.config';
import * as schema from './schema';

export function createDatabase() {
  switch (databaseConfig.type) {
    case 'sqlite':
      const Database = require('better-sqlite3');
      const sqlite = new Database(databaseConfig.sqlite!.path);
      return drizzle(sqlite, { schema });
    
    case 'postgresql':
      const { Pool } = require('pg');
      const pgPool = new Pool({
        host: databaseConfig.postgresql!.host,
        port: databaseConfig.postgresql!.port,
        database: databaseConfig.postgresql!.database,
        user: databaseConfig.postgresql!.user,
        password: process.env.PG_PASSWORD
      });
      return drizzle(pgPool, { schema });
    
    case 'mysql':
      const mysql = require('mysql2/promise');
      const mysqlPool = mysql.createPool({
        host: databaseConfig.mysql!.host,
        port: databaseConfig.mysql!.port,
        database: databaseConfig.mysql!.database,
        user: databaseConfig.mysql!.user,
        password: process.env.MYSQL_PASSWORD
      });
      return drizzle(mysqlPool, { schema });
    
    default:
      throw new Error(`不支持的数据库类型: ${databaseConfig.type}`);
  }
}

export const db = createDatabase();
```

### 依赖包

```json
{
  "dependencies": {
    "drizzle-orm": "^0.30.0",
    "better-sqlite3": "^11.0.0"
  },
  "devDependencies": {
    "drizzle-kit": "^0.20.0",
    "@types/better-sqlite3": "^7.6.0"
  },
  "optionalDependencies": {
    "pg": "^8.11.0",
    "mysql2": "^3.9.0"
  }
}
```

**说明**：
- SQLite 的 `better-sqlite3` 为必需依赖
- PostgreSQL 和 MySQL 为可选依赖，用户按需安装
- 敏感信息（密码）仅通过环境变量配置

---

## 迁移策略

### 迁移文件结构

```
src/lib/db/
├── migrations/
│   ├── 0000_initial.sql
│   ├── 0001_add_category.sql
│   └── ...
├── migrate.ts
└── schema.ts
```

### 迁移配置

```typescript
// drizzle.config.ts
import type { Config } from 'drizzle-kit';
import { databaseConfig } from './src/lib/db/database.config';

function getDrizzleConfig(): Config {
  const baseConfig = {
    schema: './src/lib/db/schema.ts',
    out: './src/lib/db/migrations',
  };

  switch (databaseConfig.type) {
    case 'postgresql':
      return {
        ...baseConfig,
        dialect: 'postgresql',
        dbCredentials: {
          host: databaseConfig.postgresql!.host,
          port: databaseConfig.postgresql!.port,
          database: databaseConfig.postgresql!.database,
          user: databaseConfig.postgresql!.user,
          password: process.env.PG_PASSWORD,
        },
      };
    case 'mysql':
      return {
        ...baseConfig,
        dialect: 'mysql',
        dbCredentials: {
          host: databaseConfig.mysql!.host,
          port: databaseConfig.mysql!.port,
          database: databaseConfig.mysql!.database,
          user: databaseConfig.mysql!.user,
          password: process.env.MYSQL_PASSWORD,
        },
      };
    default:
      return {
        ...baseConfig,
        dialect: 'sqlite',
        dbCredentials: {
          url: process.env.SQLITE_PATH || './data/form-engine.db',
        },
      };
  }
}

export default getDrizzleConfig() satisfies Config;
```

### 迁移脚本

```typescript
// src/lib/db/migrate.ts
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { db } from './index';

export async function runMigrations() {
  console.log('运行数据库迁移...');
  await migrate(db, { migrationsFolder: './src/lib/db/migrations' });
  console.log('迁移完成');
}
```

### 启动时自动迁移（开发环境）

```typescript
// src/lib/db/init.ts
import { databaseConfig } from './database.config';
import { runMigrations } from './migrate';

export async function initializeDatabase() {
  // 开发环境自动迁移
  if (process.env.NODE_ENV === 'development') {
    await runMigrations();
    return;
  }
  
  // 生产环境检查迁移状态
  console.log('生产环境，请手动运行迁移：');
  console.log('  bun run db:migrate');
}

// package.json scripts
{
  "scripts": {
    "db:migrate": "drizzle-kit migrate",
    "db:generate": "drizzle-kit generate",
    "db:studio": "drizzle-kit studio",
    "db:push": "drizzle-kit push"
  }
}
```

### 迁移文件示例

```sql
-- src/lib/db/migrations/0000_initial.sql
CREATE TABLE `templates` (
  `id` text PRIMARY KEY NOT NULL,
  `name` text NOT NULL,
  `doc_type` text NOT NULL,
  `doc_title` text NOT NULL,
  `description` text,
  `category` text,
  `tags` text DEFAULT '[]',
  `version` integer DEFAULT 1,
  `status` text DEFAULT 'draft',
  `schema_json` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);

CREATE UNIQUE INDEX `templates_name_idx` ON `templates` (`name`);
CREATE INDEX `templates_doc_type_idx` ON `templates` (`doc_type`);
CREATE INDEX `templates_category_idx` ON `templates` (`category`);
CREATE INDEX `templates_status_idx` ON `templates` (`status`);
```

### 生成新迁移

```bash
# 修改 schema 后，生成迁移文件
bun run db:generate

# 开发环境自动应用
bun run dev

# 生产环境手动应用
bun run db:migrate
```

### 迁移工作流程

1. **开发环境**：
   - 修改 `schema.ts`
   - 运行 `bun run db:generate` 生成迁移文件
   - 启动应用时自动执行迁移

2. **生产环境**：
   - 修改 `schema.ts`
   - 运行 `bun run db:generate` 生成迁移文件
   - 提交迁移文件到版本控制
   - 部署后手动运行 `bun run db:migrate`

---

## 数据迁移

### 现有 JSON 数据迁移

将现有的 JSON 文件模板迁移到数据库：

```typescript
// scripts/migrate-data.ts
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createDatabase } from '../src/lib/db';
import { templates } from '../src/lib/db/schema';
import { runMigrations } from '../src/lib/db/migrate';

async function migrateJsonToDatabase() {
  // 先运行数据库迁移
  await runMigrations();
  
  const db = createDatabase();
  const schemasDir = join(process.cwd(), 'public', 'schemas');
  const indexFile = join(schemasDir, 'index.json');
  
  // 读取索引文件
  const index = JSON.parse(readFileSync(indexFile, 'utf-8'));
  const schemas = index.schemas || [];
  
  console.log(`开始迁移 ${schemas.length} 个模板...`);
  
  for (const item of schemas) {
    const fileName = `${item.name}.json`;
    const filePath = join(schemasDir, fileName);
    
    try {
      const schema = JSON.parse(readFileSync(filePath, 'utf-8'));
      const now = new Date().toISOString();
      
      await db.insert(templates).values({
        id: crypto.randomUUID(),
        name: item.name,
        docType: item.docType || item.name,
        docTitle: item.docTitle || item.name,
        description: null,
        category: null,
        tags: JSON.stringify([]),
        version: 1,
        status: 'published',  // 现有模板默认为已发布
        schemaJson: JSON.stringify(schema),
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || now,
      });
      
      console.log(`✓ 迁移模板: ${item.name}`);
    } catch (error) {
      console.error(`✗ 迁移失败: ${item.name}`, error);
    }
  }
  
  console.log('迁移完成');
  process.exit(0);
}

migrateJsonToDatabase().catch(console.error);
```

**运行迁移**：

```bash
# 运行数据迁移脚本
bun run scripts/migrate-data.ts
```

**迁移注意事项**：
- 迁移脚本会保留原有的 `createdAt` 和 `updatedAt` 时间戳
- 现有模板默认状态为 `published`
- 现有模板的 `docType` 和 `docTitle` 从 JSON 文件中提取
- 迁移失败的模板会打印错误信息，但不会中断整个迁移过程
- 建议在迁移前备份现有的 JSON 文件

---

## 错误处理

### 错误类型定义

```typescript
// src/lib/errors.ts
export class AppError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} "${id}" 不存在`, 'NOT_FOUND', 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 'CONFLICT', 409);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public details?: Record<string, string>) {
    super(message, 'VALIDATION_ERROR', 400);
  }
}
```

### Repository 层错误处理

```typescript
// src/lib/repositories/template-repository.ts
import { eq, like, and, sql } from 'drizzle-orm';
import { db } from '../db';
import { templates } from '../db/schema';
import { NotFoundError, ConflictError } from '../errors';

export class TemplateRepository {
  async findById(id: string) {
    const result = await db
      .select()
      .from(templates)
      .where(eq(templates.id, id))
      .get();
    
    if (!result) {
      throw new NotFoundError('模板', id);
    }
    
    return this.mapToEntity(result);
  }
  
  async findByName(name: string) {
    const result = await db
      .select()
      .from(templates)
      .where(eq(templates.name, name))
      .get();
    
    return result ? this.mapToEntity(result) : null;
  }
  
  async create(data: CreateTemplateData) {
    // 检查名称唯一性
    const existing = await this.findByName(data.name);
    if (existing) {
      throw new ConflictError(`模板名称 "${data.name}" 已存在`);
    }
    
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    
    await db.insert(templates).values({
      id,
      name: data.name,
      docType: data.docType,
      docTitle: data.docTitle,
      description: data.description || null,
      category: data.category || null,
      tags: JSON.stringify(data.tags || []),
      version: 1,
      status: 'draft',
      schemaJson: JSON.stringify(data.schema),
      createdAt: now,
      updatedAt: now
    });
    
    return { id, version: 1, createdAt: now };
  }
  
  // ... 其他方法
}
```

### Service 层错误处理

```typescript
// src/lib/services/template-service.ts
import { TemplateRepository } from '../repositories/template-repository';
import { ValidationError } from '../errors';
import { validateSchema } from '../form-engine/validate-schema';

export class TemplateService {
  private repository: TemplateRepository;
  
  constructor() {
    this.repository = new TemplateRepository();
  }
  
  async create(data: CreateTemplateRequest) {
    // 验证 Schema
    const validation = validateSchema(data.schema);
    if (!validation.valid) {
      throw new ValidationError('Schema 格式无效', {
        schema: validation.errors?.join(', ')
      });
    }
    
    // 验证必填字段
    if (!data.name || !data.docType || !data.docTitle) {
      throw new ValidationError('缺少必填字段', {
        name: !data.name ? '名称不能为空' : undefined,
        docType: !data.docType ? '文档类型不能为空' : undefined,
        docTitle: !data.docTitle ? '文档标题不能为空' : undefined
      });
    }
    
    return this.repository.create(data);
  }
  
  // ... 其他方法
}
```

### API 层错误处理

```typescript
// src/app/api/templates/route.ts
import { TemplateService } from '@/lib/services/template-service';
import { AppError } from '@/lib/errors';

const service = new TemplateService();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await service.create(body);
    return Response.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return Response.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    
    console.error('创建模板失败:', error);
    return Response.json(
      { error: '服务器内部错误', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
```

### 错误响应格式

```json
{
  "error": "模板名称 \"leave_request\" 已存在",
  "code": "CONFLICT"
}
```

### 验证错误响应

```json
{
  "error": "Schema 格式无效",
  "code": "VALIDATION_ERROR",
  "details": {
    "schema": "缺少 sections 字段"
  }
}
```

---

## 测试策略

### 单元测试

- Repository 层：测试数据库操作
- Service 层：测试业务逻辑和验证
- 错误处理：测试各种错误场景

### 集成测试

- API 端点：测试完整请求流程
- 数据库迁移：测试迁移脚本执行
- 多数据库支持：测试不同数据库切换

### 测试工具

- Vitest：单元测试和集成测试
- better-sqlite3：测试数据库（内存模式）

---

## 部署考虑

### 开发环境

- 使用 SQLite 文件数据库
- 自动运行迁移
- 零配置即可启动

### 生产环境

- 建议使用 PostgreSQL
- 手动运行迁移
- 配置环境变量
- 定期备份数据库

### Docker 部署

```dockerfile
# 挂载 SQLite 数据库文件
VOLUME /app/data

# 或使用外部数据库
ENV DATABASE_TYPE=postgresql
ENV PG_HOST=db
ENV PG_PASSWORD=secret
```

---

## 未来扩展

### 可能的扩展点

1. **模板版本管理** — 保留历史版本，支持回滚
2. **权限控制** — 用户级别的模板访问权限
3. **模板市场** — 公共模板分享和下载
4. **批量操作** — 批量导入、导出、删除
5. **全文搜索** — 基于 SQLite FTS 或外部搜索引擎
6. **缓存层** — Redis 缓存热门模板
7. **Webhook** — 模板变更通知

### 渐进式升级路径

1. **Phase 1**：SQLite + 基础 CRUD（当前设计）
2. **Phase 2**：添加版本管理和权限控制
3. **Phase 3**：支持 PostgreSQL/MySQL
4. **Phase 4**：添加缓存和全文搜索

---

## 总结

本设计为 LaoBiao FormEngine 引入了数据库支持，采用 SQLite 作为默认数据库，Drizzle ORM 作为数据访问层。设计遵循以下原则：

1. **零配置启动** — 开发者 clone 即可运行
2. **渐进式升级** — 可平滑迁移到生产级数据库
3. **类型安全** — Drizzle ORM 提供完整的 TypeScript 支持
4. **简单清晰** — 避免过度工程化，保持代码简洁

该设计完全符合项目 CLAUDE.md 中的约束：
- 不引入全局状态管理
- 保持 FormEngine 框架无关
- 避免过度抽象和工程化
- 支持渐进式修改
