export interface Template {
  id: string;
  name: string;
  docType: string;
  docTitle: string;
  description: string | null;
  category: string | null;
  tags: string; // JSON string
  version: number | null;
  status: string | null;
  schemaJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateListParams {
  search?: string;
  category?: string;
  status?: string;
  tag?: string;
  page?: number;
  limit?: number;
}

export interface TemplateListResult {
  data: Template[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateTemplateInput {
  name: string;
  docType: string;
  docTitle: string;
  description?: string;
  category?: string;
  tags?: string[];
  schemaJson: string;
}

export interface UpdateTemplateInput {
  name?: string;
  docType?: string;
  docTitle?: string;
  description?: string;
  category?: string;
  tags?: string[];
  status?: string;
  schemaJson?: string;
}
