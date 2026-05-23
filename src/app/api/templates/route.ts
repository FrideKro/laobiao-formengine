import { AppError } from "@/lib/errors";
import type { CreateTemplateRequest } from "@/lib/services/template-service";
import { TemplateService } from "@/lib/services/template-service";

const service = new TemplateService();

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get("category") ?? undefined;
    const status = url.searchParams.get("status") ?? undefined;
    const tag = url.searchParams.get("tag") ?? undefined;
    const search = url.searchParams.get("search") ?? undefined;
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "20", 10);

    const result = await service.list({ category, status, tag, search, page, limit });
    return Response.json({
      data: result.templates.map((t) => ({
        id: t.id,
        name: t.name,
        docType: t.docType,
        docTitle: t.docTitle,
        description: t.description,
        category: t.category,
        tags: JSON.stringify(t.tags),
        version: t.version,
        status: t.status,
        schemaJson: JSON.stringify(t.schema),
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      })),
      total: result.total,
      page: result.page,
      limit: result.limit,
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // 前端发送 schemaJson(字符串) + tags(JSON字符串)，service 期望 schema(对象) + tags(数组)
    const { schemaJson, tags, ...rest } = body;
    const data: Record<string, unknown> = { ...rest };

    if (schemaJson !== undefined) {
      data.schema = typeof schemaJson === "string" ? JSON.parse(schemaJson) : schemaJson;
    }
    if (tags !== undefined) {
      data.tags = typeof tags === "string" ? JSON.parse(tags) : tags;
    }

    const result = await service.create(data as unknown as CreateTemplateRequest);
    return Response.json(result, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

function handleError(error: unknown) {
  if (error instanceof AppError) {
    return Response.json({ error: error.message, code: error.code }, { status: error.statusCode });
  }

  console.error("API 错误:", error);
  return Response.json({ error: "服务器内部错误", code: "INTERNAL_ERROR" }, { status: 500 });
}
