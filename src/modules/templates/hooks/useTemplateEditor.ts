"use client";

import { useCallback, useEffect, useState } from "react";
import { validateSchema } from "@/lib/form-engine/validate-schema";
import { templateApi } from "../api/template-api";
import type { CreateTemplateInput, Template, UpdateTemplateInput } from "../types/template";

interface TemplateMetadata {
  name: string;
  docType: string;
  docTitle: string;
  description: string;
  category: string;
  tags: string[];
}

const defaultMetadata: TemplateMetadata = {
  name: "",
  docType: "form",
  docTitle: "",
  description: "",
  category: "",
  tags: [],
};

interface UseTemplateEditorOptions {
  initialTemplate?: Template;
  onSave?: (template: Template) => void;
  onCancel?: () => void;
}

export function useTemplateEditor(options: UseTemplateEditorOptions = {}) {
  const { initialTemplate, onSave, onCancel } = options;

  const [metadata, setMetadata] = useState<TemplateMetadata>(defaultMetadata);
  const [editorValue, setEditorValue] = useState("");
  const [schemaJson, setSchemaJson] = useState("");
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // initialTemplate 异步加载后，同步到编辑器状态
  useEffect(() => {
    if (!initialTemplate) return;
    let tags: string[] = [];
    try {
      tags = JSON.parse(initialTemplate.tags);
    } catch {
      // ignore
    }
    setMetadata({
      name: initialTemplate.name,
      docType: initialTemplate.docType,
      docTitle: initialTemplate.docTitle,
      description: initialTemplate.description || "",
      category: initialTemplate.category || "",
      tags,
    });
    // 格式化 JSON 以便在编辑器中阅读
    let formatted = initialTemplate.schemaJson || "";
    try {
      formatted = JSON.stringify(JSON.parse(formatted), null, 2);
    } catch {
      // 解析失败则保持原样
    }
    setEditorValue(formatted);
    setSchemaJson(formatted);
  }, [initialTemplate]);

  // editorValue 变化时自动验证并同步到 schemaJson
  useEffect(() => {
    if (!editorValue.trim()) {
      setSchemaJson("");
      setSchemaError(null);
      return;
    }
    try {
      const parsed = JSON.parse(editorValue);
      const errors = validateSchema(parsed);
      if (errors.length > 0) {
        setSchemaError(errors.map((e) => `${e.path}: ${e.message}`).join("; "));
        return;
      }
      setSchemaJson(editorValue);
      setSchemaError(null);
    } catch {
      // JSON 不完整或无效，不更新 schemaJson
    }
  }, [editorValue]);

  const updateMetadata = useCallback((updates: Partial<TemplateMetadata>) => {
    setMetadata((prev) => ({ ...prev, ...updates }));
  }, []);

  const save = useCallback(async () => {
    if (!metadata.name.trim()) {
      setError("模板名称不能为空");
      return;
    }
    if (!metadata.docTitle.trim()) {
      setError("文档标题不能为空");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      let result: Template;

      if (initialTemplate) {
        const input: UpdateTemplateInput = {
          name: metadata.name,
          docType: metadata.docType,
          docTitle: metadata.docTitle,
          description: metadata.description || undefined,
          category: metadata.category || undefined,
          tags: metadata.tags,
          schemaJson,
        };
        result = await templateApi.update(initialTemplate.id, input);
      } else {
        const input: CreateTemplateInput = {
          name: metadata.name,
          docType: metadata.docType,
          docTitle: metadata.docTitle,
          description: metadata.description || undefined,
          category: metadata.category || undefined,
          tags: metadata.tags,
          schemaJson,
        };
        result = await templateApi.create(input);
      }

      onSave?.(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }, [metadata, schemaJson, initialTemplate, onSave]);

  return {
    metadata,
    editorValue,
    schemaJson,
    schemaError,
    saving,
    error,
    updateMetadata,
    setEditorValue,
    save,
    cancel: onCancel,
  };
}
