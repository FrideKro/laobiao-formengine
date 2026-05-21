import { useCallback, useEffect, useRef, useState } from "react";

export interface ChatMessage {
	id: string;
	role: "user" | "assistant";
	content: string;
	reasoning?: string; // AI 思考过程（reasoning tokens）
	schema?: string; // AI 生成的 Schema JSON（仅 assistant 消息）
	schemaStatus?: "applied" | "error"; // Schema 应用状态
	timestamp: number;
}

const STORAGE_KEY = "creator-chat-messages";

function loadMessages(): ChatMessage[] {
	if (typeof window === "undefined") return [];
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (!stored) return [];
		const parsed = JSON.parse(stored);
		if (Array.isArray(parsed)) return parsed as ChatMessage[];
	} catch {
		// 忽略解析错误
	}
	return [];
}

function saveMessages(messages: ChatMessage[]) {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
	} catch {
		// localStorage 可能已满，忽略
	}
}

interface UseChatOptions {
	/** 收到 AI Schema 时的回调 */
	onSchema?: (schemaJson: string) => void;
}

export function useChat({ onSchema }: UseChatOptions = {}) {
	const [messages, setMessages] = useState<ChatMessage[]>(loadMessages);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const abortRef = useRef<AbortController | null>(null);

	// 持久化到 localStorage
	useEffect(() => {
		saveMessages(messages);
	}, [messages]);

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

			// 构建 API 消息
			const apiMessages: Array<{ role: string; content: string }> = [];

			// 如果有当前 Schema，作为上下文
			if (currentSchema) {
				apiMessages.push({
					role: "user",
					content: `当前 Schema：\n\`\`\`json\n${currentSchema}\n\`\`\``,
				});
			}

			apiMessages.push({ role: "user", content: content.trim() });

			// 添加占位 assistant 消息
			const assistantMsg: ChatMessage = {
				id: crypto.randomUUID(),
				role: "assistant",
				content: "",
				reasoning: undefined,
				schema: undefined,
				schemaStatus: undefined,
				timestamp: Date.now(),
			};
			setMessages((prev) => [...prev, assistantMsg]);

			setIsLoading(true);
			const controller = new AbortController();
			abortRef.current = controller;

			try {
				const res = await fetch("/api/ai", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						messages: apiMessages,
						stream: true,
					}),
					signal: controller.signal,
				});

				if (!res.ok) {
					const errData = await res.json().catch(() => null);
					throw new Error(errData?.error ?? `API 返回 ${res.status}`);
				}

				if (!res.body) {
					throw new Error("响应体为空");
				}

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
									prev.map((m) =>
										m.id === assistantMsg.id
											? { ...m, reasoning: fullReasoning }
											: m,
									),
								);
							}
							if (delta?.content) {
								fullContent += delta.content;
								setMessages((prev) =>
									prev.map((m) =>
										m.id === assistantMsg.id
											? { ...m, content: fullContent }
											: m,
									),
								);
							}
						} catch {
							// 忽略解析错误
						}
					}
				}

				// 尝试从响应中提取 Schema JSON
				const schemaMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/);
				if (schemaMatch) {
					try {
						const parsed = JSON.parse(schemaMatch[1]);
						if (parsed.sections) {
							const schemaJson = JSON.stringify(parsed, null, 2);
							// 自动应用 Schema
							try {
								onSchema?.(schemaJson);
								setMessages((prev) =>
									prev.map((m) =>
										m.id === assistantMsg.id
											? { ...m, schema: schemaJson, schemaStatus: "applied" }
											: m,
									),
								);
							} catch {
								setMessages((prev) =>
									prev.map((m) =>
										m.id === assistantMsg.id
											? { ...m, schema: schemaJson, schemaStatus: "error" }
											: m,
									),
								);
							}
						}
					} catch {
						// JSON 解析失败，忽略
					}
				}
			} catch (e) {
				if ((e as Error).name === "AbortError") return;
				setError((e as Error).message ?? "请求失败");
				// 移除空的 assistant 消息
				setMessages((prev) =>
					prev.filter(
						(m) => !(m.id === assistantMsg.id && m.content === ""),
					),
				);
			} finally {
				setIsLoading(false);
				abortRef.current = null;
			}
		},
		[isLoading, onSchema],
	);

	const stop = useCallback(() => {
		abortRef.current?.abort();
		setIsLoading(false);
	}, []);

	const clear = useCallback(() => {
		stop();
		setMessages([]);
		setError(null);
		localStorage.removeItem(STORAGE_KEY);
	}, [stop]);

	return { messages, isLoading, error, sendMessage, stop, clear };
}
