import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { SchemaInfo, SchemaStorage } from "./index";

const SCHEMAS_DIR = join(process.cwd(), "public", "schemas");
const INDEX_FILE = join(SCHEMAS_DIR, "index.json");

function ensureDir() {
  if (!existsSync(SCHEMAS_DIR)) {
    mkdirSync(SCHEMAS_DIR, { recursive: true });
  }
}

function readIndex(): SchemaInfo[] {
  ensureDir();
  try {
    const raw = readFileSync(INDEX_FILE, "utf-8");
    const data = JSON.parse(raw);
    return Array.isArray(data.schemas) ? data.schemas : [];
  } catch {
    return [];
  }
}

function writeIndex(schemas: SchemaInfo[]) {
  ensureDir();
  writeFileSync(INDEX_FILE, JSON.stringify({ schemas }, null, 2), "utf-8");
}

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");
}

export class LocalSchemaStorage implements SchemaStorage {
  async save(name: string, schema: Record<string, unknown>): Promise<void> {
    const safeName = sanitizeName(name);
    const fileName = `${safeName}.json`;
    const filePath = join(SCHEMAS_DIR, fileName);

    ensureDir();
    writeFileSync(filePath, JSON.stringify(schema, null, 2), "utf-8");

    // 更新索引
    const index = readIndex();
    const existing = index.find((s) => s.name === safeName);
    const now = new Date().toISOString();

    if (existing) {
      existing.docType = (schema.docType as string) ?? existing.docType;
      existing.docTitle = (schema.docTitle as string) ?? existing.docTitle;
      existing.updatedAt = now;
    } else {
      index.push({
        name: safeName,
        docType: (schema.docType as string) ?? safeName,
        docTitle: (schema.docTitle as string) ?? safeName,
        updatedAt: now,
        createdAt: now,
      });
    }

    writeIndex(index);
  }

  async load(name: string): Promise<Record<string, unknown>> {
    const safeName = sanitizeName(name);
    const filePath = join(SCHEMAS_DIR, `${safeName}.json`);

    if (!existsSync(filePath)) {
      throw new Error(`Schema "${safeName}" 不存在`);
    }

    const raw = readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  }

  async list(): Promise<SchemaInfo[]> {
    return readIndex();
  }

  async delete(name: string): Promise<void> {
    const safeName = sanitizeName(name);
    const filePath = join(SCHEMAS_DIR, `${safeName}.json`);

    if (existsSync(filePath)) {
      unlinkSync(filePath);
    }

    // 更新索引
    const index = readIndex().filter((s) => s.name !== safeName);
    writeIndex(index);
  }

  async rename(oldName: string, newName: string): Promise<void> {
    const safeOld = sanitizeName(oldName);
    const safeNew = sanitizeName(newName);
    const oldPath = join(SCHEMAS_DIR, `${safeOld}.json`);
    const newPath = join(SCHEMAS_DIR, `${safeNew}.json`);

    if (!existsSync(oldPath)) {
      throw new Error(`Schema "${safeOld}" 不存在`);
    }

    if (existsSync(newPath)) {
      throw new Error(`Schema "${safeNew}" 已存在`);
    }

    renameSync(oldPath, newPath);

    // 更新索引
    const index = readIndex();
    const item = index.find((s) => s.name === safeOld);
    if (item) {
      item.name = safeNew;
      item.updatedAt = new Date().toISOString();
    }
    writeIndex(index);
  }
}
