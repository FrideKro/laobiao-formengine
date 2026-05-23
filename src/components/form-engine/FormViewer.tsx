"use client";

import { useState } from "react";
import { FormPreview } from "./FormPreview";

type PreviewMode = "form" | "data";

interface FormViewerProps {
  schemaJson: string | null;
  onError?: (error: string | null) => void;
  onDataChange?: (data: string) => void;
  onFieldClick?: (fieldKey: string) => void;
  className?: string;
}

export function FormViewer({
  schemaJson,
  onError,
  onDataChange,
  onFieldClick,
  className,
}: FormViewerProps) {
  const [mode, setMode] = useState<PreviewMode>("form");

  return (
    <div
      className={`rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col ${className ?? ""}`}
    >
      {/* 模式切换 */}
      <div className="flex items-center border-b bg-muted/50">
        <button
          type="button"
          onClick={() => setMode("form")}
          className={`px-4 py-2.5 text-sm font-medium transition-colors ${
            mode === "form"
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
          数据结果
        </button>
      </div>

      {/* 预览区域 */}
      <div className="flex-1 flex flex-col min-h-0">
        {mode === "form" ? (
          <FormPreview
            schemaJson={schemaJson}
            onError={onError}
            onDataChange={onDataChange}
            onFieldClick={onFieldClick}
            showForm={true}
            showData={false}
          />
        ) : (
          <FormPreview
            schemaJson={schemaJson}
            onError={onError}
            onDataChange={onDataChange}
            onFieldClick={onFieldClick}
            showForm={false}
            showData={true}
          />
        )}
      </div>
    </div>
  );
}
