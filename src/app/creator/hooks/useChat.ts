import { useCallback, useEffect, useRef, useState } from "react";
import { validateSchema } from "@/lib/form-engine/validate-schema";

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
const MAX_SCHEMA_RETRIES = 1;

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
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [mounted, setMounted] = useState(false);
	const abortRef = useRef<AbortController | null>(null);

	// 客户端挂载后从 localStorage 加载消息
	useEffect(() => {
		setMessages(loadMessages());
		setMounted(true);
	}, []);

	// 持久化到 localStorage
	useEffect(() => {
		if (mounted) saveMessages(messages);
	}, [messages, mounted]);

	/**
	 * 执行一次 API 请求并处理流式响应。
	 * 返回提取的 schemaJson，若无则返回 null。
	 */
	const doFetch = useCallback(
		async (
			apiMessages: Array<{ role: string; content: string }>,
			signal: AbortSignal,
		): Promise<{ fullContent: string; schemaJson: string | null }> => {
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

			// 提取 Schema JSON
			let schemaJson: string | null = null;
			const schemaMatch = fullContent.match(/```json\s*([\s\S]*?)\s*```/);
			if (schemaMatch) {
				try {
					const parsed = JSON.parse(schemaMatch[1]);
					if (parsed.sections) {
						const json = JSON.stringify(parsed, null, 2); schemaJson = json;
						// 自动应用 Schema
						try {
							onSchema?.(json);
							setMessages((prev) =>
								prev.map((m) =>
									m.id === assistantMsg.id
										? { ...m, schema: json, schemaStatus: "applied" }
										: m,
								),
							);
						} catch {
							setMessages((prev) =>
								prev.map((m) =>
									m.id === assistantMsg.id
										? { ...m, schema: json, schemaStatus: "error" }
										: m,
								),
							);
						}
					}
				} catch {
					// JSON 解析失败
				}
			}

			return { fullContent, schemaJson };
		},
		[onSchema],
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

				// Schema 验证 → 自动重试
				if (result.schemaJson) {
					const errors = validateSchema(JSON.parse(result.schemaJson));
					if (errors.length > 0 && !controller.signal.aborted) {
						const errorText = errors
							.map((e) => `${e.path}: ${e.message}`)
							.join("\n");

						// 添加反馈用户消息
						const feedbackMsg: ChatMessage = {
							id: crypto.randomUUID(),
							role: "user",
							content: `你生成的 Schema 有以下验证错误，请修正后重新输出完整 JSON：\n${errorText}`,
							timestamp: Date.now(),
						};
						setMessages((prev) => [...prev, feedbackMsg]);

						// 重试（最多 MAX_SCHEMA_RETRIES 次）
						for (let retry = 0; retry < MAX_SCHEMA_RETRIES; retry++) {
							apiMessages.push({
								role: "assistant",
								content: result.fullContent,
							});
							apiMessages.push({
								role: "user",
								content: feedbackMsg.content,
							});

							result = await doFetch(apiMessages, controller.signal);

							if (!result.schemaJson) break;

							const retryErrors = validateSchema(JSON.parse(result.schemaJson));
							if (retryErrors.length === 0) break;

							// 还有错误且还有重试次数
							if (retry < MAX_SCHEMA_RETRIES - 1 && !controller.signal.aborted) {
								const retryErrorText = retryErrors
									.map((e) => `${e.path}: ${e.message}`)
									.join("\n");
								const retryFeedback: ChatMessage = {
									id: crypto.randomUUID(),
									role: "user",
									content: `仍有验证错误，请修正：\n${retryErrorText}`,
									timestamp: Date.now(),
								};
								setMessages((prev) => [...prev, retryFeedback]);
							}
						}
					}
				}
			} catch (e) {
				if ((e as Error).name === "AbortError") return;
				setError((e as Error).message ?? "请求失败");
				// 移除空的 assistant 消息
				setMessages((prev) =>
					prev.filter((m) => !(m.role === "assistant" && m.content === "")),
				);
			} finally {
				setIsLoading(false);
				abortRef.current = null;
			}
		},
		[isLoading, doFetch],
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

	return { messages, isLoading, error, mounted, sendMessage, stop, clear };
}
