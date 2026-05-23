"use client";

import { useState, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JsonEditor } from "./JsonEditor";
import { FormViewer } from "./FormViewer";
import { AIPrompt } from "@/components/shared/AIPrompt";
import type { SchemaValidationError } from "@/lib/form-engine/validate-schema";

type AIPromptStatus = "idle" | "analyzing" | "generating" | "success" | "error";

interface FormEditorProps {
  initialSchema?: string;
  onSchemaChange?: (schema: string) => void;
  onAIGenerate?: (prompt: string) => Promise<string>;
  className?: string;
}

export function FormEditor({
  initialSchema = "",
  onSchemaChange,
  onAIGenerate,
  className,
}: FormEditorProps) {
  const [schemaJson, setSchemaJson] = useState(initialSchema);
  const [editorTab, setEditorTab] = useState("json");
  const [aiStatus, setAiStatus] = useState<AIPromptStatus>("idle");
  const [aiStatusMessage, setAiStatusMessage] = useState<string>("");
  const [validationErrors, setValidationErrors] = useState<SchemaValidationError[]>([]);

  const handleSchemaChange = useCallback(
    (value: string) => {
      setSchemaJson(value);
      onSchemaChange?.(value);
    },
    [onSchemaChange],
  );

  const handleAISubmit = useCallback(
    async (prompt: string) => {
      if (!onAIGenerate) return;

      setAiStatus("analyzing");
      setAiStatusMessage("正在分析用户意图");

      try {
        setAiStatus("generating");
        setAiStatusMessage("正在生成 Schema");

        const result = await onAIGenerate(prompt);

        setSchemaJson(result);
        onSchemaChange?.(result);

        setAiStatus("success");
        setAiStatusMessage("表单更新成功");

        setTimeout(() => {
          setAiStatus("idle");
          setAiStatusMessage("");
        }, 2000);
      } catch (err) {
        setAiStatus("error");
        setAiStatusMessage(err instanceof Error ? err.message : "生成失败");

        setTimeout(() => {
          setAiStatus("idle");
          setAiStatusMessage("");
        }, 3000);
      }
    },
    [onAIGenerate, onSchemaChange],
  );

  return (
    <div className={`flex flex-col md:flex-row gap-4 h-full ${className ?? ""}`}>
      {/* 左侧：编辑器 */}
      <div className="flex-1 flex flex-col min-h-0">
        <Tabs value={editorTab} onValueChange={setEditorTab} className="flex-1 flex flex-col">
          <div className="flex items-center justify-between border-b px-4 py-2">
            <TabsList>
              <TabsTrigger value="json">JSON</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="json" className="flex-1 mt-0 min-h-0">
            <JsonEditor
              value={schemaJson}
              onChange={handleSchemaChange}
              onValidationErrors={setValidationErrors}
              className="h-full"
            />
          </TabsContent>
        </Tabs>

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

      {/* 右侧：预览 */}
      <div className="flex-1 flex flex-col min-h-0 border rounded-lg overflow-hidden">
        <FormViewer
          schemaJson={schemaJson}
          onError={() => {}}
          onDataChange={() => {}}
          className="flex-1"
        />
      </div>
    </div>
  );
}
