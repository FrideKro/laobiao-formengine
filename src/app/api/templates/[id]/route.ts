import { AppError } from "@/lib/errors";
import { TemplateService } from "@/lib/services/template-service";

const service = new TemplateService();

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const result = await service.get(id);
    return Response.json(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const result = await service.update(id, body);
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
