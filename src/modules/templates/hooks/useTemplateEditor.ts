"use client";

import { useState, useCallback } from "react";
import { templateApi } from "../api/template-api";
import type { Template, CreateTemplateInput, UpdateTemplateInput } from "../types/template";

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

  const [metadata, setMetadata] = useState<TemplateMetadata>(() => {
    if (initialTemplate) {
      let tags: string[] = [];
      try {
        tags = JSON.parse(initialTemplate.tags);
      } catch {
        // ignore
      }
      return {
        name: initialTemplate.name,
        docType: initialTemplate.docType,
        docTitle: initialTemplate.docTitle,
        description: initialTemplate.description || "",
        category: initialTemplate.category || "",
        tags,
      };
    }
    return defaultMetadata;
  });

  const [schemaJson, setSchemaJson] = useState(initialTemplate?.schemaJson || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    schemaJson,
    saving,
    error,
    updateMetadata,
    setSchemaJson,
    save,
    cancel: onCancel,
  };
}
