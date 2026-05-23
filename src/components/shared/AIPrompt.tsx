"use client";

import { useState, useCallback } from "react";
import { Send, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type AIPromptStatus = "idle" | "analyzing" | "generating" | "success" | "error";

interface AIPromptProps {
  onSubmit: (prompt: string) => void;
  status: AIPromptStatus;
  statusMessage?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const statusConfig: Record<AIPromptStatus, { label: string; color: string }> = {
  idle: { label: "", color: "text-muted-foreground" },
  analyzing: { label: "正在分析用户意图", color: "text-blue-500" },
  generating: { label: "正在生成 Schema", color: "text-blue-500" },
  success: { label: "表单更新成功", color: "text-green-500" },
  error: { label: "生成失败", color: "text-red-500" },
};

export function AIPrompt({
  onSubmit,
  status,
  statusMessage,
  placeholder = "请描述你想要的表单...",
  disabled = false,
  className,
}: AIPromptProps) {
  const [input, setInput] = useState("");

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim() || disabled) return;
      onSubmit(input.trim());
      setInput("");
    },
    [input, disabled, onSubmit],
  );

  const isLoading = status === "analyzing" || status === "generating";
  const config = statusConfig[status];

  return (
    <div className={className}>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          disabled={disabled || isLoading}
          className="flex-1"
        />
        <Button type="submit" size="icon" disabled={!input.trim() || disabled || isLoading}>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
      {(status !== "idle" || statusMessage) && (
        <p className={`text-xs mt-1.5 ${config.color}`}>
          {statusMessage || config.label}
        </p>
      )}
    </div>
  );
}
