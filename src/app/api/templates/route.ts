import { AppError } from "@/lib/errors";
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
    return Response.json(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await service.create(body);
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
