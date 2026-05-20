"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "../hooks/useChat";

interface ChatPanelProps {
	messages: ChatMessage[];
	isLoading: boolean;
	error: string | null;
	onSend: (content: string) => void;
	onStop: () => void;
	onClear: () => void;
	onLoadSchema?: (schemaJson: string) => void;
}

export function ChatPanel({
	messages,
	isLoading,
	error,
	onSend,
	onStop,
	onClear,
	onLoadSchema,
}: ChatPanelProps) {
	const [input, setInput] = useState("");
	const messagesEndRef = useRef<HTMLDivElement>(null);

	// 新消息到达时自动滚动到底部
	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages.length]);

	const handleSubmit = useCallback(
		(e: React.FormEvent) => {
			e.preventDefault();
			if (!input.trim() || isLoading) return;
			onSend(input);
			setInput("");
		},
		[input, isLoading, onSend],
	);

	const handleKeyDown = useCallback(
		(e: React.KeyboardEvent) => {
			if (e.key === "Enter" && !e.shiftKey) {
				e.preventDefault();
				handleSubmit(e);
			}
		},
		[handleSubmit],
	);

	return (
		<div className="rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col h-full">
			{/* Header */}
			<div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/50">
				<div className="flex items-center gap-2">
					<span className="w-2 h-2 rounded-full bg-violet-500" />
					<span className="text-sm font-semibold">AI 对话</span>
				</div>
				{messages.length > 0 && (
					<button
						type="button"
						onClick={onClear}
						className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-accent"
					>
						清空
					</button>
				)}
			</div>

			{/* Messages */}
			<div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
				{messages.length === 0 && (
					<div className="flex flex-col items-center justify-center h-full text-muted-foreground">
						<p className="text-sm font-medium">描述你需要的表单</p>
						<p className="text-xs mt-1">
							例如：我需要一个请假申请表
						</p>
					</div>
				)}

				{messages.map((msg) => (
					<div
						key={msg.id}
						className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
					>
						<div
							className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
								msg.role === "user"
									? "bg-primary text-primary-foreground"
									: "bg-muted"
							}`}
						>
							{msg.content || (
								<span className="inline-block animate-pulse">
									思考中...
								</span>
							)}
							{msg.schema && (
								<button
									type="button"
									onClick={() => onLoadSchema?.(msg.schema!)}
									className="mt-2 text-xs underline opacity-80 hover:opacity-100"
								>
									已生成 Schema，点击应用
								</button>
							)}
						</div>
					</div>
				))}

				{error && (
					<div className="text-sm text-destructive bg-destructive/5 rounded-lg px-3 py-2">
						{error}
					</div>
				)}

				<div ref={messagesEndRef} />
			</div>

			{/* Input */}
			<form onSubmit={handleSubmit} className="border-t p-3">
				<div className="flex gap-2">
					<textarea
						value={input}
						onChange={(e) => setInput(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder="描述你需要的表单..."
						rows={1}
						className="flex-1 text-sm bg-background border rounded-md px-3 py-2 resize-none outline-none focus:ring-1 focus:ring-ring"
						disabled={isLoading}
					/>
					{isLoading ? (
						<button
							type="button"
							onClick={onStop}
							className="px-3 py-2 text-sm font-medium text-destructive border border-destructive rounded-md hover:bg-destructive/10 transition-colors"
						>
							停止
						</button>
					) : (
						<button
							type="submit"
							disabled={!input.trim()}
							className="px-3 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50"
						>
							发送
						</button>
					)}
				</div>
			</form>
		</div>
	);
}
