"use client";

import { useCallback, useState } from "react";
import { VisualEditor } from "@/app/creator/components/Previewer/VisualEditor";
import { JsonEditor } from "@/components/form-engine/JsonEditor";
import { AIPrompt } from "@/components/shared/AIPrompt";
import type { Schema } from "@/lib/form-engine";

type EditorMode = "visual" | "json";

type AIPromptStatus = "idle" | "analyzing" | "generating" | "success" | "error";

interface EditorPanelProps {
  editorValue: string;
  onEditorChange: (value: string) => void;
  onAIGenerate?: (prompt: string) => Promise<string>;
  schemaError: string | null;
  className?: string;
}

export function EditorPanel({
  editorValue,
  onEditorChange,
  onAIGenerate,
  schemaError,
  className,
}: EditorPanelProps) {
  const [mode, setMode] = useState<EditorMode>("json");
  const [aiStatus, setAiStatus] = useState<AIPromptStatus>("idle");
  const [aiStatusMessage, setAiStatusMessage] = useState<string | undefined>();

  const parsedSchema: Schema | null = (() => {
    try {
      const parsed = JSON.parse(editorValue);
      if (parsed && Array.isArray(parsed.sections)) {
        return parsed as Schema;
      }
    } catch {
      // JSON 无效
    }
    return null;
  })();

  const handleVisualChange = useCallback(
    (schema: Schema) => {
      onEditorChange(JSON.stringify(schema, null, 2));
    },
    [onEditorChange],
  );

  const handleAISubmit = useCallback(
    async (prompt: string) => {
      if (!onAIGenerate) return;
      setAiStatus("analyzing");
      setAiStatusMessage(undefined);
      try {
        setAiStatus("generating");
        const schema = await onAIGenerate(prompt);
        onEditorChange(schema);
        setAiStatus("success");
        setAiStatusMessage("表单更新成功");
        setTimeout(() => setAiStatus("idle"), 2000);
      } catch (err) {
        setAiStatus("error");
        setAiStatusMessage(err instanceof Error ? err.message : "生成失败");
      }
    },
    [onAIGenerate, onEditorChange],
  );

  return (
    <div
      className={`rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col ${className ?? ""}`}
    >
      {/* 模式切换 */}
      <div className="flex items-center border-b bg-muted/50">
        <button
          type="button"
          onClick={() => setMode("visual")}
          className={`px-4 py-2.5 text-sm font-medium transition-colors ${
            mode === "visual"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          可视化
        </button>
        <button
          type="button"
          onClick={() => setMode("json")}
          className={`px-4 py-2.5 text-sm font-medium transition-colors ${
            mode === "json"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          JSON
        </button>
      </div>

      {/* 编辑区域 */}
      <div className="flex-1 flex flex-col min-h-0">
        {mode === "visual" ? (
          <div className="flex-1 overflow-hidden">
            <VisualEditor schema={parsedSchema} onChange={handleVisualChange} />
          </div>
        ) : (
          <JsonEditor
            value={editorValue}
            onChange={onEditorChange}
            className="flex-1 flex flex-col"
          />
        )}
      </div>

      {/* Schema 错误 */}
      {schemaError && (
        <div className="px-4 py-2 border-t border-destructive/50 bg-destructive/5">
          <p className="text-xs text-destructive">{schemaError}</p>
        </div>
      )}

      {/* AI 交互框 */}
      {onAIGenerate && (
        <div className="border-t p-3">
          <AIPrompt
            onSubmit={handleAISubmit}
            status={aiStatus}
            statusMessage={aiStatusMessage}
            disabled={false}
          />
        </div>
      )}
    </div>
  );
}
