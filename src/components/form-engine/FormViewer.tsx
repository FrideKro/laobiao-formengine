"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormPreview } from "./FormPreview";

interface FormViewerProps {
  schemaJson: string | null;
  onError?: (error: string | null) => void;
  onDataChange?: (data: string) => void;
  onFieldClick?: (fieldKey: string) => void;
  className?: string;
}

export function FormViewer({
  schemaJson,
  onError,
  onDataChange,
  onFieldClick,
  className,
}: FormViewerProps) {
  const [activeTab, setActiveTab] = useState("form");

  return (
    <div className={className}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
        <div className="flex items-center justify-between border-b px-4 py-2">
          <TabsList>
            <TabsTrigger value="form">表单预览</TabsTrigger>
            <TabsTrigger value="data">数据结果</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="form" className="mt-0 h-full">
          <FormPreview
            schemaJson={schemaJson}
            onError={onError}
            onDataChange={onDataChange}
            onFieldClick={onFieldClick}
            showForm={true}
            showData={false}
          />
        </TabsContent>
        <TabsContent value="data" className="mt-0 h-full">
          <FormPreview
            schemaJson={schemaJson}
            onError={onError}
            onDataChange={onDataChange}
            onFieldClick={onFieldClick}
            showForm={false}
            showData={true}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
