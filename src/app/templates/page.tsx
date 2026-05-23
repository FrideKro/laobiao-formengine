"use client";

import { useRouter } from "next/navigation";
import { Plus, Search, Trash2, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useTemplates } from "@/modules/templates/hooks/useTemplates";
import { TemplateCard } from "@/modules/templates/components/TemplateCard";

export default function TemplatesPage() {
  const router = useRouter();
  const {
    data: templates,
    total,
    loading,
    params,
    selectedIds,
    fetchTemplates,
    updateParams,
    deleteTemplate,
    deleteSelected,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
  } = useTemplates({ initialParams: { page: 1, limit: 12 } });

  const handleSearch = (value: string) => {
    updateParams({ search: value });
  };

  const handleCategoryChange = (value: string) => {
    updateParams({ category: value === "all" ? undefined : value });
  };

  const handleStatusChange = (value: string) => {
    updateParams({ status: value === "all" ? undefined : value });
  };

  const handleDelete = async (id: string) => {
    if (confirm("确定要删除此模板吗？")) {
      await deleteTemplate(id);
    }
  };

  const handleDeleteSelected = async () => {
    if (confirm(`确定要删除选中的 ${selectedIds.size} 个模板吗？`)) {
      await deleteSelected();
    }
  };

  const allSelected = templates.length > 0 && selectedIds.size === templates.length;

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">模板管理</h2>
        <Button onClick={() => router.push("/templates/new")}>
          <Plus className="mr-2 h-4 w-4" />
          新建模板
        </Button>
      </div>

      {/* 搜索和筛选 */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="搜索模板名称、标题、描述..."
            className="pl-9"
            value={params.search || ""}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Select onValueChange={handleCategoryChange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="分类" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部分类</SelectItem>
              <SelectItem value="合同">合同</SelectItem>
              <SelectItem value="报表">报表</SelectItem>
              <SelectItem value="申请">申请</SelectItem>
            </SelectContent>
          </Select>
          <Select onValueChange={handleStatusChange}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              <SelectItem value="draft">草稿</SelectItem>
              <SelectItem value="published">已发布</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => fetchTemplates()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 批量操作 */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-4 p-3 bg-muted rounded-lg">
          <Checkbox
            checked={allSelected}
            onCheckedChange={toggleSelectAll}
            aria-label="全选"
          />
          <span className="text-sm">已选择 {selectedIds.size} 个模板</span>
          <Button variant="destructive" size="sm" onClick={handleDeleteSelected}>
            <Trash2 className="mr-2 h-4 w-4" />
            批量删除
          </Button>
          <Button variant="outline" size="sm" onClick={clearSelection}>
            取消选择
          </Button>
        </div>
      )}

      {/* 模板列表 */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[200px] rounded-lg" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground mb-4">暂无模板</p>
          <Button onClick={() => router.push("/templates/new")}>
            <Plus className="mr-2 h-4 w-4" />
            创建第一个模板
          </Button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-2">
            <Checkbox
              checked={allSelected}
              onCheckedChange={toggleSelectAll}
              aria-label="全选"
            />
            <span className="text-sm text-muted-foreground">
              共 {total} 个模板
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {templates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                selected={selectedIds.has(template.id)}
                onSelect={toggleSelect}
                onEdit={(id) => router.push(`/templates/edit/${id}`)}
                onPreview={(id) => router.push(`/templates/view/${id}`)}
                onDelete={handleDelete}
                onExport={(id) => window.open(`/api/templates/export/${id}`, "_blank")}
              />
            ))}
          </div>

          {/* 分页 */}
          {total > (params.limit || 12) && (
            <div className="flex justify-center gap-2 mt-6">
              <Button
                variant="outline"
                disabled={(params.page || 1) <= 1}
                onClick={() => updateParams({ page: (params.page || 1) - 1 })}
              >
                上一页
              </Button>
              <span className="flex items-center px-4 text-sm text-muted-foreground">
                第 {params.page || 1} 页 / 共 {Math.ceil(total / (params.limit || 12))} 页
              </span>
              <Button
                variant="outline"
                disabled={(params.page || 1) >= Math.ceil(total / (params.limit || 12))}
                onClick={() => updateParams({ page: (params.page || 1) + 1 })}
              >
                下一页
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
