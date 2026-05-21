"use client";

import { useCallback, useState } from "react";
import type { Schema } from "@/lib/form-engine";
import "../form-engine.css";
import { ChatPanel } from "./components/ChatPanel";
import { HelpMenu } from "./components/HelpMenu";
import { PreviewerPanel } from "./components/Previewer/PreviewerPanel";
import { SchemaList } from "./components/SchemaList";
import { schemaTemplates } from "./data/schema-templates";
import { useChat } from "./hooks/useChat";

const EXAMPLE_SCHEMA: Schema = {
  docType: "leave_request",
  docTitle: "请假申请表",
  sections: [
    {
      key: "basic",
      title: "基本信息",
      layout: 2,
      fields: [
        { key: "applicant", type: "string", label: "申请人", required: true },
        { key: "department", type: "string", label: "部门" },
        {
          key: "leave_type",
          type: "select",
          label: "请假类型",
          required: true,
          options: [
            { label: "年假", value: "annual" },
            { label: "事假", value: "personal" },
            { label: "病假", value: "sick" },
          ],
        },
        { key: "start_date", type: "date", label: "开始日期", required: true },
        { key: "end_date", type: "date", label: "结束日期", required: true },
        { key: "reason", type: "textarea", label: "请假事由" },
      ],
    },
  ],
};

export default function CreatorPage() {
  const [editorValue, setEditorValue] = useState("");
  const [schemaJson, setSchemaJson] = useState<string | null>(null);
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [saveName, setSaveName] = useState("");
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [showSchemaList, setShowSchemaList] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);

  const handleAISchema = useCallback((json: string) => {
    setEditorValue(json);
    setSchemaJson(json);
    setSchemaError(null);
  }, []);

  const chat = useChat({ onSchema: handleAISchema });

  const handleApplySchema = useCallback(() => {
    setSchemaError(null);
    const raw = editorValue.trim();
    if (!raw) {
      setSchemaError("Schema 内容为空");
      return;
    }
    try {
      JSON.parse(raw);
      setSchemaJson(raw);
    } catch {
      setSchemaError("JSON 格式不正确");
    }
  }, [editorValue]);

  const handleReset = useCallback(() => {
    setSchemaError(null);
    setSchemaJson(null);
    setEditorValue("");
    setSaveName("");
    chat.clear();
  }, [chat]);

  const handleLoadExample = useCallback(() => {
    const json = JSON.stringify(EXAMPLE_SCHEMA, null, 2);
    setEditorValue(json);
    setSchemaError(null);
    setSchemaJson(json);
    setSaveName("leave_request");
  }, []);

  const handleLoadTemplate = useCallback((templateId: string) => {
    const template = schemaTemplates.find((t) => t.id === templateId);
    if (template) {
      const json = JSON.stringify(template.schema, null, 2);
      setEditorValue(json);
      setSchemaError(null);
      setSchemaJson(json);
      setSaveName(template.id);
      setShowTemplates(false);
    }
  }, []);

  const handleImportFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = reader.result as string;
        JSON.parse(content); // 验证 JSON 格式
        setEditorValue(content);
        setSchemaError(null);
        setSchemaJson(content);
        setSaveName(file.name.replace(/\.json$/, ""));
      } catch {
        setSaveStatus("文件格式不正确，请选择有效的 JSON 文件");
        setTimeout(() => setSaveStatus(null), 3000);
      }
    };
    reader.readAsText(file);
    // 重置 input 以便重复选择同一文件
    e.target.value = "";
  }, []);

  const handleSave = useCallback(async () => {
    if (!schemaJson) {
      setSaveStatus("没有可保存的 Schema");
      setTimeout(() => setSaveStatus(null), 2000);
      return;
    }
    const name = saveName.trim() || "untitled";
    try {
      const schema = JSON.parse(schemaJson);
      const res = await fetch("/api/schemas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, schema }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error ?? `保存失败 (${res.status})`);
      }
      setSaveStatus("保存成功");
      setSaveName(name);
    } catch (e) {
      setSaveStatus(`保存失败: ${(e as Error).message}`);
    }
    setTimeout(() => setSaveStatus(null), 3000);
  }, [schemaJson, saveName]);

  const handleExport = useCallback(() => {
    if (!schemaJson) return;
    const blob = new Blob([schemaJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${saveName || "schema"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [schemaJson, saveName]);

  const handleExportHTML = useCallback(() => {
    if (!schemaJson) return;
    try {
      const schema = JSON.parse(schemaJson);
      const title = schema.docTitle || schema.docType || "表单";

      // 生成可打印的 HTML
      let html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
	body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px 20px; color: #333; }
	h1 { text-align: center; margin-bottom: 30px; }
	.section { margin-bottom: 24px; border: 1px solid #ddd; border-radius: 4px; padding: 16px; }
	.section-title { font-weight: 600; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #eee; }
	.field { margin-bottom: 12px; display: flex; align-items: baseline; }
	.field-label { font-weight: 500; min-width: 120px; color: #666; }
	.field-value { flex: 1; border-bottom: 1px solid #eee; padding-bottom: 4px; min-height: 24px; }
	.field-required { color: #e53e3e; margin-left: 2px; }
	table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
	th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
	th { background: #f5f5f5; font-weight: 600; }
	@media print {
		body { padding: 0; }
		.no-print { display: none; }
	}
</style>
</head>
<body>
<h1>${title}</h1>`;

      for (const section of schema.sections || []) {
        html += `\n<div class="section">`;
        html += `\n<div class="section-title">${section.title || section.key}</div>`;

        if (section.type === "table") {
          html += `\n<table><thead><tr>`;
          for (const col of section.columns || []) {
            html += `<th>${col.label || col.key}${col.required ? '<span class="field-required">*</span>' : ""}</th>`;
          }
          html += `</tr></thead><tbody>`;
          const minRows = section.minRows || 1;
          for (let i = 0; i < minRows; i++) {
            html += `<tr>`;
            for (const _col of section.columns || []) {
              html += `<td>&nbsp;</td>`;
            }
            html += `</tr>`;
          }
          html += `</tbody></table>`;
        } else {
          for (const field of section.fields || []) {
            if (field.type === "divider") {
              html += `<hr style="margin: 12px 0; border: none; border-top: 1px solid #eee;">`;
            } else if (field.type === "description") {
              html += `<p style="color: #666; font-size: 14px;">${field.description || ""}</p>`;
            } else {
              html += `\n<div class="field">`;
              html += `<span class="field-label">${field.label || field.key}${field.required ? '<span class="field-required">*</span>' : ""}</span>`;
              html += `<span class="field-value">&nbsp;</span>`;
              html += `</div>`;
            }
          }
        }

        html += `\n</div>`;
      }

      html += `\n</body></html>`;

      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${saveName || "表单"}.html`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setSaveStatus("导出失败：JSON 格式不正确");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }, [schemaJson, saveName]);

  const handleLoadSaved = useCallback((json: string, name: string) => {
    setEditorValue(json);
    setSchemaJson(json);
    setSchemaError(null);
    setSaveName(name);
    setShowSchemaList(false);
  }, []);

  const handleDuplicateSchema = useCallback(() => {
    if (!schemaJson) return;
    try {
      const schema = JSON.parse(schemaJson);
      const newSchema = {
        ...schema,
        docType: schema.docType ? `${schema.docType}_copy` : undefined,
        docTitle: schema.docTitle ? `${schema.docTitle} (副本)` : undefined,
      };
      const json = JSON.stringify(newSchema, null, 2);
      setEditorValue(json);
      setSchemaJson(json);
      setSaveName(`${saveName || "schema"}_copy`);
    } catch {
      setSaveStatus("复制失败：JSON 格式不正确");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }, [schemaJson, saveName]);

  const handleToggleReadonly = useCallback(() => {
    if (!schemaJson) return;
    try {
      const schema = JSON.parse(schemaJson);
      const newSchema = { ...schema, readonly: !schema.readonly };
      const json = JSON.stringify(newSchema, null, 2);
      setEditorValue(json);
      setSchemaJson(json);
    } catch {
      setSaveStatus("操作失败：JSON 格式不正确");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }, [schemaJson]);

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <header className="shrink-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold tracking-tight">LAO BIAO</h1>
            <span className="text-xs text-muted-foreground border rounded-full px-2 py-0.5">
              P5: 体验优化
            </span>
          </div>
          <div className="flex items-center gap-2">
            {schemaJson && (
              <>
                <input
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="文件名"
                  className="w-32 text-sm bg-background border rounded-md px-2 py-1.5 outline-none focus:ring-1 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary-foreground bg-primary rounded-md hover:bg-primary/90 transition-colors"
                >
                  保存
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  导出
                </button>
                <button
                  type="button"
                  onClick={handleExportHTML}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  导出HTML
                </button>
                <button
                  type="button"
                  onClick={handleDuplicateSchema}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  复制
                </button>
                <button
                  type="button"
                  onClick={handleToggleReadonly}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  只读
                </button>
              </>
            )}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSchemaList(!showSchemaList)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                已保存
              </button>
              {showSchemaList && (
                <div className="absolute right-0 top-full mt-1 w-64 bg-card border rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
                  <SchemaList onLoad={handleLoadSaved} />
                </div>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowTemplates(!showTemplates)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
              >
                模板库
              </button>
              {showTemplates && (
                <div className="absolute right-0 top-full mt-1 w-72 bg-card border rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
                  <div className="p-2">
                    <p className="text-xs text-muted-foreground mb-2 px-2">选择模板快速开始</p>
                    {schemaTemplates.map((template) => (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() => handleLoadTemplate(template.id)}
                        className="w-full text-left px-3 py-2 rounded-md hover:bg-accent transition-colors"
                      >
                        <p className="text-sm font-medium">{template.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {template.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer">
              导入
              <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            </label>
            <button
              type="button"
              onClick={handleLoadExample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              加载示例
            </button>
            <HelpMenu />
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              重置
            </button>
          </div>
        </div>
      </header>

      {saveStatus && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100]">
          <div className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg shadow-lg">
            {saveStatus}
          </div>
        </div>
      )}

      <main className="flex-1 w-full px-4 sm:px-6 py-4 min-h-0 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-full">
          {/* 左栏 - ChatPanel */}
          <aside className="lg:col-span-5 min-h-0">
            <div className="h-full">
              <ChatPanel
                messages={chat.messages}
                isLoading={chat.isLoading}
                error={chat.error}
                mounted={chat.mounted}
                onSend={(content) => chat.sendMessage(content, schemaJson ?? undefined)}
                onStop={chat.stop}
                onClear={chat.clear}
              />
            </div>
          </aside>

          {/* 右栏 - PreviewerPanel（JSON 编辑 + 表单预览模式切换） */}
          <section className="lg:col-span-7 min-h-0">
            <div className="h-full">
              <PreviewerPanel
                editorValue={editorValue}
                onEditorChange={setEditorValue}
                schemaJson={schemaJson}
                onApply={handleApplySchema}
                schemaError={schemaError}
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
