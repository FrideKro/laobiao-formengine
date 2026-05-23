import { useCallback, useEffect, useRef, useState } from "react";
import { validateSchema } from "@/lib/form-engine/validate-schema";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning?: string; // AI 思考过程（reasoning tokens）
  schema?: string; // AI 生成的 Schema JSON（仅 assistant 消息）
  schemaStatus?: "applied" | "error" | "retrying"; // Schema 应用状态
  timestamp: number;
}

const STORAGE_KEY = "creator-chat-messages";
const MAX_SCHEMA_RETRIES = 3;

function loadMessages(key: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed)) return parsed as ChatMessage[];
  } catch {
    // 忽略解析错误
  }
  return [];
}

function saveMessages(key: string, messages: ChatMessage[]) {
  try {
    localStorage.setItem(key, JSON.stringify(messages));
  } catch {
    // localStorage 可能已满，忽略
  }
}

interface UseChatOptions {
  /** 收到 AI Schema 时的回调 */
  onSchema?: (schemaJson: string) => void;
  /** localStorage 存储键名 */
  storageKey?: string;
}

export function useChat({ onSchema, storageKey = STORAGE_KEY }: UseChatOptions = {}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // 客户端挂载后从 localStorage 加载消息
  useEffect(() => {
    setMessages(loadMessages(storageKey));
    setMounted(true);
  }, [storageKey]);

  // 持久化到 localStorage
  useEffect(() => {
    if (mounted) saveMessages(storageKey, messages);
  }, [messages, mounted, storageKey]);

  /**
   * 执行一次 API 请求并处理流式响应。
   * @param existingMsgId 若提供则复用已有消息，否则创建新消息
   */
  const doFetch = useCallback(
    async (
      apiMessages: Array<{ role: string; content: string }>,
      signal: AbortSignal,
      existingMsgId?: string,
    ): Promise<{
      msgId: string;
      fullContent: string;
      schemaJson: string | null;
    }> => {
      // 创建或复用 assistant 消息
      let msgId = existingMsgId ?? "";
      if (!existingMsgId) {
        msgId = crypto.randomUUID();
        const assistantMsg: ChatMessage = {
          id: msgId,
          role: "assistant",
          content: "",
          reasoning: undefined,
          schema: undefined,
          schemaStatus: undefined,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        // 复用：清空内容，标记重试中
        setMessages((prev) =>
          prev.map((m) =>
            m.id === existingMsgId
              ? {
                  ...m,
                  content: "",
                  reasoning: undefined,
                  schemaStatus: "retrying" as const,
                }
              : m,
          ),
        );
      }

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages, stream: true }),
        signal,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error ?? `API 返回 ${res.status}`);
      }
      if (!res.body) throw new Error("响应体为空");

      // 读取 SSE 流
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";
      let fullReasoning = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta;
            if (delta?.reasoning) {
              fullReasoning += delta.reasoning;
              setMessages((prev) =>
                prev.map((m) => (m.id === msgId ? { ...m, reasoning: fullReasoning } : m)),
              );
            }
            if (delta?.content) {
              fullContent += delta.content;
              setMessages((prev) =>
                prev.map((m) => (m.id === msgId ? { ...m, content: fullContent } : m)),
              );
            }
          } catch {
            // 忽略解析错误
          }
        }
      }

      // 提取 Schema JSON
      let schemaJson: string | null = null;
      const schemaMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/);
      if (schemaMatch) {
        try {
          const parsed = JSON.parse(schemaMatch[1]);
          if (parsed.sections) {
            schemaJson = JSON.stringify(parsed, null, 2);
          }
        } catch {
          // JSON 解析失败
        }
      }

      return { msgId, fullContent, schemaJson };
    },
    [],
  );

  const sendMessage = useCallback(
    async (content: string, currentSchema?: string) => {
      if (!content.trim() || isLoading) return;

      setError(null);

      // 添加用户消息
      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: content.trim(),
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);

      setIsLoading(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        // 构建初始 API 消息
        const apiMessages: Array<{ role: string; content: string }> = [];
        if (currentSchema) {
          apiMessages.push({
            role: "user",
            content: `当前 Schema：\n\`\`\`json\n${currentSchema}\n\`\`\``,
          });
        }
        apiMessages.push({ role: "user", content: content.trim() });

        let result = await doFetch(apiMessages, controller.signal);

        // Schema 验证 → 循环重试直到通过
        if (result.schemaJson) {
          let errors = validateSchema(JSON.parse(result.schemaJson));

          for (
            let retry = 0;
            retry < MAX_SCHEMA_RETRIES && errors.length > 0 && !controller.signal.aborted;
            retry++
          ) {
            const errorText = errors.map((e) => `${e.path}: ${e.message}`).join("\n");

            // 更新消息状态为重试中
            setMessages((prev) =>
              prev.map((m) =>
                m.id === result.msgId ? { ...m, schemaStatus: "retrying" as const } : m,
              ),
            );

            // 构建重试请求（不添加用户消息）
            apiMessages.push(
              { role: "assistant", content: result.fullContent },
              {
                role: "user",
                content: `Schema 验证失败，请修正以下错误后重新输出完整 JSON：\n${errorText}`,
              },
            );

            // 复用同一条 assistant 消息
            result = await doFetch(apiMessages, controller.signal, result.msgId);

            if (!result.schemaJson) break;
            errors = validateSchema(JSON.parse(result.schemaJson));
          }

          // 最终应用 Schema
          const finalSchema = result.schemaJson;
          if (finalSchema && !controller.signal.aborted) {
            const finalErrors = validateSchema(JSON.parse(finalSchema));
            const status = finalErrors.length === 0 ? "applied" : "error";
            if (status === "applied") {
              try {
                onSchema?.(finalSchema);
              } catch {
                // 应用失败
              }
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === result.msgId ? { ...m, schema: finalSchema, schemaStatus: status } : m,
              ),
            );
          }
        }
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setError((e as Error).message ?? "请求失败");
        // 移除空的 assistant 消息
        setMessages((prev) => prev.filter((m) => !(m.role === "assistant" && m.content === "")));
      } finally {
        setIsLoading(false);
        abortRef.current = null;
      }
    },
    [isLoading, doFetch, onSchema],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setIsLoading(false);
  }, []);

  const clear = useCallback(() => {
    stop();
    setMessages([]);
    setError(null);
    localStorage.removeItem(storageKey);
  }, [stop, storageKey]);

  return { messages, isLoading, error, mounted, sendMessage, stop, clear };
}
