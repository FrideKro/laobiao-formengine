"use client";

import type { Schema } from "@/lib/form-engine";
import { FormPreview } from "@/components/form-engine/FormPreview";
import { JsonEditor } from "@/components/form-engine/JsonEditor";
import { ChatPanel } from "./components/ChatPanel";
import { useChat } from "./hooks/useChat";
import { useCallback, useState } from "react";
import "../form-engine.css";

const EXAMPLE_SCHEMA: Schema = {
	docType: "leave_request",
	docTitle: "请假申请表",
	sections: [
		{
			key: "basic",
			title: "基本信息",
			layout: 2,
			fields: [
				{
					key: "applicant",
					type: "string",
					label: "申请人",
					required: true,
				},
				{
					key: "department",
					type: "string",
					label: "部门",
				},
				{
					key: "leave_type",
					type: "select",
					label: "请假类型",
					required: true,
					options: [
						{ label: "年假", value: "annual" },
						{ label: "事假", value: "personal" },
						{ label: "病假", value: "sick" },
					],
				},
				{
					key: "start_date",
					type: "date",
					label: "开始日期",
					required: true,
				},
				{
					key: "end_date",
					type: "date",
					label: "结束日期",
					required: true,
				},
				{
					key: "reason",
					type: "textarea",
					label: "请假事由",
				},
			],
		},
	],
};

export default function CreatorPage() {
	const [editorValue, setEditorValue] = useState("");
	const [schemaJson, setSchemaJson] = useState<string | null>(null);
	const [schemaError, setSchemaError] = useState<string | null>(null);

	// AI 生成 Schema 时自动填入编辑器并应用预览
	const handleAISchema = useCallback((json: string) => {
		setEditorValue(json);
		setSchemaJson(json);
		setSchemaError(null);
	}, []);

	const chat = useChat({ onSchema: handleAISchema });

	// 应用 Schema（将编辑器内容提交到 FormPreview）
	const handleApplySchema = useCallback(() => {
		setSchemaError(null);
		const raw = editorValue.trim();
		if (!raw) {
			setSchemaError("Schema 内容为空");
			return;
		}
		try {
			JSON.parse(raw);
			setSchemaJson(raw);
		} catch {
			setSchemaError("JSON 格式不正确");
		}
	}, [editorValue]);

	// 重置
	const handleReset = useCallback(() => {
		setSchemaError(null);
		setSchemaJson(null);
		setEditorValue("");
		chat.clear();
	}, [chat]);

	// 加载示例 Schema
	const handleLoadExample = useCallback(() => {
		const json = JSON.stringify(EXAMPLE_SCHEMA, null, 2);
		setEditorValue(json);
		setSchemaError(null);
		setSchemaJson(json);
	}, []);

	return (
		<div className="min-h-screen flex flex-col bg-background">
			{/* Header */}
			<header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
				<div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
					<div className="flex items-center gap-3">
						<h1 className="text-lg font-semibold tracking-tight">
							Creator + Previewer
						</h1>
						<span className="text-xs text-muted-foreground border rounded-full px-2 py-0.5">
							P1: AI 对话
						</span>
					</div>
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={handleLoadExample}
							className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
						>
							加载示例
						</button>
						<button
							type="button"
							onClick={handleReset}
							className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
						>
							重置
						</button>
					</div>
				</div>
			</header>

			{/* Main Content */}
			<main className="flex-1 max-w-[1600px] mx-auto w-full px-4 sm:px-6 py-6">
				<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
					{/* Left Panel - ChatPanel */}
					<aside className="lg:col-span-4 space-y-4">
						<div className="h-[500px]">
							<ChatPanel
								messages={chat.messages}
								isLoading={chat.isLoading}
								error={chat.error}
								onSend={(content) => chat.sendMessage(content, schemaJson ?? undefined)}
								onStop={chat.stop}
								onClear={chat.clear}
							/>
						</div>
					</aside>

					{/* Center Panel - Monaco Editor */}
					<div className="lg:col-span-4 space-y-4">
						<div className="rounded-xl border bg-card shadow-sm overflow-hidden flex flex-col h-[500px]">
							<JsonEditor
								value={editorValue}
								onChange={setEditorValue}
								className="flex-1 flex flex-col"
							/>
							<button
								type="button"
								onClick={handleApplySchema}
								className="mx-4 mb-4 px-4 py-2 text-sm font-medium text-primary-foreground bg-primary rounded-md hover:bg-primary/90 transition-colors"
							>
								应用到预览
							</button>
							{schemaError && (
								<div className="px-4 py-3 border-t border-destructive/50 bg-destructive/5">
									<p className="text-sm text-destructive">{schemaError}</p>
								</div>
							)}
						</div>
					</div>

					{/* Right Panel - 表单预览 */}
					<section className="lg:col-span-4">
						<FormPreview schemaJson={schemaJson} />
					</section>
				</div>
			</main>
		</div>
	);
}
