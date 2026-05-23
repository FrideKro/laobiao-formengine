import type {
  Template,
  TemplateListParams,
  TemplateListResult,
  CreateTemplateInput,
  UpdateTemplateInput,
} from "../types/template";

const API_BASE = "/api/templates";

export const templateApi = {
  async list(params: TemplateListParams = {}): Promise<TemplateListResult> {
    const searchParams = new URLSearchParams();
    if (params.search) searchParams.set("search", params.search);
    if (params.category) searchParams.set("category", params.category);
    if (params.status) searchParams.set("status", params.status);
    if (params.tag) searchParams.set("tag", params.tag);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.limit) searchParams.set("limit", String(params.limit));

    const url = `${API_BASE}?${searchParams.toString()}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("获取模板列表失败");
    return res.json();
  },

  async get(id: string): Promise<Template> {
    const res = await fetch(`${API_BASE}/${id}`);
    if (!res.ok) throw new Error("获取模板详情失败");
    return res.json();
  },

  async create(input: CreateTemplateInput): Promise<Template> {
    const res = await fetch(API_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        tags: input.tags ? JSON.stringify(input.tags) : "[]",
      }),
    });
    if (!res.ok) throw new Error("创建模板失败");
    return res.json();
  },

  async update(id: string, input: UpdateTemplateInput): Promise<Template> {
    const res = await fetch(`${API_BASE}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...input,
        tags: input.tags ? JSON.stringify(input.tags) : undefined,
      }),
    });
    if (!res.ok) throw new Error("更新模板失败");
    return res.json();
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("删除模板失败");
  },

  async exportJson(id: string): Promise<Blob> {
    const res = await fetch(`${API_BASE}/export/${id}`);
    if (!res.ok) throw new Error("导出模板失败");
    return res.blob();
  },
};
