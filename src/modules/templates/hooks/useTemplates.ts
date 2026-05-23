"use client";

import { useState, useEffect, useCallback } from "react";
import { templateApi } from "../api/template-api";
import type { Template, TemplateListParams, TemplateListResult } from "../types/template";

interface UseTemplatesOptions {
  initialParams?: TemplateListParams;
  autoLoad?: boolean;
}

export function useTemplates(options: UseTemplatesOptions = {}) {
  const { initialParams = {}, autoLoad = true } = options;

  const [data, setData] = useState<Template[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<TemplateListParams>(initialParams);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const fetchTemplates = useCallback(async (queryParams?: TemplateListParams) => {
    setLoading(true);
    setError(null);
    try {
      const result = await templateApi.list(queryParams ?? params);
      setData(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    if (autoLoad) {
      fetchTemplates();
    }
  }, [autoLoad, fetchTemplates]);

  const updateParams = useCallback((newParams: Partial<TemplateListParams>) => {
    setParams((prev) => ({ ...prev, ...newParams, page: newParams.page ?? 1 }));
  }, []);

  const deleteTemplate = useCallback(async (id: string) => {
    await templateApi.delete(id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    await fetchTemplates();
  }, [fetchTemplates]);

  const deleteSelected = useCallback(async () => {
    const ids = Array.from(selectedIds);
    await Promise.all(ids.map((id) => templateApi.delete(id)));
    setSelectedIds(new Set());
    await fetchTemplates();
  }, [selectedIds, fetchTemplates]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      if (prev.size === data.length) {
        return new Set();
      }
      return new Set(data.map((t) => t.id));
    });
  }, [data]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  return {
    data,
    total,
    loading,
    error,
    params,
    selectedIds,
    fetchTemplates,
    updateParams,
    deleteTemplate,
    deleteSelected,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
  };
}
