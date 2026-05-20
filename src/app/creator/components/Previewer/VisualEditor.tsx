"use client";

import { useCallback, useState } from "react";
import {
	DndContext,
	closestCenter,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
	type DragEndEvent,
} from "@dnd-kit/core";
import {
	SortableContext,
	sortableKeyboardCoordinates,
	useSortable,
	verticalListSortingStrategy,
	arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Schema, Section, FieldDef } from "@/lib/form-engine";

interface VisualEditorProps {
	schema: Schema | null;
	onChange: (schema: Schema) => void;
}

const FIELD_TYPES = [
	{ value: "string", label: "单行文本" },
	{ value: "textarea", label: "多行文本" },
	{ value: "number", label: "数字" },
	{ value: "boolean", label: "开关" },
	{ value: "date", label: "日期" },
	{ value: "datetime", label: "日期时间" },
	{ value: "select", label: "下拉选择" },
	{ value: "radio", label: "单选" },
	{ value: "checkbox", label: "多选" },
	{ value: "file", label: "文件上传" },
	{ value: "object", label: "嵌套对象" },
	{ value: "divider", label: "分隔线" },
	{ value: "description", label: "说明文本" },
];

const TYPE_BADGE_COLORS: Record<string, string> = {
	string: "bg-blue-100 text-blue-700",
	textarea: "bg-blue-100 text-blue-700",
	number: "bg-green-100 text-green-700",
	boolean: "bg-purple-100 text-purple-700",
	date: "bg-orange-100 text-orange-700",
	datetime: "bg-orange-100 text-orange-700",
	select: "bg-pink-100 text-pink-700",
	radio: "bg-pink-100 text-pink-700",
	checkbox: "bg-pink-100 text-pink-700",
	file: "bg-gray-100 text-gray-700",
	object: "bg-yellow-100 text-yellow-700",
	divider: "bg-gray-100 text-gray-500",
	description: "bg-gray-100 text-gray-500",
};

function SortableFieldCard({
	field,
	isActive,
	onClick,
}: {
	field: FieldDef;
	isActive: boolean;
	onClick: () => void;
}) {
	const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
		useSortable({ id: field.key });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1,
	};

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={`flex items-center gap-2 px-3 py-2 hover:bg-accent/50 transition-colors ${
				isActive ? "bg-accent/50" : ""
			}`}
		>
			<button
				type="button"
				{...attributes}
				{...listeners}
				className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground px-1"
				aria-label="拖拽排序"
			>
				⋮⋮
			</button>
			<button
				type="button"
				onClick={onClick}
				className="flex-1 flex items-center gap-2 text-left"
			>
				<span
					className={`text-[10px] px-1.5 py-0.5 rounded ${TYPE_BADGE_COLORS[field.type] ?? "bg-gray-100 text-gray-500"}`}
				>
					{field.type}
				</span>
				<span className="text-sm flex-1 truncate">
					{field.label ?? field.key}
				</span>
				{field.required && (
					<span className="text-[10px] text-destructive">*</span>
				)}
			</button>
		</div>
	);
}

export function VisualEditor({ schema, onChange }: VisualEditorProps) {
	const [editingField, setEditingField] = useState<{
		sectionIdx: number;
		fieldIdx: number;
	} | null>(null);

	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	const updateSchema = useCallback(
		(updater: (prev: Schema) => Schema) => {
			if (!schema) return;
			onChange(updater(schema));
		},
		[schema, onChange],
	);

	const handleDragEnd = useCallback(
		(sectionIdx: number, event: DragEndEvent) => {
			const { active, over } = event;
			if (!over || active.id === over.id) return;

			updateSchema((prev) => ({
				...prev,
				sections: prev.sections.map((s, i) => {
					if (i !== sectionIdx) return s;
					const fields = s.fields ?? [];
					const oldIndex = fields.findIndex((f) => f.key === active.id);
					const newIndex = fields.findIndex((f) => f.key === over.id);
					if (oldIndex === -1 || newIndex === -1) return s;
					return { ...s, fields: arrayMove(fields, oldIndex, newIndex) };
				}),
			}));

			// 更新 editingField 索引
			if (editingField?.sectionIdx === sectionIdx) {
				const fields = schema?.sections[sectionIdx]?.fields ?? [];
				const newIdx = fields.findIndex((f) => f.key === over.id);
				if (newIdx !== -1) {
					setEditingField({ sectionIdx, fieldIdx: newIdx });
				}
			}
		},
		[updateSchema, editingField, schema],
	);

	const handleAddSection = useCallback(() => {
		updateSchema((prev) => ({
			...prev,
			sections: [
				...prev.sections,
				{
					key: `section_${prev.sections.length + 1}`,
					title: `分区 ${prev.sections.length + 1}`,
					fields: [],
				},
			],
		}));
	}, [updateSchema]);

	const handleRemoveSection = useCallback(
		(idx: number) => {
			updateSchema((prev) => ({
				...prev,
				sections: prev.sections.filter((_, i) => i !== idx),
			}));
		},
		[updateSchema],
	);

	const handleUpdateSection = useCallback(
		(idx: number, updates: Partial<Section>) => {
			updateSchema((prev) => ({
				...prev,
				sections: prev.sections.map((s, i) =>
					i === idx ? { ...s, ...updates } : s,
				),
			}));
		},
		[updateSchema],
	);

	const handleAddField = useCallback(
		(sectionIdx: number) => {
			updateSchema((prev) => ({
				...prev,
				sections: prev.sections.map((s, i) => {
					if (i !== sectionIdx) return s;
					return {
						...s,
						fields: [
							...(s.fields ?? []),
							{
								key: `field_${(s.fields?.length ?? 0) + 1}`,
								type: "string",
								label: "新字段",
							},
						],
					};
				}),
			}));
		},
		[updateSchema],
	);

	const handleRemoveField = useCallback(
		(sectionIdx: number, fieldIdx: number) => {
			updateSchema((prev) => ({
				...prev,
				sections: prev.sections.map((s, i) => {
					if (i !== sectionIdx) return s;
					return {
						...s,
						fields: (s.fields ?? []).filter((_, fi) => fi !== fieldIdx),
					};
				}),
			}));
			setEditingField(null);
		},
		[updateSchema],
	);

	const handleUpdateField = useCallback(
		(sectionIdx: number, fieldIdx: number, updates: Partial<FieldDef>) => {
			updateSchema((prev) => ({
				...prev,
				sections: prev.sections.map((s, i) => {
					if (i !== sectionIdx) return s;
					return {
						...s,
						fields: (s.fields ?? []).map((f, fi) =>
							fi === fieldIdx ? { ...f, ...updates } : f,
						),
					};
				}),
			}));
		},
		[updateSchema],
	);

	if (!schema) {
		return (
			<div className="flex flex-col items-center justify-center h-full text-muted-foreground">
				<p className="text-sm font-medium">暂无 Schema</p>
				<p className="text-xs mt-1">请先在 JSON 编辑器中输入或通过 AI 生成</p>
			</div>
		);
	}

	return (
		<div className="flex h-full">
			{/* 左侧：字段列表 */}
			<div className="flex-1 overflow-y-auto p-4 space-y-4">
				{/* Schema 基本信息 */}
				<div className="space-y-2">
					<div className="flex items-center gap-2">
						<label htmlFor="ve-doctype" className="text-xs text-muted-foreground w-16">docType</label>
						<input
							id="ve-doctype"
							type="text"
							value={schema.docType ?? ""}
							onChange={(e) =>
								updateSchema((prev) => ({ ...prev, docType: e.target.value }))
							}
							className="flex-1 text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
						/>
					</div>
					<div className="flex items-center gap-2">
						<label htmlFor="ve-doctitle" className="text-xs text-muted-foreground w-16">docTitle</label>
						<input
							id="ve-doctitle"
							type="text"
							value={schema.docTitle ?? ""}
							onChange={(e) =>
								updateSchema((prev) => ({ ...prev, docTitle: e.target.value }))
							}
							className="flex-1 text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
						/>
					</div>
				</div>

				{/* Sections */}
				{schema.sections.map((section, si) => (
					<div
						key={section.key}
						className="rounded-lg border bg-card overflow-hidden"
					>
						{/* Section Header */}
						<div className="flex items-center gap-2 px-3 py-2 bg-muted/50 border-b">
							<input
								type="text"
								value={section.title ?? ""}
								onChange={(e) =>
									handleUpdateSection(si, { title: e.target.value })
								}
								className="flex-1 text-sm font-medium bg-transparent outline-none"
							/>
							<span className="text-xs text-muted-foreground">{section.key}</span>
							<button
								type="button"
								onClick={() => handleRemoveSection(si)}
								className="text-xs text-destructive hover:text-destructive/80 px-1"
							>
								×
							</button>
						</div>

						{/* Sortable Fields */}
						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={(event) => handleDragEnd(si, event)}
						>
							<SortableContext
								items={(section.fields ?? []).map((f) => f.key)}
								strategy={verticalListSortingStrategy}
							>
								<div className="divide-y">
									{(section.fields ?? []).map((field, fi) => (
										<SortableFieldCard
											key={field.key}
											field={field}
											isActive={
												editingField?.sectionIdx === si &&
												editingField?.fieldIdx === fi
											}
											onClick={() =>
												setEditingField(
													editingField?.sectionIdx === si &&
														editingField?.fieldIdx === fi
														? null
														: { sectionIdx: si, fieldIdx: fi },
												)
											}
										/>
									))}
								</div>
							</SortableContext>
						</DndContext>

						{/* Add Field */}
						<button
							type="button"
							onClick={() => handleAddField(si)}
							className="w-full px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors border-t"
						>
							+ 添加字段
						</button>
					</div>
				))}

				{/* Add Section */}
				<button
					type="button"
					onClick={handleAddSection}
					className="w-full px-3 py-2 text-sm text-muted-foreground hover:text-foreground border border-dashed rounded-lg hover:bg-accent/50 transition-colors"
				>
					+ 添加分区
				</button>
			</div>

			{/* 右侧：属性面板 */}
			{editingField && (
				<div className="w-64 border-l overflow-y-auto p-4 space-y-3 bg-muted/30">
					<div className="flex items-center justify-between">
						<h3 className="text-sm font-semibold">字段属性</h3>
						<button
							type="button"
							onClick={() => setEditingField(null)}
							className="text-xs text-muted-foreground hover:text-foreground"
						>
							×
						</button>
					</div>
					<FieldPropertyPanel
						sectionIdx={editingField.sectionIdx}
						fieldIdx={editingField.fieldIdx}
						field={
							schema.sections[editingField.sectionIdx]?.fields?.[
								editingField.fieldIdx
							]
						}
						onUpdate={handleUpdateField}
						onRemove={handleRemoveField}
					/>
				</div>
			)}
		</div>
	);
}

function FieldPropertyPanel({
	sectionIdx,
	fieldIdx,
	field,
	onUpdate,
	onRemove,
}: {
	sectionIdx: number;
	fieldIdx: number;
	field: FieldDef | undefined;
	onUpdate: (si: number, fi: number, updates: Partial<FieldDef>) => void;
	onRemove: (si: number, fi: number) => void;
}) {
	if (!field) return null;

	return (
		<div className="space-y-3">
			<div>
				<label className="text-xs text-muted-foreground">key</label>
				<input
					type="text"
					value={field.key}
					onChange={(e) =>
						onUpdate(sectionIdx, fieldIdx, { key: e.target.value })
					}
					className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
				/>
			</div>
			<div>
				<label className="text-xs text-muted-foreground">type</label>
				<select
					value={field.type}
					onChange={(e) =>
						onUpdate(sectionIdx, fieldIdx, {
							type: e.target.value as FieldDef["type"],
						})
					}
					className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
				>
					{FIELD_TYPES.map((t) => (
						<option key={t.value} value={t.value}>
							{t.label}
						</option>
					))}
				</select>
			</div>
			<div>
				<label className="text-xs text-muted-foreground">label</label>
				<input
					type="text"
					value={field.label ?? ""}
					onChange={(e) =>
						onUpdate(sectionIdx, fieldIdx, { label: e.target.value })
					}
					className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
				/>
			</div>
			<div className="flex items-center gap-2">
				<input
					type="checkbox"
					checked={field.required ?? false}
					onChange={(e) =>
						onUpdate(sectionIdx, fieldIdx, { required: e.target.checked })
					}
					className="rounded"
				/>
				<label className="text-xs text-muted-foreground">必填</label>
			</div>
			<div>
				<label className="text-xs text-muted-foreground">placeholder</label>
				<input
					type="text"
					value={field.placeholder ?? ""}
					onChange={(e) =>
						onUpdate(sectionIdx, fieldIdx, { placeholder: e.target.value })
					}
					className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
				/>
			</div>
			{field.type === "object" && (
				<ObjectChildrenEditor
					sectionIdx={sectionIdx}
					fieldIdx={fieldIdx}
					childFields={field.children ?? []}
					onUpdate={onUpdate}
				/>
			)}
			{["select", "radio", "checkbox"].includes(field.type) && (
				<p className="text-xs text-muted-foreground">
					选项配置请在 JSON 编辑器中编辑
				</p>
			)}
			<button
				type="button"
				onClick={() => onRemove(sectionIdx, fieldIdx)}
				className="w-full px-3 py-1.5 text-xs text-destructive border border-destructive rounded hover:bg-destructive/10 transition-colors"
			>
				删除字段
			</button>
		</div>
	);
}

function ObjectChildrenEditor({
	sectionIdx,
	fieldIdx,
	childFields,
	onUpdate,
}: {
	sectionIdx: number;
	fieldIdx: number;
	childFields: FieldDef[];
	onUpdate: (si: number, fi: number, updates: Partial<FieldDef>) => void;
}) {
	const handleAddChild = () => {
		const newChild: FieldDef = {
			key: `child_${childFields.length + 1}`,
			type: "string",
			label: "子字段",
		};
		onUpdate(sectionIdx, fieldIdx, { children: [...childFields, newChild] });
	};

	const handleRemoveChild = (childIdx: number) => {
		onUpdate(sectionIdx, fieldIdx, {
			children: childFields.filter((_, i) => i !== childIdx),
		});
	};

	const handleUpdateChild = (childIdx: number, updates: Partial<FieldDef>) => {
		onUpdate(sectionIdx, fieldIdx, {
			children: childFields.map((c, i) =>
				i === childIdx ? { ...c, ...updates } : c,
			),
		});
	};

	return (
		<div className="space-y-2">
			<label className="text-xs text-muted-foreground">子字段</label>
			{childFields.map((child, ci) => (
				<div
					key={child.key}
					className="flex items-center gap-1.5 p-1.5 rounded border bg-background"
				>
					<input
						type="text"
						value={child.key}
						onChange={(e) => handleUpdateChild(ci, { key: e.target.value })}
						className="w-16 text-[11px] bg-transparent border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
						placeholder="key"
					/>
					<select
						value={child.type}
						onChange={(e) =>
							handleUpdateChild(ci, {
								type: e.target.value as FieldDef["type"],
							})
						}
						className="w-16 text-[11px] bg-transparent border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
					>
						{FIELD_TYPES.filter((t) =>
							["string", "number", "boolean", "date", "select"].includes(t.value),
						).map((t) => (
							<option key={t.value} value={t.value}>
								{t.label}
							</option>
						))}
					</select>
					<input
						type="text"
						value={child.label ?? ""}
						onChange={(e) => handleUpdateChild(ci, { label: e.target.value })}
						className="flex-1 text-[11px] bg-transparent border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
						placeholder="label"
					/>
					<button
						type="button"
						onClick={() => handleRemoveChild(ci)}
						className="text-[11px] text-destructive hover:text-destructive/80 px-0.5"
					>
						×
					</button>
				</div>
			))}
			<button
				type="button"
				onClick={handleAddChild}
				className="w-full px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground border border-dashed rounded hover:bg-accent/50 transition-colors"
			>
				+ 添加子字段
			</button>
		</div>
	);
}
