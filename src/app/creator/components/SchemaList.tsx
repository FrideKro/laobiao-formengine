"use client";

import { useCallback, useEffect, useState } from "react";

interface SchemaInfo {
  name: string;
  docType: string;
  docTitle: string;
  updatedAt: string;
}

interface SchemaListProps {
  onLoad: (schemaJson: string, name: string) => void;
  onDelete?: (name: string) => void;
}

export function SchemaList({ onLoad, onDelete }: SchemaListProps) {
  const [schemas, setSchemas] = useState<SchemaInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSchemas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/schemas");
      if (!res.ok) throw new Error(`加载失败 (${res.status})`);
      const data = await res.json();
      setSchemas(data.schemas ?? []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchemas();
  }, [fetchSchemas]);

  const handleLoad = useCallback(
    async (name: string) => {
      try {
        const res = await fetch(`/api/schemas?name=${encodeURIComponent(name)}`);
        if (!res.ok) throw new Error(`加载失败 (${res.status})`);
        const data = await res.json();
        const json = JSON.stringify(data, null, 2);
        onLoad(json, name);
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [onLoad],
  );

  const handleDelete = useCallback(
    async (name: string) => {
      if (!onDelete) return;
      try {
        const res = await fetch(`/api/schemas?name=${encodeURIComponent(name)}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error(`删除失败 (${res.status})`);
        setSchemas((prev) => prev.filter((s) => s.name !== name));
        onDelete(name);
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [onDelete],
  );

  if (loading) {
    return <div className="px-4 py-3 text-xs text-muted-foreground">加载中...</div>;
  }

  if (error) {
    return <div className="px-4 py-3 text-xs text-destructive">{error}</div>;
  }

  if (schemas.length === 0) {
    return <div className="px-4 py-3 text-xs text-muted-foreground">暂无已保存的 Schema</div>;
  }

  return (
    <div className="divide-y">
      {schemas.map((s) => (
        <div
          key={s.name}
          className="flex items-center justify-between px-4 py-2.5 hover:bg-accent/50 transition-colors"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{s.docTitle || s.name}</p>
            <p className="text-xs text-muted-foreground truncate">{s.name}.json</p>
          </div>
          <div className="flex items-center gap-1 ml-2">
            <button
              type="button"
              onClick={() => handleLoad(s.name)}
              className="text-xs text-primary hover:text-primary/80 px-2 py-1 rounded hover:bg-accent transition-colors"
            >
              加载
            </button>
            {onDelete && (
              <button
                type="button"
                onClick={() => handleDelete(s.name)}
                className="text-xs text-destructive hover:text-destructive/80 px-2 py-1 rounded hover:bg-accent transition-colors"
              >
                删除
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
