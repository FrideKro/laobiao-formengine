import { validateSchema } from "@/lib/form-engine/validate-schema";

const MAX_RETRIES = 3;

/**
 * 从 AI 响应文本中提取 Schema JSON
 * 系统提示词要求 AI 以 ```json ``` 代码块输出
 */
function extractSchemaJson(content: string): string | null {
  // 尝试从 markdown 代码块中提取
  const fenceMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
  const jsonStr = fenceMatch ? fenceMatch[1] : content.trim();

  try {
    const parsed = JSON.parse(jsonStr);
    if (parsed && Array.isArray(parsed.sections)) {
      return JSON.stringify(parsed, null, 2);
    }
  } catch {
    // JSON 解析失败
  }
  return null;
}

/**
 * 调用 AI 生成 Schema，包含提取、验证和重试逻辑
 */
export async function generateSchema(prompt: string, currentSchema?: string): Promise<string> {
  const messages: Array<{ role: string; content: string }> = [];

  // 如果有当前 schema，附在消息中供 AI 参考
  if (currentSchema) {
    messages.push({
      role: "user",
      content: `当前 Schema：\n\`\`\`json\n${currentSchema}\n\`\`\`\n\n${prompt}`,
    });
  } else {
    messages.push({ role: "user", content: prompt });
  }

  let lastError = "";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, stream: false }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.error || "AI 生成失败");
    }

    const data = await res.json();
    const content: string = data.choices?.[0]?.message?.content || "";

    // 提取 Schema JSON
    const schemaJson = extractSchemaJson(content);
    if (!schemaJson) {
      lastError = "AI 未返回有效的 Schema JSON";
      // 追加重试消息
      messages.push({ role: "assistant", content });
      messages.push({
        role: "user",
        content:
          "你的回复中未包含有效的 Schema JSON。请只输出一个包含 sections 数组的 JSON 代码块。",
      });
      continue;
    }

    // 验证 Schema
    const parsed = JSON.parse(schemaJson);
    const errors = validateSchema(parsed);
    if (errors.length === 0) {
      return schemaJson;
    }

    lastError = errors.map((e) => `${e.path}: ${e.message}`).join("; ");
    // 追加重试消息
    messages.push({ role: "assistant", content });
    messages.push({
      role: "user",
      content: `Schema 验证失败，错误如下：\n${lastError}\n\n请修正后重新输出完整的 Schema JSON。`,
    });
  }

  throw new Error(`Schema 生成失败（已重试 ${MAX_RETRIES} 次）：${lastError}`);
}
