"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FormPreview } from "@/components/form-engine/FormPreview";
import { JsonEditor } from "@/components/form-engine/JsonEditor";
import type { Schema } from "@/lib/form-engine";
import { VisualEditor } from "./VisualEditor";

type PreviewMode = "visual" | "json" | "preview" | "data";

interface PreviewerPanelProps {
  editorValue: string;
  onEditorChange: (value: string) => void;
  schemaJson: string | null;
  onApply: () => void;
  schemaError: string | null;
}

export function PreviewerPanel({
  editorValue,
  onEditorChange,
  schemaJson,
  onApply,
  schemaError,
}: PreviewerPanelProps) {
  const [mode, setMode] = useState<PreviewMode>("json");
  const [highlightedFieldKey, setHighlightedFieldKey] = useState<string | null>(null);

  // 从 editorValue 解析 schema 供可视化编辑器使用
  const parsedSchema = useMemo(() => {
    try {
      const parsed = JSON.parse(editorValue);
      if (parsed && Array.isArray(parsed.sections)) {
        return parsed as Schema;
      }
    } catch {
      // JSON 无效
    }
    return null;
  }, [editorValue]);

  // 可视化编辑器修改后同步回 JSON 编辑器
  const handleVisualChange = useCallback(
    (schema: Schema) => {
      onEditorChange(JSON.stringify(schema, null, 2));
    },
    [onEditorChange],
  );

  // JSON 编辑器修改后自动同步到表单预览（如果 JSON 有效）
  useEffect(() => {
    if (parsedSchema) {
      onApply();
    }
  }, [parsedSchema, onApply]);

  // 字段点击处理：切换到可视化编辑器并高亮字段
  const handleFieldClick = useCallback((fieldKey: string) => {
    // 切换到可视化模式
    setMode("visual");
    // 高亮显示对应的字段
    setHighlightedFieldKey(fieldKey);
    // 3秒后取消高亮
    setTimeout(() => setHighlightedFieldKey(null), 3000);
  }, []);

  return (
    <div className="rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col h-full">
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
        <button
          type="button"
          onClick={() => setMode("preview")}
          className={`px-4 py-2.5 text-sm font-medium transition-colors ${
            mode === "preview"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          表单预览
        </button>
        <button
          type="button"
          onClick={() => setMode("data")}
          className={`px-4 py-2.5 text-sm font-medium transition-colors ${
            mode === "data"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          表单数据
        </button>
        {mode === "json" && (
          <div className="ml-auto px-3 flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(editorValue)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-accent"
            >
              复制 JSON
            </button>
            <button
              type="button"
              onClick={onApply}
              className="text-xs font-medium text-primary hover:text-primary/80 transition-colors px-2 py-1 rounded hover:bg-accent"
            >
              应用到预览
            </button>
          </div>
        )}
        {mode === "visual" && parsedSchema && (
          <div className="ml-auto px-3">
            <button
              type="button"
              onClick={onApply}
              className="text-xs font-medium text-primary hover:text-primary/80 transition-colors px-2 py-1 rounded hover:bg-accent"
            >
              应用到预览
            </button>
          </div>
        )}
      </div>

      {/* 内容区域 */}
      <div className="flex-1 flex flex-col min-h-0">
        {mode === "visual" ? (
          <div className="flex-1 overflow-hidden">
            <VisualEditor
              schema={parsedSchema}
              onChange={handleVisualChange}
              highlightedFieldKey={highlightedFieldKey}
            />
          </div>
        ) : mode === "json" ? (
          <>
            <JsonEditor
              value={editorValue}
              onChange={onEditorChange}
              className="flex-1 flex flex-col"
            />
            {schemaError && (
              <div className="px-4 py-3 border-t border-destructive/50 bg-destructive/5">
                <p className="text-sm text-destructive">{schemaError}</p>
              </div>
            )}
          </>
        ) : mode === "preview" ? (
          <div className="flex-1 overflow-y-auto">
            <FormPreview
              schemaJson={schemaJson}
              onFieldClick={handleFieldClick}
              showForm={true}
              showData={false}
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <FormPreview
              schemaJson={schemaJson}
              onFieldClick={handleFieldClick}
              showForm={false}
              showData={true}
            />
          </div>
        )}
      </div>
    </div>
  );
}
