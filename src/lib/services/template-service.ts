import { ValidationError } from "../errors";
import { validateSchema } from "../form-engine/validate-schema";
import {
  type CreateTemplateData,
  type ListTemplatesParams,
  TemplateRepository,
  type UpdateTemplateData,
} from "../repositories/template-repository";

export interface CreateTemplateRequest {
  name: string;
  docType: string;
  docTitle: string;
  description?: string;
  category?: string;
  tags?: string[];
  schema: Record<string, unknown>;
}

export interface UpdateTemplateRequest {
  docType?: string;
  docTitle?: string;
  description?: string;
  category?: string;
  tags?: string[];
  status?: "draft" | "published";
  schema?: Record<string, unknown>;
}

export interface ImportTemplateRequest {
  name?: string;
  schema: Record<string, unknown>;
  overwrite?: boolean;
}

export class TemplateService {
  private repository: TemplateRepository;

  constructor() {
    this.repository = new TemplateRepository();
  }

  async list(params: ListTemplatesParams = {}) {
    return this.repository.list(params);
  }

  async get(id: string) {
    return this.repository.findById(id);
  }

  async create(request: CreateTemplateRequest) {
    this.validateCreateRequest(request);

    if (request.schema) {
      const errors = validateSchema(request.schema);
      if (errors.length > 0) {
        throw new ValidationError("Schema 格式无效", {
          schema: errors.map((e) => `${e.path}: ${e.message}`).join("; "),
        });
      }
    }

    return this.repository.create(request as CreateTemplateData);
  }

  async update(id: string, request: UpdateTemplateRequest) {
    if (request.schema) {
      const errors = validateSchema(request.schema);
      if (errors.length > 0) {
        throw new ValidationError("Schema 格式无效", {
          schema: errors.map((e) => `${e.path}: ${e.message}`).join("; "),
        });
      }
    }

    return this.repository.update(id, request as UpdateTemplateData);
  }

  async delete(id: string) {
    return this.repository.delete(id);
  }

  async import(request: ImportTemplateRequest) {
    const schema = request.schema;

    let name = request.name;
    if (!name) {
      name = (schema as any).name || (schema as any).docType || "imported_template";
    }

    if (request.overwrite) {
      const existing = await this.repository.findByName(name);
      if (existing) {
        const updated = await this.repository.update(existing.id, {
          schema,
          docType: (schema as any).docType || existing.docType,
          docTitle: (schema as any).docTitle || existing.docTitle,
        });
        return { id: existing.id, name, created: false };
      }
    }

    const created = await this.repository.create({
      name,
      docType: (schema as any).docType || name,
      docTitle: (schema as any).docTitle || name,
      schema,
    });

    return { id: created.id, name, created: true };
  }

  async export(id: string) {
    const template = await this.repository.findById(id);

    return {
      name: template.name,
      docType: template.docType,
      docTitle: template.docTitle,
      schema: template.schema,
      exportedAt: new Date().toISOString(),
    };
  }

  private validateCreateRequest(request: CreateTemplateRequest) {
    const errors: Record<string, string> = {};

    if (!request.name) {
      errors.name = "名称不能为空";
    } else if (!/^[a-zA-Z0-9_-]+$/.test(request.name)) {
      errors.name = "名称只能包含字母、数字、下划线和连字符";
    }

    if (!request.docType) {
      errors.docType = "文档类型不能为空";
    }

    if (!request.docTitle) {
      errors.docTitle = "文档标题不能为空";
    }

    if (Object.keys(errors).length > 0) {
      throw new ValidationError("缺少必填字段", errors);
    }
  }
}
