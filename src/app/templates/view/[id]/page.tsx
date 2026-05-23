"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Edit, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { FormViewer } from "@/components/form-engine/FormViewer";
import { templateApi } from "@/modules/templates/api/template-api";
import type { Template } from "@/modules/templates/types/template";

export default function ViewTemplatePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [template, setTemplate] = useState<Template | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadTemplate = async () => {
      try {
        const data = await templateApi.get(id);
        setTemplate(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "加载失败");
      } finally {
        setLoading(false);
      }
    };

    loadTemplate();
  }, [id]);

  if (loading) {
    return (
      <div className="flex-1 p-4">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  if (error || !template) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">{error || "模板不存在"}</p>
          <Button onClick={() => router.push("/templates")}>返回列表</Button>
        </div>
      </div>
    );
  }

  let tags: string[] = [];
  try {
    tags = JSON.parse(template.tags);
  } catch {
    // ignore
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push("/templates")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-lg font-semibold">{template.docTitle}</h2>
            <p className="text-sm text-muted-foreground">{template.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => window.open(`/api/templates/export/${id}`, "_blank")}
          >
            <Download className="mr-2 h-4 w-4" />
            导出
          </Button>
          <Button onClick={() => router.push(`/templates/edit/${id}`)}>
            <Edit className="mr-2 h-4 w-4" />
            编辑
          </Button>
        </div>
      </div>

      {/* 模板信息 */}
      <div className="border-b p-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={template.status === "published" ? "default" : "secondary"}>
            {template.status === "published" ? "已发布" : "草稿"}
          </Badge>
          {template.category && <Badge variant="outline">{template.category}</Badge>}
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
        {template.description && (
          <p className="text-sm text-muted-foreground mt-2">{template.description}</p>
        )}
      </div>

      {/* 预览区域 */}
      <div className="flex-1 p-4 min-h-0">
        <FormViewer
          schemaJson={template.schemaJson}
          className="h-full border rounded-lg overflow-hidden"
        />
      </div>
    </div>
  );
}
