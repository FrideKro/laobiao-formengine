"use client";

import Editor, { type OnChange, type OnMount } from "@monaco-editor/react";
import { useCallback, useRef } from "react";
import { type SchemaValidationError, validateSchema } from "@/lib/form-engine/validate-schema";

interface JsonEditorProps {
  /** 编辑器内容 */
  value: string;
  /** 内容变化回调 */
  onChange: (value: string) => void;
  /** 验证错误回调 */
  onValidationErrors?: (errors: SchemaValidationError[]) => void;
  /** 额外的 CSS 类名 */
  className?: string;
}

export function JsonEditor({ value, onChange, onValidationErrors, className }: JsonEditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const handleMount: OnMount = useCallback((editor) => {
    editorRef.current = editor;
  }, []);

  const handleChange: OnChange = useCallback(
    (newValue) => {
      if (newValue === undefined) return;
      onChange(newValue);

      // 实时验证
      try {
        const parsed = JSON.parse(newValue);
        const errors = validateSchema(parsed);
        onValidationErrors?.(errors);
      } catch {
        // JSON 格式错误，Monaco 自身会显示红波浪线
        onValidationErrors?.([]);
      }
    },
    [onChange, onValidationErrors],
  );

  const handleFormat = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.getAction("editor.action.formatDocument")?.run();
  }, []);

  return (
    <div className={`flex flex-col ${className ?? ""}`}>
      <div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/50 shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-sm font-semibold">Schema JSON</span>
        </div>
        <button
          type="button"
          onClick={handleFormat}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-accent"
        >
          格式化
        </button>
      </div>
      <div className="flex-1 min-h-0">
        <Editor
          language="json"
          value={value}
          onChange={handleChange}
          onMount={handleMount}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            wordWrap: "on",
            tabSize: 2,
            formatOnPaste: true,
            formatOnType: true,
            automaticLayout: true,
            renderLineHighlight: "none",
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            },
          }}
          theme="vs-dark"
        />
      </div>
    </div>
  );
}
