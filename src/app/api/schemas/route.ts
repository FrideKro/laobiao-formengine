import { LocalSchemaStorage } from "@/lib/storage/local-storage";

const storage = new LocalSchemaStorage();

// GET /api/schemas - 列出所有 Schema
export async function GET() {
  try {
    const schemas = await storage.list();
    return Response.json({ schemas });
  } catch (e) {
    return Response.json({ error: (e as Error).message ?? "未知错误" }, { status: 500 });
  }
}

// POST /api/schemas - 保存 Schema
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, schema } = body as {
      name?: string;
      schema?: Record<string, unknown>;
    };

    if (!name || typeof name !== "string") {
      return Response.json({ error: "缺少 name 参数" }, { status: 400 });
    }

    if (!schema || typeof schema !== "object") {
      return Response.json({ error: "缺少 schema 参数" }, { status: 400 });
    }

    await storage.save(name, schema);
    return Response.json({ success: true, name });
  } catch (e) {
    return Response.json({ error: (e as Error).message ?? "未知错误" }, { status: 500 });
  }
}

// DELETE /api/schemas?name=xxx - 删除 Schema
export async function DELETE(request: Request) {
  try {
    const url = new URL(request.url);
    const name = url.searchParams.get("name");

    if (!name) {
      return Response.json({ error: "缺少 name 参数" }, { status: 400 });
    }

    await storage.delete(name);
    return Response.json({ success: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message ?? "未知错误" }, { status: 500 });
  }
}
