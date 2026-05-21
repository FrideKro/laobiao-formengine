"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "../hooks/useChat";

interface ChatPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  mounted?: boolean;
  onSend: (content: string) => void;
  onStop: () => void;
  onClear: () => void;
}

/** 从 AI 内容中移除 JSON 代码块，返回剩余文本 */
function filterJsonBlocks(content: string): string {
  return content
    .replace(/```json\s*[\s\S]*?\s*```/g, "")
    .replace(/```\s*[\s\S]*?\s*```/g, "")
    .trim();
}

export function ChatPanel({
  messages,
  isLoading,
  error,
  mounted = true,
  onSend,
  onStop,
  onClear,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 新消息或内容更新时自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  });

  const handleSubmit = useCallback(
    (e: React.SyntheticEvent) => {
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
        {(!mounted || messages.length === 0) && (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <p className="text-sm font-medium">描述你需要的表单</p>
            <p className="text-xs mt-1">例如：我需要一个请假申请表</p>
          </div>
        )}

        {mounted &&
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                  msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                {msg.role === "assistant" ? (
                  <AssistantContent msg={msg} isLoading={isLoading} />
                ) : (
                  msg.content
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

/** Assistant 消息内容：折叠思考过程 + 隐藏 JSON + 状态提示 */
function AssistantContent({ msg, isLoading }: { msg: ChatMessage; isLoading: boolean }) {
  const [showReasoning, setShowReasoning] = useState(false);
  const filteredContent = filterJsonBlocks(msg.content);
  const hasReasoning = Boolean(msg.reasoning && msg.reasoning.length > 0);

  // 流式加载中且无内容无思考过程
  if (!msg.content && !msg.reasoning && isLoading) {
    return <span className="inline-block animate-pulse">思考中...</span>;
  }

  return (
    <div className="space-y-2">
      {/* 思考过程（默认折叠） */}
      {hasReasoning && (
        <div>
          <button
            type="button"
            onClick={() => setShowReasoning(!showReasoning)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
          >
            <span
              className="transition-transform"
              style={{
                display: "inline-block",
                transform: showReasoning ? "rotate(90deg)" : "rotate(0deg)",
              }}
            >
              ▶
            </span>
            思考过程
          </button>
          {showReasoning && (
            <div className="mt-1 text-xs text-muted-foreground/80 whitespace-pre-wrap border-l-2 border-muted-foreground/20 pl-2">
              {msg.reasoning}
            </div>
          )}
        </div>
      )}

      {/* 过滤后的内容（去掉 JSON 代码块） */}
      {filteredContent && <div className="whitespace-pre-wrap">{filteredContent}</div>}

      {/* Schema 应用状态 */}
      {msg.schemaStatus === "retrying" && (
        <div className="flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 rounded px-2 py-1">
          <span className="inline-block animate-spin">⟳</span>
          <span>Schema 验证中，正在自动修正...</span>
        </div>
      )}
      {msg.schemaStatus === "applied" && (
        <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 rounded px-2 py-1">
          <span>✓</span>
          <span>Schema 已更新并应用</span>
        </div>
      )}
      {msg.schemaStatus === "error" && (
        <div className="flex items-center gap-1.5 text-xs text-destructive bg-destructive/5 rounded px-2 py-1">
          <span>✗</span>
          <span>Schema 应用失败，请重新生成</span>
        </div>
      )}
    </div>
  );
}
