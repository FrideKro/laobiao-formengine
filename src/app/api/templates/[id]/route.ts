import { AppError } from "@/lib/errors";
import { TemplateService } from "@/lib/services/template-service";

const service = new TemplateService();

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const result = await service.get(id);
    return Response.json({
      id: result.id,
      name: result.name,
      docType: result.docType,
      docTitle: result.docTitle,
      description: result.description,
      category: result.category,
      tags: JSON.stringify(result.tags),
      version: result.version,
      status: result.status,
      schemaJson: JSON.stringify(result.schema),
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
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

    const result = await service.update(id, data as any);
    return Response.json(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await service.delete(id);
    return Response.json({ success: true });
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
