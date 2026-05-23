import { and, count, eq, like, or, sql } from "drizzle-orm";
import { db, type NewTemplate, type Template, templates } from "../db";
import { ConflictError, NotFoundError } from "../errors";

export interface TemplateEntity {
  id: string;
  name: string;
  docType: string;
  docTitle: string;
  description: string | null;
  category: string | null;
  tags: string[];
  version: number;
  status: "draft" | "published";
  schema: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ListTemplatesParams {
  category?: string;
  status?: string;
  tag?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ListTemplatesResult {
  templates: TemplateEntity[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateTemplateData {
  name: string;
  docType: string;
  docTitle: string;
  description?: string;
  category?: string;
  tags?: string[];
  schema: Record<string, unknown>;
}

export interface UpdateTemplateData {
  docType?: string;
  docTitle?: string;
  description?: string;
  category?: string;
  tags?: string[];
  status?: "draft" | "published";
  schema?: Record<string, unknown>;
}

function mapToEntity(row: Template): TemplateEntity {
  return {
    id: row.id,
    name: row.name,
    docType: row.docType,
    docTitle: row.docTitle,
    description: row.description,
    category: row.category,
    tags: JSON.parse(row.tags || "[]"),
    version: row.version ?? 1,
    status: (row.status as "draft" | "published") ?? "draft",
    schema: JSON.parse(row.schemaJson),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class TemplateRepository {
  async findById(id: string): Promise<TemplateEntity> {
    const result = await db.select().from(templates).where(eq(templates.id, id)).get();

    if (!result) {
      throw new NotFoundError("模板", id);
    }

    return mapToEntity(result);
  }

  async findByName(name: string): Promise<TemplateEntity | null> {
    const result = await db.select().from(templates).where(eq(templates.name, name)).get();

    return result ? mapToEntity(result) : null;
  }

  async list(params: ListTemplatesParams = {}): Promise<ListTemplatesResult> {
    const { category, status, tag, search, page = 1, limit = 20 } = params;

    const conditions = [];

    if (category) {
      conditions.push(eq(templates.category, category));
    }

    if (status) {
      conditions.push(eq(templates.status, status));
    }

    if (tag) {
      conditions.push(sql`json_each.value = ${tag}`);
    }

    if (search) {
      conditions.push(
        or(
          like(templates.name, `%${search}%`),
          like(templates.docTitle, `%${search}%`),
          like(templates.description, `%${search}%`),
        ),
      );
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [countResult, rows] = await Promise.all([
      db.select({ total: count() }).from(templates).where(where).get(),
      db
        .select()
        .from(templates)
        .where(where)
        .orderBy(sql`${templates.updatedAt} DESC`)
        .limit(limit)
        .offset((page - 1) * limit)
        .all(),
    ]);

    return {
      templates: rows.map(mapToEntity),
      total: countResult?.total ?? 0,
      page,
      limit,
    };
  }

  async create(
    data: CreateTemplateData,
  ): Promise<{ id: string; version: number; createdAt: string }> {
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
      description: data.description ?? null,
      category: data.category ?? null,
      tags: JSON.stringify(data.tags ?? []),
      version: 1,
      status: "draft",
      schemaJson: JSON.stringify(data.schema),
      createdAt: now,
      updatedAt: now,
    });

    return { id, version: 1, createdAt: now };
  }

  async update(
    id: string,
    data: UpdateTemplateData,
  ): Promise<{ id: string; version: number; updatedAt: string }> {
    const existing = await this.findById(id);
    const now = new Date().toISOString();

    const updates: Record<string, unknown> = {
      updatedAt: now,
      version: existing.version + 1,
    };

    if (data.docType !== undefined) updates.docType = data.docType;
    if (data.docTitle !== undefined) updates.docTitle = data.docTitle;
    if (data.description !== undefined) updates.description = data.description;
    if (data.category !== undefined) updates.category = data.category;
    if (data.tags !== undefined) updates.tags = JSON.stringify(data.tags);
    if (data.status !== undefined) updates.status = data.status;
    if (data.schema !== undefined) updates.schemaJson = JSON.stringify(data.schema);

    await db.update(templates).set(updates).where(eq(templates.id, id));

    return { id, version: existing.version + 1, updatedAt: now };
  }

  async delete(id: string): Promise<void> {
    await this.findById(id);
    await db.delete(templates).where(eq(templates.id, id));
  }

  async rename(oldName: string, newName: string): Promise<void> {
    const existing = await this.findByName(oldName);
    if (!existing) {
      throw new NotFoundError("模板", oldName);
    }

    const conflict = await this.findByName(newName);
    if (conflict) {
      throw new ConflictError(`模板名称 "${newName}" 已存在`);
    }

    const now = new Date().toISOString();
    await db
      .update(templates)
      .set({ name: newName, updatedAt: now })
      .where(eq(templates.name, oldName));
  }
}
