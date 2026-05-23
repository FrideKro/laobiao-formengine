"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FormEditor } from "@/components/form-engine/FormEditor";
import { useTemplateEditor } from "@/modules/templates/hooks/useTemplateEditor";

export default function NewTemplatePage() {
  const router = useRouter();

  const {
    metadata,
    schemaJson,
    saving,
    error,
    updateMetadata,
    setSchemaJson,
    save,
  } = useTemplateEditor({
    onSave: (template) => {
      router.push(`/templates/edit/${template.id}`);
    },
  });

  const handleSave = async () => {
    await save();
  };

  const handleAIGenerate = async (prompt: string): Promise<string> => {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    if (!res.ok) {
      throw new Error("AI 生成失败");
    }

    const data = await res.json();
    return data.schema;
  };

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push("/templates")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-lg font-semibold">新建模板</h2>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="mr-2 h-4 w-4" />
          {saving ? "保存中..." : "保存"}
        </Button>
      </div>

      {/* 表单信息 */}
      <div className="border-b p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">模板名称 *</Label>
            <Input
              id="name"
              value={metadata.name}
              onChange={(e) => updateMetadata({ name: e.target.value })}
              placeholder="例如：leave-application"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="docTitle">文档标题 *</Label>
            <Input
              id="docTitle"
              value={metadata.docTitle}
              onChange={(e) => updateMetadata({ docTitle: e.target.value })}
              placeholder="例如：请假申请表"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="docType">文档类型</Label>
            <Select
              value={metadata.docType}
              onValueChange={(value) => updateMetadata({ docType: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="form">表单</SelectItem>
                <SelectItem value="contract">合同</SelectItem>
                <SelectItem value="report">报表</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">分类</Label>
            <Input
              id="category"
              value={metadata.category}
              onChange={(e) => updateMetadata({ category: e.target.value })}
              placeholder="例如：人事"
            />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <Label htmlFor="description">描述</Label>
          <Textarea
            id="description"
            value={metadata.description}
            onChange={(e) => updateMetadata({ description: e.target.value })}
            placeholder="模板描述..."
            rows={2}
          />
        </div>
        {error && (
          <p className="text-sm text-destructive mt-2">{error}</p>
        )}
      </div>

      {/* 编辑器区域 */}
      <div className="flex-1 p-4 min-h-0">
        <FormEditor
          initialSchema={schemaJson}
          onSchemaChange={setSchemaJson}
          onAIGenerate={handleAIGenerate}
          className="h-full"
        />
      </div>
    </div>
  );
}
