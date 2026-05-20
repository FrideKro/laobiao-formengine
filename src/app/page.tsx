"use client";

import { FormPreview } from "@/components/form-engine/FormPreview";
import { useCallback, useEffect, useRef, useState } from "react";
import "./form-engine.css";

// ============================================================
// 类型定义
// ============================================================
interface TemplateInfo {
	name: string;
	file: string;
}

// ============================================================
// Page Component
// ============================================================
export default function HomePage() {
	const schemaRef = useRef<HTMLTextAreaElement>(null);
	const [schemaJson, setSchemaJson] = useState<string | null>(null);
	const [schemaError, setSchemaError] = useState<string | null>(null);
	const [templates, setTemplates] = useState<TemplateInfo[]>([]);
	const [submitToast, setSubmitToast] = useState<string | null>(null);

	// 加载模板列表
	useEffect(() => {
		fetch("/schemas/index.json")
			.then((res) => res.json())
			.then((data) => {
				const list: TemplateInfo[] = data.contract_schemas ?? [];
				setTemplates(list);
			})
			.catch(() => {
				setSchemaError("无法加载模板列表，请联系管理员处理。");
			});
	}, []);

	// 加载模板
	const handleLoadTemplate = useCallback(async (file: string) => {
		setSchemaError(null);
		try {
			const res = await fetch(file);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const schema = await res.json();
			const json = JSON.stringify(schema, null, 2);
			if (schemaRef.current) {
				schemaRef.current.value = json;
			}
			setSchemaJson(json);
		} catch (e) {
			const msg = (e as Error).message || "未知错误";
			setSchemaError(`模板加载失败：${msg}。请联系管理员处理。`);
		}
	}, []);

	// 从 Schema textarea 手动应用
	const handleApplySchema = useCallback(() => {
		setSchemaError(null);
		try {
			const raw = schemaRef.current?.value.trim();
			if (!raw) {
				setSchemaError("Schema 内容为空。请粘贴合同模板 JSON 后点击「应用」。");
				return;
			}
			JSON.parse(raw);
			setSchemaJson(raw);
		} catch {
			setSchemaError(
				"Schema JSON 格式不正确，无法解析。请联系管理员确认模板内容。",
			);
		}
	}, []);

	// 重置表单
	const handleReset = useCallback(() => {
		setSchemaError(null);
		setSubmitToast(null);
		setSchemaJson(null);
		if (schemaRef.current) schemaRef.current.value = "";
	}, []);

	// 格式化 Schema
	const handleFormat = useCallback(() => {
		if (schemaRef.current) {
			try {
				const raw = schemaRef.current.value;
				const parsed = JSON.parse(raw);
				schemaRef.current.value = JSON.stringify(parsed, null, 2);
			} catch {
				setSchemaError("JSON 格式不正确，无法格式化。");
			}
		}
	}, []);

	// 复制输出
	const handleCopy = useCallback(async () => {
		const outputEl = document.querySelector(
			'textarea[placeholder="填写表单后数据将实时显示..."]',
		) as HTMLTextAreaElement | null;
		if (outputEl) {
			await navigator.clipboard.writeText(outputEl.value);
			setSubmitToast("已复制到剪贴板");
			setTimeout(() => setSubmitToast(null), 2000);
		}
	}, []);

	return (
		<div className="min-h-screen flex flex-col bg-background">
			{/* Header */}
			<header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
				<div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
					<div className="flex items-center gap-3">
						<div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
							<svg
								width="18"
								height="18"
								viewBox="0 0 24 24"
								fill="none"
								stroke="white"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								role="img"
								aria-label="文档图标"
							>
								<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
								<polyline points="14 2 14 8 20 8" />
								<line x1="16" y1="13" x2="8" y2="13" />
								<line x1="16" y1="17" x2="8" y2="17" />
								<polyline points="10 9 9 9 8 9" />
							</svg>
						</div>
						<h1 className="text-lg font-semibold tracking-tight">
							OA 动态表单引擎
						</h1>
						<span className="hidden sm:inline-flex items-center text-xs text-muted-foreground border rounded-full px-2 py-0.5">
							JSON Schema Driven
						</span>
					</div>
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={handleReset}
							className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
						>
							<svg
								width="14"
								height="14"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								role="img"
								aria-label="重置"
							>
								<polyline points="1 4 1 10 7 10" />
								<path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
							</svg>
							重置
						</button>
						{schemaJson && (
							<button
								type="button"
								onClick={handleCopy}
								className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-primary-foreground bg-primary rounded-md hover:bg-primary/90 transition-colors"
							>
								复制数据
							</button>
						)}
					</div>
				</div>
			</header>

			{/* Toast */}
			{submitToast && (
				<div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-top-2 duration-300">
					<div className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-primary text-primary-foreground rounded-lg shadow-lg">
						<svg
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							role="img"
							aria-label="提示"
						>
							<polyline points="20 6 9 17 4 12" />
						</svg>
						{submitToast}
					</div>
				</div>
			)}

			{/* Main Content */}
			<main className="flex-1 max-w-[1600px] mx-auto w-full px-4 sm:px-6 py-6">
				<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
					{/* Left Panel - Schema & Output */}
					<aside className="lg:col-span-4 xl:col-span-3 space-y-4">
						{/* Template Selector */}
						<div className="rounded-xl border bg-card shadow-sm overflow-hidden">
							<div className="flex items-center gap-2 px-4 py-2.5 border-b bg-muted/50">
								<span className="w-2 h-2 rounded-full bg-violet-500" />
								<span className="text-sm font-semibold">合同模板</span>
							</div>
							<div className="p-3 space-y-2">
								{templates.length === 0 ? (
									<p className="text-xs text-muted-foreground">加载中...</p>
								) : (
									templates.map((tpl) => (
										<button
											type="button"
											key={tpl.file}
											onClick={() => handleLoadTemplate(`/schemas/${tpl.file}`)}
											className="w-full text-left px-3 py-2 text-sm border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
										>
											{tpl.name}
										</button>
									))
								)}
								<p className="text-xs text-muted-foreground pt-1">
									选择模板后表单将自动渲染
								</p>
							</div>
						</div>

						{/* Schema Panel */}
						<div className="rounded-xl border bg-card shadow-sm overflow-hidden">
							<div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/50">
								<div className="flex items-center gap-2">
									<span className="w-2 h-2 rounded-full bg-emerald-500" />
									<span className="text-sm font-semibold">Schema 定义</span>
								</div>
								<div className="flex items-center gap-1">
									<button
										type="button"
										onClick={handleFormat}
										className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-accent"
										title="格式化 JSON"
									>
										格式化
									</button>
									<button
										type="button"
										onClick={handleApplySchema}
										className="text-xs font-medium text-primary hover:text-primary/80 transition-colors px-2 py-1 rounded hover:bg-accent"
										title="应用 Schema"
									>
										应用
									</button>
								</div>
							</div>
							<textarea
								ref={schemaRef}
								id="schema"
								className="w-full h-[320px] sm:h-[400px] p-3 text-xs font-mono leading-relaxed bg-background text-foreground resize-none outline-none"
								placeholder="请粘贴合同模板 JSON，或从上方选择模板加载..."
								spellCheck={false}
							/>
						</div>

						{/* Schema Error */}
						{schemaError && (
							<div className="rounded-xl border border-destructive/50 bg-destructive/5 shadow-sm overflow-hidden">
								<div className="flex items-start gap-2 px-4 py-3">
									<svg
										width="16"
										height="16"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="text-destructive shrink-0 mt-0.5"
										role="img"
										aria-label="错误"
									>
										<circle cx="12" cy="12" r="10" />
										<line x1="12" y1="8" x2="12" y2="12" />
										<line x1="12" y1="16" x2="12.01" y2="16" />
									</svg>
									<span className="text-sm text-destructive">
										{schemaError}
									</span>
								</div>
							</div>
						)}
					</aside>

					{/* Right Panel - Dynamic Form */}
					<section className="lg:col-span-8 xl:col-span-9">
						<FormPreview schemaJson={schemaJson} />
					</section>
				</div>
			</main>
		</div>
	);
}
