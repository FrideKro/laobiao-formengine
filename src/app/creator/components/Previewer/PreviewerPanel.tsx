"use client";

import { useState } from "react";
import { JsonEditor } from "@/components/form-engine/JsonEditor";
import { FormPreview } from "@/components/form-engine/FormPreview";

type PreviewMode = "json" | "preview";

interface PreviewerPanelProps {
	editorValue: string;
	onEditorChange: (value: string) => void;
	schemaJson: string | null;
	onApply: () => void;
	schemaError: string | null;
}

export function PreviewerPanel({
	editorValue,
	onEditorChange,
	schemaJson,
	onApply,
	schemaError,
}: PreviewerPanelProps) {
	const [mode, setMode] = useState<PreviewMode>("json");

	return (
		<div className="rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col h-full">
			{/* 模式切换 */}
			<div className="flex items-center border-b bg-muted/50">
				<button
					type="button"
					onClick={() => setMode("json")}
					className={`px-4 py-2.5 text-sm font-medium transition-colors ${
						mode === "json"
							? "border-b-2 border-primary text-primary"
							: "text-muted-foreground hover:text-foreground"
					}`}
				>
					JSON 编辑
				</button>
				<button
					type="button"
					onClick={() => setMode("preview")}
					className={`px-4 py-2.5 text-sm font-medium transition-colors ${
						mode === "preview"
							? "border-b-2 border-primary text-primary"
							: "text-muted-foreground hover:text-foreground"
					}`}
				>
					表单预览
				</button>
				{mode === "json" && (
					<div className="ml-auto px-3">
						<button
							type="button"
							onClick={onApply}
							className="text-xs font-medium text-primary hover:text-primary/80 transition-colors px-2 py-1 rounded hover:bg-accent"
						>
							应用到预览
						</button>
					</div>
				)}
			</div>

			{/* 内容区域 */}
			<div className="flex-1 flex flex-col min-h-0">
				{mode === "json" ? (
					<>
						<JsonEditor
							value={editorValue}
							onChange={onEditorChange}
							className="flex-1 flex flex-col"
						/>
						{schemaError && (
							<div className="px-4 py-3 border-t border-destructive/50 bg-destructive/5">
								<p className="text-sm text-destructive">{schemaError}</p>
							</div>
						)}
					</>
				) : (
					<div className="flex-1 overflow-y-auto">
						<FormPreview schemaJson={schemaJson} />
					</div>
				)}
			</div>
		</div>
	);
}
