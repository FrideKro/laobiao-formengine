import { AppError } from "@/lib/errors";
import { TemplateService } from "@/lib/services/template-service";

const service = new TemplateService();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await service.import(body);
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
