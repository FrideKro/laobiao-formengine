import { readFileSync } from "node:fs";
import { resolve } from "node:path";

interface AIConfig {
  provider: string;
  apiUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  maxTokens: number;
  prompts: {
    system: string;
    generate: string;
    edit: string;
  };
}

function loadConfig(): AIConfig {
  const configPath = resolve(process.cwd(), "config.json");
  let fileConfig: Record<string, unknown> = {};
  try {
    const raw = readFileSync(configPath, "utf-8");
    fileConfig = JSON.parse(raw);
  } catch {
    // 配置文件不存在或格式错误，使用默认值
  }

  const ai = (fileConfig.ai ?? {}) as Record<string, unknown>;
  const prompts = (ai.prompts ?? {}) as Record<string, unknown>;

  // 解析环境变量引用 ${VAR}
  function resolveEnvVar(val: unknown): string {
    if (typeof val !== "string") return String(val ?? "");
    return val.replace(/\$\{(\w+)\}/g, (_, varName: string) => {
      return process.env[varName] ?? "";
    });
  }

  return {
    provider: process.env.AI_PROVIDER ?? resolveEnvVar(ai.provider) ?? "openai",
    apiUrl: process.env.AI_API_URL ?? resolveEnvVar(ai.apiUrl) ?? "https://api.openai.com/v1",
    apiKey: process.env.AI_API_KEY ?? resolveEnvVar(ai.apiKey) ?? "",
    model: process.env.AI_MODEL ?? resolveEnvVar(ai.model) ?? "gpt-4",
    temperature: !Number.isNaN(Number(process.env.AI_TEMPERATURE))
      ? Number(process.env.AI_TEMPERATURE)
      : ((ai.temperature as number) ?? 0.7),
    maxTokens: !Number.isNaN(Number(process.env.AI_MAX_TOKENS))
      ? Number(process.env.AI_MAX_TOKENS)
      : ((ai.maxTokens as number) ?? 4096),
    prompts: {
      system: resolveEnvVar(prompts.system) ?? "",
      generate: resolveEnvVar(prompts.generate) ?? "",
      edit: resolveEnvVar(prompts.edit) ?? "",
    },
  };
}

export async function POST(request: Request) {
  const config = loadConfig();

  if (!config.apiKey) {
    return Response.json(
      {
        error: "AI API Key 未配置，请设置 OPENAI_API_KEY 环境变量或在 config.json 中配置",
      },
      { status: 500 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "请求格式错误" }, { status: 400 });
  }

  const messages = body.messages as Array<{ role: string; content: string }> | undefined;
  if (!messages || !Array.isArray(messages)) {
    return Response.json({ error: "缺少 messages 参数" }, { status: 400 });
  }

  // 构建请求：如果第一条不是 system，则注入系统提示词
  const fullMessages =
    messages[0]?.role === "system"
      ? messages
      : [{ role: "system", content: config.prompts.system }, ...messages];

  const stream = body.stream !== false; // 默认开启流式

  const upstreamBody = {
    model: (body.model as string) ?? config.model,
    messages: fullMessages,
    temperature: (body.temperature as number) ?? config.temperature,
    max_tokens: (body.maxTokens as number) ?? config.maxTokens,
    stream,
  };

  const upstreamUrl = `${config.apiUrl.replace(/\/+$/, "")}/chat/completions`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(upstreamBody),
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => "未知错误");
      return Response.json(
        { error: `上游 API 返回 ${upstream.status}: ${errText}` },
        { status: upstream.status },
      );
    }

    if (stream && upstream.body) {
      // 流式代理：直接透传 SSE
      return new Response(upstream.body, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    // 非流式：直接返回 JSON
    const data = await upstream.json();
    return Response.json(data);
  } catch (e) {
    const msg = (e as Error).message ?? "未知错误";
    return Response.json({ error: `上游 API 请求失败: ${msg}` }, { status: 502 });
  }
}
