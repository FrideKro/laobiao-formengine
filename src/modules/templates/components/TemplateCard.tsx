"use client";

import { FileText, Edit, Eye, Trash2, Download, MoreHorizontal } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Template } from "../types/template";

interface TemplateCardProps {
  template: Template;
  selected?: boolean;
  onSelect?: (id: string) => void;
  onEdit?: (id: string) => void;
  onPreview?: (id: string) => void;
  onDelete?: (id: string) => void;
  onExport?: (id: string) => void;
}

function parseTags(tagsStr: string): string[] {
  try {
    return JSON.parse(tagsStr);
  } catch {
    return [];
  }
}

export function TemplateCard({
  template,
  selected = false,
  onSelect,
  onEdit,
  onPreview,
  onDelete,
  onExport,
}: TemplateCardProps) {
  const tags = parseTags(template.tags);
  const statusLabel = template.status === "published" ? "已发布" : "草稿";
  const statusVariant = template.status === "published" ? "default" : "secondary";

  return (
    <Card className={`relative transition-shadow hover:shadow-md ${selected ? "ring-2 ring-primary" : ""}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={selected}
              onCheckedChange={() => onSelect?.(template.id)}
              aria-label={`选择 ${template.docTitle}`}
            />
            <FileText className="h-5 w-5 text-muted-foreground" />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit?.(template.id)}>
                <Edit className="mr-2 h-4 w-4" />
                编辑
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onPreview?.(template.id)}>
                <Eye className="mr-2 h-4 w-4" />
                预览
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport?.(template.id)}>
                <Download className="mr-2 h-4 w-4" />
                导出
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onDelete?.(template.id)}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                删除
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        <h3 className="font-semibold text-lg truncate">{template.docTitle}</h3>
        <p className="text-sm text-muted-foreground mt-1 truncate">
          {template.description || "无描述"}
        </p>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <Badge variant={statusVariant}>{statusLabel}</Badge>
          {template.category && (
            <Badge variant="outline">{template.category}</Badge>
          )}
          {tags.slice(0, 3).map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter className="pt-2 text-xs text-muted-foreground">
        <span>更新于 {new Date(template.updatedAt).toLocaleDateString("zh-CN")}</span>
      </CardFooter>
    </Card>
  );
}
