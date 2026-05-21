"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  CalculationDef,
  ColumnDef,
  FieldDef,
  RuleDef,
  Schema,
  Section,
} from "@/lib/form-engine";
import { validateSchema } from "@/lib/form-engine/validate-schema";

interface VisualEditorProps {
  schema: Schema | null;
  onChange: (schema: Schema) => void;
  /** 高亮显示的字段 key */
  highlightedFieldKey?: string | null;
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
  isHighlighted,
  onClick,
  errors,
}: {
  field: FieldDef;
  isActive: boolean;
  isHighlighted: boolean;
  onClick: () => void;
  errors?: string[];
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.key,
  });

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
      } ${isHighlighted ? "ring-2 ring-primary bg-primary/5" : ""}`}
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
      <button type="button" onClick={onClick} className="flex-1 flex items-center gap-2 text-left">
        <span
          className={`text-[10px] px-1.5 py-0.5 rounded ${TYPE_BADGE_COLORS[field.type] ?? "bg-gray-100 text-gray-500"}`}
        >
          {field.type}
        </span>
        <span className="text-sm flex-1 truncate">{field.label ?? field.key}</span>
        {field.required && <span className="text-[10px] text-destructive">*</span>}
      </button>
      {errors && errors.length > 0 && (
        <span className="text-[10px] text-destructive shrink-0" title={errors.join("\n")}>
          ⚠ {errors.length}
        </span>
      )}
    </div>
  );
}

function SortableColumnCard({
  column,
  isActive,
  onClick,
  errors,
}: {
  column: ColumnDef;
  isActive: boolean;
  onClick: () => void;
  errors?: string[];
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `col-${column.key}`,
  });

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
      <button type="button" onClick={onClick} className="flex-1 flex items-center gap-2 text-left">
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-700">
          {column.type}
        </span>
        <span className="text-sm flex-1 truncate">{column.label ?? column.key}</span>
        {column.required && <span className="text-[10px] text-destructive">*</span>}
      </button>
      {errors && errors.length > 0 && (
        <span className="text-[10px] text-destructive shrink-0" title={errors.join("\n")}>
          ⚠ {errors.length}
        </span>
      )}
    </div>
  );
}

function SortableSection({
  sectionKey,
  isCollapsed,
  onToggleCollapse,
  headerContent,
  children,
}: {
  sectionKey: string;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  headerContent: React.ReactNode;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: `section-${sectionKey}`,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border bg-card overflow-hidden">
      <div className="flex items-center gap-1 px-1 py-2 bg-muted/50 border-b">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground px-1 shrink-0"
          aria-label="拖拽排序分区"
        >
          ⋮⋮
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="text-muted-foreground hover:text-foreground px-1 shrink-0 text-xs"
          aria-label={isCollapsed ? "展开分区" : "折叠分区"}
        >
          {isCollapsed ? "▶" : "▼"}
        </button>
        {headerContent}
      </div>
      {!isCollapsed && children}
    </div>
  );
}

interface SchemaVersion {
  timestamp: number;
  schema: Schema;
  description: string;
}

export function VisualEditor({ schema, onChange, highlightedFieldKey }: VisualEditorProps) {
  const [editingField, setEditingField] = useState<{
    sectionIdx: number;
    fieldIdx: number;
    kind: "field" | "column";
  } | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [versions, setVersions] = useState<SchemaVersion[]>([]);
  const [diffVersion] = useState<SchemaVersion | null>(null);
  const [addFieldSection, setAddFieldSection] = useState<number | null>(null);

  const toggleSectionCollapse = useCallback((idx: number) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const validationErrors = useMemo(() => (schema ? validateSchema(schema) : []), [schema]);

  // 将验证错误按字段/列分组，用于内联显示
  const { sectionErrors, columnErrors } = useMemo(() => {
    const sErrs: Map<number, string[]> = new Map();
    const fErrs: Map<string, string[]> = new Map();
    const cErrs: Map<string, string[]> = new Map();
    for (const err of validationErrors) {
      // 解析路径：$.sections[N].fields[M].xxx 或 $.sections[N].columns[M].xxx
      const secMatch = err.path.match(/^\.sections\[(\d+)\]/);
      if (!secMatch) continue;
      const si = Number(secMatch[1]);
      const fieldMatch = err.path.match(/\.fields\[(\d+)\]/);
      const colMatch = err.path.match(/\.columns\[(\d+)\]/);
      if (fieldMatch && schema) {
        const fi = Number(fieldMatch[1]);
        const field = schema.sections[si]?.fields?.[fi];
        if (field) {
          const key = `${si}-${field.key}`;
          if (!fErrs.has(key)) fErrs.set(key, []);
          fErrs.get(key)?.push(err.message);
        }
      } else if (colMatch && schema) {
        const ci = Number(colMatch[1]);
        const col = schema.sections[si]?.columns?.[ci];
        if (col) {
          const key = `${si}-${col.key}`;
          if (!cErrs.has(key)) cErrs.set(key, []);
          cErrs.get(key)?.push(err.message);
        }
      } else {
        if (!sErrs.has(si)) sErrs.set(si, []);
        sErrs.get(si)?.push(err.message);
      }
    }
    return { sectionErrors: sErrs, fieldErrors: fErrs, columnErrors: cErrs };
  }, [validationErrors, schema]);

  const query = searchQuery.toLowerCase();
  const matchesField = useCallback(
    (f: FieldDef) => {
      if (!query) return true;
      return f.key.toLowerCase().includes(query) || (f.label ?? "").toLowerCase().includes(query);
    },
    [query],
  );

  // 搜索时自动展开有匹配字段的分区
  useEffect(() => {
    if (!query || !schema) return;
    const matching = new Set<number>();
    schema.sections.forEach((s, si) => {
      const fields = s.fields ?? [];
      if (fields.some(matchesField)) matching.add(si);
    });
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      for (const si of next) {
        if (matching.has(si)) next.delete(si);
      }
      return next;
    });
  }, [query, schema, matchesField]);

  // Undo/Redo 历史
  const historyRef = useRef<Schema[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const isUndoRedoRef = useRef(false);

  // 当外部 schema 变化时（非 undo/redo），重置历史并保存版本
  useEffect(() => {
    if (isUndoRedoRef.current) {
      isUndoRedoRef.current = false;
      // undo/redo 也保存版本
      if (schema) {
        setVersions((prev) => {
          const newVersions = [
            ...prev,
            { timestamp: Date.now(), schema, description: "撤销/重做操作" },
          ];
          return newVersions.slice(-20); // 保留最近 20 个版本
        });
      }
      return;
    }
    if (schema) {
      historyRef.current = [schema];
      historyIndexRef.current = 0;
      // 保存版本
      setVersions((prev) => {
        const description = prev.length === 0 ? "初始版本" : "Schema 修改";
        const newVersions = [...prev, { timestamp: Date.now(), schema, description }];
        return newVersions.slice(-20); // 保留最近 20 个版本
      });
    }
  }, [schema]);

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    isUndoRedoRef.current = true;
    onChange(historyRef.current[historyIndexRef.current]);
  }, [onChange]);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    isUndoRedoRef.current = true;
    onChange(historyRef.current[historyIndexRef.current]);
  }, [onChange]);

  const canUndo = historyIndexRef.current > 0;
  const canRedo = historyIndexRef.current < historyRef.current.length - 1;

  const updateSchema = useCallback(
    (updater: (prev: Schema) => Schema) => {
      if (!schema) return;
      const newSchema = updater(schema);
      // 推入历史
      const idx = historyIndexRef.current;
      historyRef.current = historyRef.current.slice(0, idx + 1);
      historyRef.current.push(newSchema);
      if (historyRef.current.length > 50) {
        historyRef.current.shift();
      } else {
        historyIndexRef.current = idx + 1;
      }
      isUndoRedoRef.current = true;
      onChange(newSchema);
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
          setEditingField({ sectionIdx, fieldIdx: newIdx, kind: "field" });
        }
      }
    },
    [updateSchema, editingField, schema],
  );

  const handleSectionDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const activeKey = String(active.id).replace("section-", "");
      const overKey = String(over.id).replace("section-", "");

      updateSchema((prev) => {
        const oldIndex = prev.sections.findIndex((s) => s.key === activeKey);
        const newIndex = prev.sections.findIndex((s) => s.key === overKey);
        if (oldIndex === -1 || newIndex === -1) return prev;
        return {
          ...prev,
          sections: arrayMove(prev.sections, oldIndex, newIndex),
        };
      });

      // 更新 editingField 索引
      if (editingField && schema) {
        const oldIndex = schema.sections.findIndex((s) => s.key === activeKey);
        const newIndex = schema.sections.findIndex((s) => s.key === overKey);
        if (oldIndex !== -1 && newIndex !== -1) {
          if (editingField.sectionIdx === oldIndex) {
            setEditingField({ ...editingField, sectionIdx: newIndex });
          } else {
            const min = Math.min(oldIndex, newIndex);
            const max = Math.max(oldIndex, newIndex);
            if (editingField.sectionIdx >= min && editingField.sectionIdx <= max) {
              const shift = oldIndex < newIndex ? -1 : 1;
              setEditingField({
                ...editingField,
                sectionIdx: editingField.sectionIdx + shift,
              });
            }
          }
        }
      }
    },
    [updateSchema, editingField, schema],
  );

  const handleColumnDragEnd = useCallback(
    (sectionIdx: number, event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const activeKey = String(active.id).replace("col-", "");
      const overKey = String(over.id).replace("col-", "");

      updateSchema((prev) => ({
        ...prev,
        sections: prev.sections.map((s, i) => {
          if (i !== sectionIdx) return s;
          const cols = s.columns ?? [];
          const oldIndex = cols.findIndex((c) => c.key === activeKey);
          const newIndex = cols.findIndex((c) => c.key === overKey);
          if (oldIndex === -1 || newIndex === -1) return s;
          return { ...s, columns: arrayMove(cols, oldIndex, newIndex) };
        }),
      }));

      if (editingField?.sectionIdx === sectionIdx && editingField?.kind === "column") {
        const cols = schema?.sections[sectionIdx]?.columns ?? [];
        const newIdx = cols.findIndex((c) => c.key === overKey);
        if (newIdx !== -1) {
          setEditingField({ sectionIdx, fieldIdx: newIdx, kind: "column" });
        }
      }
    },
    [updateSchema, editingField, schema],
  );

  const handleExpandAll = useCallback(() => setCollapsedSections(new Set()), []);
  const handleCollapseAll = useCallback(() => {
    if (!schema) return;
    setCollapsedSections(new Set(schema.sections.map((_, i) => i)));
  }, [schema]);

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
        sections: prev.sections.map((s, i) => (i === idx ? { ...s, ...updates } : s)),
      }));
    },
    [updateSchema],
  );

  const handleDuplicateSection = useCallback(
    (idx: number) => {
      updateSchema((prev) => {
        const source = prev.sections[idx];
        if (!source) return prev;
        const copy: Section = {
          ...structuredClone(source),
          key: `${source.key}_copy`,
          title: `${source.title} (副本)`,
        };
        const newSections = [...prev.sections];
        newSections.splice(idx + 1, 0, copy);
        return { ...prev, sections: newSections };
      });
    },
    [updateSchema],
  );

  const handleAddField = useCallback(
    (sectionIdx: number, fieldType?: string) => {
      const type = fieldType ?? "string";
      const idx = (schema?.sections[sectionIdx]?.fields?.length ?? 0) + 1;
      const defaults: Record<string, FieldDef> = {
        string: { key: `text_${idx}`, type: "string", label: "单行文本" },
        textarea: { key: `memo_${idx}`, type: "textarea", label: "多行文本" },
        number: { key: `num_${idx}`, type: "number", label: "数字" },
        boolean: { key: `bool_${idx}`, type: "boolean", label: "开关" },
        date: { key: `date_${idx}`, type: "date", label: "日期" },
        datetime: { key: `dt_${idx}`, type: "datetime", label: "日期时间" },
        select: {
          key: `sel_${idx}`,
          type: "select",
          label: "下拉选择",
          options: [{ label: "选项1", value: "opt1" }],
        },
        radio: {
          key: `radio_${idx}`,
          type: "radio",
          label: "单选",
          options: [{ label: "选项1", value: "opt1" }],
        },
        checkbox: {
          key: `chk_${idx}`,
          type: "checkbox",
          label: "多选",
          options: [{ label: "选项1", value: "opt1" }],
        },
        file: { key: `file_${idx}`, type: "file", label: "文件上传" },
        divider: { key: `div_${idx}`, type: "divider", label: "" },
        description: {
          key: `desc_${idx}`,
          type: "description",
          label: "说明文本",
          description: "请在此填写说明",
        },
      };
      updateSchema((prev) => ({
        ...prev,
        sections: prev.sections.map((s, i) => {
          if (i !== sectionIdx) return s;
          return {
            ...s,
            fields: [
              ...(s.fields ?? []),
              defaults[type] ?? { key: `field_${idx}`, type, label: "新字段" },
            ],
          };
        }),
      }));
    },
    [updateSchema, schema],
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
            fields: (s.fields ?? []).map((f, fi) => (fi === fieldIdx ? { ...f, ...updates } : f)),
          };
        }),
      }));
    },
    [updateSchema],
  );

  const handleDuplicateField = useCallback(
    (sectionIdx: number, fieldIdx: number) => {
      updateSchema((prev) => ({
        ...prev,
        sections: prev.sections.map((s, i) => {
          if (i !== sectionIdx) return s;
          const fields = s.fields ?? [];
          const source = fields[fieldIdx];
          if (!source) return s;
          const copy: FieldDef = {
            ...structuredClone(source),
            key: `${source.key}_copy`,
            label: `${source.label ?? source.key} (副本)`,
          };
          const newFields = [...fields];
          newFields.splice(fieldIdx + 1, 0, copy);
          return { ...s, fields: newFields };
        }),
      }));
      setEditingField({ sectionIdx, fieldIdx: fieldIdx + 1, kind: "field" });
    },
    [updateSchema],
  );

  const handleAddColumn = useCallback(
    (sectionIdx: number) => {
      updateSchema((prev) => ({
        ...prev,
        sections: prev.sections.map((s, i) => {
          if (i !== sectionIdx) return s;
          return {
            ...s,
            columns: [
              ...(s.columns ?? []),
              {
                key: `col_${(s.columns?.length ?? 0) + 1}`,
                type: "string" as const,
                label: "新列",
              },
            ],
          };
        }),
      }));
    },
    [updateSchema],
  );

  const handleRemoveColumn = useCallback(
    (sectionIdx: number, colIdx: number) => {
      updateSchema((prev) => ({
        ...prev,
        sections: prev.sections.map((s, i) => {
          if (i !== sectionIdx) return s;
          return {
            ...s,
            columns: (s.columns ?? []).filter((_, ci) => ci !== colIdx),
          };
        }),
      }));
      setEditingField(null);
    },
    [updateSchema],
  );

  const handleUpdateColumn = useCallback(
    (sectionIdx: number, colIdx: number, updates: Partial<ColumnDef>) => {
      updateSchema((prev) => ({
        ...prev,
        sections: prev.sections.map((s, i) => {
          if (i !== sectionIdx) return s;
          return {
            ...s,
            columns: (s.columns ?? []).map((c, ci) => (ci === colIdx ? { ...c, ...updates } : c)),
          };
        }),
      }));
    },
    [updateSchema],
  );

  const handleUpdateRules = useCallback(
    (rules: RuleDef[]) => {
      updateSchema((prev) => ({ ...prev, rules }));
    },
    [updateSchema],
  );

  const handleUpdateCalculations = useCallback(
    (calculations: CalculationDef[]) => {
      updateSchema((prev) => ({ ...prev, calculations }));
    },
    [updateSchema],
  );

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo/Redo（全局生效，包括输入框内）
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
        return;
      }

      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "Escape") {
        setEditingField(null);
      }
      if ((e.key === "Delete" || e.key === "Backspace") && editingField) {
        e.preventDefault();
        if (editingField.kind === "column") {
          handleRemoveColumn(editingField.sectionIdx, editingField.fieldIdx);
        } else {
          handleRemoveField(editingField.sectionIdx, editingField.fieldIdx);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingField, handleRemoveField, handleRemoveColumn, undo, redo]);

  // 版本对比计算
  const _diffResult = useMemo(() => {
    if (!diffVersion || !schema) return null;
    const oldSchema = diffVersion.schema;
    const changes: { type: "add" | "remove" | "modify"; label: string }[] = [];

    const oldSections = new Map(oldSchema.sections.map((s) => [s.key, s]));
    const newSections = new Map(schema.sections.map((s) => [s.key, s]));

    // 新增/修改的分区
    for (const [key, sec] of newSections) {
      if (!oldSections.has(key)) {
        changes.push({ type: "add", label: `分区「${sec.title ?? key}」` });
      } else {
        const oldSec = oldSections.get(key);
        const oldFields = new Map((oldSec?.fields ?? []).map((f) => [f.key, f]));
        const newFields = new Map((sec.fields ?? []).map((f) => [f.key, f]));
        for (const [fk, nf] of newFields) {
          if (!oldFields.has(fk))
            changes.push({
              type: "add",
              label: `字段「${nf.label ?? fk}」（${sec.title ?? key}）`,
            });
        }
        for (const [fk, of] of oldFields) {
          if (!newFields.has(fk))
            changes.push({
              type: "remove",
              label: `字段「${of.label ?? fk}」（${sec.title ?? key}）`,
            });
        }
        const oldCols = new Map((oldSec?.columns ?? []).map((c) => [c.key, c]));
        const newCols = new Map((sec.columns ?? []).map((c) => [c.key, c]));
        for (const [ck, nc] of newCols) {
          if (!oldCols.has(ck))
            changes.push({
              type: "add",
              label: `列「${nc.label ?? ck}」（${sec.title ?? key}）`,
            });
        }
        for (const [ck, oc] of oldCols) {
          if (!newCols.has(ck))
            changes.push({
              type: "remove",
              label: `列「${oc.label ?? ck}」（${sec.title ?? key}）`,
            });
        }
      }
    }
    for (const [key, sec] of oldSections) {
      if (!newSections.has(key)) {
        changes.push({ type: "remove", label: `分区「${sec.title ?? key}」` });
      }
    }
    // docType/docTitle 变更
    if (oldSchema.docType !== schema.docType)
      changes.push({
        type: "modify",
        label: `docType: ${oldSchema.docType ?? "(空)"} → ${schema.docType ?? "(空)"}`,
      });
    if (oldSchema.docTitle !== schema.docTitle)
      changes.push({
        type: "modify",
        label: `docTitle: ${oldSchema.docTitle ?? "(空)"} → ${schema.docTitle ?? "(空)"}`,
      });

    return changes;
  }, [diffVersion, schema]);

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
        {/* 工具栏 */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            className="px-2 py-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed border rounded hover:bg-accent/50 transition-colors"
            title="撤销 (Ctrl+Z)"
          >
            撤销
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            className="px-2 py-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed border rounded hover:bg-accent/50 transition-colors"
            title="重做 (Ctrl+Shift+Z)"
          >
            重做
          </button>
          <button
            type="button"
            onClick={handleExpandAll}
            className="px-2 py-1 text-xs text-muted-foreground hover:text-foreground border rounded hover:bg-accent/50 transition-colors"
            title="展开全部分区"
          >
            展开
          </button>
          <button
            type="button"
            onClick={handleCollapseAll}
            className="px-2 py-1 text-xs text-muted-foreground hover:text-foreground border rounded hover:bg-accent/50 transition-colors"
            title="折叠全部分区"
          >
            折叠
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowVersionHistory(!showVersionHistory)}
              className="px-2 py-1 text-xs text-muted-foreground hover:text-foreground border rounded hover:bg-accent/50 transition-colors"
              title="版本历史"
            >
              历史 ({versions.length})
            </button>
            {showVersionHistory && versions.length > 0 && (
              <div className="absolute left-0 top-full mt-1 w-64 bg-card border rounded-lg shadow-lg z-50 max-h-80 overflow-y-auto">
                <div className="p-2">
                  <p className="text-xs font-medium text-muted-foreground mb-2 px-1">
                    版本历史（最近 {versions.length} 个）
                  </p>
                  {[...versions].reverse().map((version) => (
                    <button
                      key={version.timestamp}
                      type="button"
                      onClick={() => {
                        onChange(version.schema);
                        setShowVersionHistory(false);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-accent transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">{version.description}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(version.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索字段..."
            className="ml-auto w-32 text-xs bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
          />
          {validationErrors.length > 0 && (
            <span className="text-[11px] text-destructive">{validationErrors.length} 个问题</span>
          )}
        </div>

        {/* Schema 基本信息 */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <label htmlFor="ve-doctype" className="text-xs text-muted-foreground w-16">
              docType
            </label>
            <input
              id="ve-doctype"
              type="text"
              value={schema.docType ?? ""}
              onChange={(e) => updateSchema((prev) => ({ ...prev, docType: e.target.value }))}
              className="flex-1 text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="ve-doctitle" className="text-xs text-muted-foreground w-16">
              docTitle
            </label>
            <input
              id="ve-doctitle"
              type="text"
              value={schema.docTitle ?? ""}
              onChange={(e) => updateSchema((prev) => ({ ...prev, docTitle: e.target.value }))}
              className="flex-1 text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        {/* 验证错误摘要 */}
        {validationErrors.length > 0 && (
          <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-destructive">
              <span>{validationErrors.length} 个验证问题</span>
            </div>
            <ul className="space-y-0.5">
              {validationErrors.slice(0, 8).map((err) => (
                <li key={`${err.path}-${err.message}`} className="text-[11px] text-destructive/80">
                  <span className="font-mono text-destructive/60">{err.path}</span> {err.message}
                </li>
              ))}
              {validationErrors.length > 8 && (
                <li className="text-[11px] text-destructive/60">
                  ...还有 {validationErrors.length - 8} 个问题
                </li>
              )}
            </ul>
          </div>
        )}

        {/* Rules Editor */}
        <RulesEditor schema={schema} onUpdate={handleUpdateRules} />

        {/* Calculations Editor */}
        <CalculationsEditor schema={schema} onUpdate={handleUpdateCalculations} />

        {/* Sections */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleSectionDragEnd}
        >
          <SortableContext
            items={schema.sections.map((s) => `section-${s.key}`)}
            strategy={verticalListSortingStrategy}
          >
            {schema.sections.map((section, si) => {
              const isTable = section.type === "table";
              return (
                <SortableSection
                  key={`section-${section.key}`}
                  sectionKey={section.key}
                  isCollapsed={collapsedSections.has(si)}
                  onToggleCollapse={() => toggleSectionCollapse(si)}
                  headerContent={
                    <>
                      <input
                        type="text"
                        value={section.title ?? ""}
                        onChange={(e) => handleUpdateSection(si, { title: e.target.value })}
                        className="flex-1 text-sm font-medium bg-transparent outline-none"
                      />
                      {!isTable && (
                        <input
                          type="number"
                          value={section.layout ?? ""}
                          onChange={(e) =>
                            handleUpdateSection(si, {
                              layout: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                          placeholder="列"
                          className="w-12 text-[11px] text-center bg-background border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
                          min={1}
                          max={6}
                          title="栅格列数"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateSection(
                            si,
                            isTable
                              ? { type: undefined, columns: undefined }
                              : { type: "table", fields: undefined },
                          )
                        }
                        className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${
                          isTable
                            ? "bg-orange-100 text-orange-700"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                        title={isTable ? "切换为普通分区" : "切换为表格分区"}
                      >
                        {isTable ? "表格" : "普通"}
                      </button>
                      <span className="text-xs text-muted-foreground">{section.key}</span>
                      {sectionErrors.has(si) && (
                        <span
                          className="text-[10px] text-destructive"
                          title={sectionErrors.get(si)?.join("\n")}
                        >
                          ⚠ {sectionErrors.get(si)?.length}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDuplicateSection(si)}
                        className="text-xs text-muted-foreground hover:text-foreground px-1"
                        title="复制分区"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSection(si)}
                        className="text-xs text-destructive hover:text-destructive/80 px-1"
                      >
                        ×
                      </button>
                    </>
                  }
                >
                  {/* Table section: minRows / maxRows */}
                  {isTable && (
                    <div className="flex items-center gap-2 px-3 py-1.5 border-b text-xs">
                      <label htmlFor={`ve-minRows-${si}`} className="text-muted-foreground">
                        最少行
                      </label>
                      <input
                        id={`ve-minRows-${si}`}
                        type="number"
                        value={section.minRows ?? ""}
                        onChange={(e) =>
                          handleUpdateSection(si, {
                            minRows: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-14 text-xs bg-background border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
                        min={0}
                      />
                      <label htmlFor={`ve-maxRows-${si}`} className="text-muted-foreground">
                        最多行
                      </label>
                      <input
                        id={`ve-maxRows-${si}`}
                        type="number"
                        value={section.maxRows ?? ""}
                        onChange={(e) =>
                          handleUpdateSection(si, {
                            maxRows: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-14 text-xs bg-background border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
                        min={1}
                      />
                    </div>
                  )}

                  {isTable ? (
                    <>
                      {/* Column List */}
                      <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={(event) => handleColumnDragEnd(si, event)}
                      >
                        <SortableContext
                          items={(section.columns ?? []).map((c) => `col-${c.key}`)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="divide-y">
                            {(section.columns ?? []).map((col, ci) => (
                              <SortableColumnCard
                                key={col.key}
                                column={col}
                                isActive={
                                  editingField?.sectionIdx === si &&
                                  editingField?.fieldIdx === ci &&
                                  editingField?.kind === "column"
                                }
                                errors={columnErrors.get(`${si}-${col.key}`)}
                                onClick={() =>
                                  setEditingField(
                                    editingField?.sectionIdx === si &&
                                      editingField?.fieldIdx === ci &&
                                      editingField?.kind === "column"
                                      ? null
                                      : {
                                          sectionIdx: si,
                                          fieldIdx: ci,
                                          kind: "column",
                                        },
                                  )
                                }
                              />
                            ))}
                          </div>
                        </SortableContext>
                      </DndContext>
                      {/* Add Column */}
                      <button
                        type="button"
                        onClick={() => handleAddColumn(si)}
                        className="w-full px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors border-t"
                      >
                        + 添加列
                      </button>
                    </>
                  ) : (
                    <>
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
                              <div key={field.key} className={matchesField(field) ? "" : "hidden"}>
                                <SortableFieldCard
                                  field={field}
                                  isActive={
                                    editingField?.sectionIdx === si &&
                                    editingField?.fieldIdx === fi &&
                                    editingField?.kind === "field"
                                  }
                                  isHighlighted={highlightedFieldKey === field.key}
                                  onClick={() =>
                                    setEditingField(
                                      editingField?.sectionIdx === si &&
                                        editingField?.fieldIdx === fi &&
                                        editingField?.kind === "field"
                                        ? null
                                        : {
                                            sectionIdx: si,
                                            fieldIdx: fi,
                                            kind: "field",
                                          },
                                    )
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        </SortableContext>
                      </DndContext>

                      {/* Add Field */}
                      <div className="relative border-t">
                        <button
                          type="button"
                          onClick={() => setAddFieldSection(addFieldSection === si ? null : si)}
                          className="w-full px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
                        >
                          + 添加字段
                        </button>
                        {addFieldSection === si && (
                          <div className="absolute bottom-full left-0 mb-1 w-48 bg-card border rounded-lg shadow-lg z-50 p-1">
                            {FIELD_TYPES.filter((t) => t.value !== "object").map((t) => (
                              <button
                                key={t.value}
                                type="button"
                                onClick={() => {
                                  handleAddField(si, t.value);
                                  setAddFieldSection(null);
                                }}
                                className="w-full text-left px-2 py-1.5 text-xs rounded hover:bg-accent transition-colors flex items-center gap-2"
                              >
                                <span
                                  className={`text-[9px] px-1 py-0.5 rounded ${TYPE_BADGE_COLORS[t.value] ?? "bg-gray-100 text-gray-500"}`}
                                >
                                  {t.value}
                                </span>
                                <span>{t.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </SortableSection>
              );
            })}
          </SortableContext>
        </DndContext>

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
            <h3 className="text-sm font-semibold">
              {editingField.kind === "column" ? "列属性" : "字段属性"}
            </h3>
            <button
              type="button"
              onClick={() => setEditingField(null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              ×
            </button>
          </div>
          {editingField.kind === "column" ? (
            <ColumnPropertyPanel
              sectionIdx={editingField.sectionIdx}
              colIdx={editingField.fieldIdx}
              column={schema.sections[editingField.sectionIdx]?.columns?.[editingField.fieldIdx]}
              onUpdate={handleUpdateColumn}
              onRemove={handleRemoveColumn}
            />
          ) : (
            <FieldPropertyPanel
              sectionIdx={editingField.sectionIdx}
              fieldIdx={editingField.fieldIdx}
              field={schema.sections[editingField.sectionIdx]?.fields?.[editingField.fieldIdx]}
              onUpdate={handleUpdateField}
              onRemove={handleRemoveField}
              onDuplicate={handleDuplicateField}
            />
          )}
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
  onDuplicate,
}: {
  sectionIdx: number;
  fieldIdx: number;
  field: FieldDef | undefined;
  onUpdate: (si: number, fi: number, updates: Partial<FieldDef>) => void;
  onRemove: (si: number, fi: number) => void;
  onDuplicate: (si: number, fi: number) => void;
}) {
  if (!field) return null;

  const fid = `fp-${sectionIdx}-${fieldIdx}`;
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={`${fid}-key`} className="text-xs text-muted-foreground">
          key
        </label>
        <input
          id={`${fid}-key`}
          type="text"
          value={field.key}
          onChange={(e) => onUpdate(sectionIdx, fieldIdx, { key: e.target.value })}
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      <div>
        <label htmlFor={`${fid}-type`} className="text-xs text-muted-foreground">
          type
        </label>
        <select
          id={`${fid}-type`}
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
        <label htmlFor={`${fid}-label`} className="text-xs text-muted-foreground">
          label
        </label>
        <input
          id={`${fid}-label`}
          type="text"
          value={field.label ?? ""}
          onChange={(e) => onUpdate(sectionIdx, fieldIdx, { label: e.target.value })}
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      <div className="flex items-center gap-2">
        <input
          id={`${fid}-required`}
          type="checkbox"
          checked={field.required ?? false}
          onChange={(e) => onUpdate(sectionIdx, fieldIdx, { required: e.target.checked })}
          className="rounded"
        />
        <label htmlFor={`${fid}-required`} className="text-xs text-muted-foreground">
          必填
        </label>
      </div>
      <div>
        <label htmlFor={`${fid}-ph`} className="text-xs text-muted-foreground">
          placeholder
        </label>
        <input
          id={`${fid}-ph`}
          type="text"
          value={field.placeholder ?? ""}
          onChange={(e) => onUpdate(sectionIdx, fieldIdx, { placeholder: e.target.value })}
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      {/* 类型专属属性 */}
      {field.type === "number" && (
        <>
          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor={`${fid}-min`} className="text-xs text-muted-foreground">
                最小值
              </label>
              <input
                id={`${fid}-min`}
                type="number"
                value={field.min ?? ""}
                onChange={(e) =>
                  onUpdate(sectionIdx, fieldIdx, {
                    min: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="flex-1">
              <label htmlFor={`${fid}-max`} className="text-xs text-muted-foreground">
                最大值
              </label>
              <input
                id={`${fid}-max`}
                type="number"
                value={field.max ?? ""}
                onChange={(e) =>
                  onUpdate(sectionIdx, fieldIdx, {
                    max: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <label htmlFor={`${fid}-step`} className="text-xs text-muted-foreground">
                步长
              </label>
              <input
                id={`${fid}-step`}
                type="number"
                value={field.step ?? ""}
                onChange={(e) =>
                  onUpdate(sectionIdx, fieldIdx, {
                    step: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
            <div className="flex-1">
              <label htmlFor={`${fid}-prec`} className="text-xs text-muted-foreground">
                精度
              </label>
              <input
                id={`${fid}-prec`}
                type="number"
                value={field.precision ?? ""}
                onChange={(e) =>
                  onUpdate(sectionIdx, fieldIdx, {
                    precision: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>
        </>
      )}
      {["string", "textarea"].includes(field.type) && (
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor={`${fid}-minLen`} className="text-xs text-muted-foreground">
              最小长度
            </label>
            <input
              id={`${fid}-minLen`}
              type="number"
              value={field.minLength ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, fieldIdx, {
                  minLength: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              min={0}
            />
          </div>
          <div className="flex-1">
            <label htmlFor={`${fid}-maxLen`} className="text-xs text-muted-foreground">
              最大长度
            </label>
            <input
              id={`${fid}-maxLen`}
              type="number"
              value={field.maxLength ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, fieldIdx, {
                  maxLength: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              min={0}
            />
          </div>
        </div>
      )}
      {["date", "datetime"].includes(field.type) && (
        <>
          <div>
            <label htmlFor={`${fid}-va`} className="text-xs text-muted-foreground">
              不早于字段
            </label>
            <input
              id={`${fid}-va`}
              type="text"
              value={field.validAfter ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, fieldIdx, {
                  validAfter: e.target.value || undefined,
                })
              }
              placeholder="其他字段 key"
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor={`${fid}-vb`} className="text-xs text-muted-foreground">
              不晚于字段
            </label>
            <input
              id={`${fid}-vb`}
              type="text"
              value={field.validBefore ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, fieldIdx, {
                  validBefore: e.target.value || undefined,
                })
              }
              placeholder="其他字段 key"
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </>
      )}
      {field.type === "file" && (
        <>
          <div>
            <label htmlFor={`${fid}-accept`} className="text-xs text-muted-foreground">
              接受文件类型
            </label>
            <input
              id={`${fid}-accept`}
              type="text"
              value={field.accept ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, fieldIdx, {
                  accept: e.target.value || undefined,
                })
              }
              placeholder=".pdf,.docx,image/*"
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div>
            <label htmlFor={`${fid}-maxf`} className="text-xs text-muted-foreground">
              最大文件数
            </label>
            <input
              id={`${fid}-maxf`}
              type="number"
              value={field.maxFiles ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, fieldIdx, {
                  maxFiles: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              min={1}
            />
          </div>
        </>
      )}
      {field.type === "description" && (
        <div>
          <label htmlFor={`${fid}-desc`} className="text-xs text-muted-foreground">
            说明内容
          </label>
          <textarea
            id={`${fid}-desc`}
            value={field.description ?? ""}
            onChange={(e) => onUpdate(sectionIdx, fieldIdx, { description: e.target.value })}
            rows={3}
            className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring resize-none"
          />
        </div>
      )}
      {/* 通用高级属性 */}
      <div className="flex gap-2">
        <div className="flex-1">
          <label htmlFor={`${fid}-layout`} className="text-xs text-muted-foreground">
            跨列数
          </label>
          <input
            id={`${fid}-layout`}
            type="number"
            value={field.layout ?? ""}
            onChange={(e) =>
              onUpdate(sectionIdx, fieldIdx, {
                layout: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            min={1}
          />
        </div>
        {field.type === "object" && (
          <div className="flex-1">
            <label htmlFor={`${fid}-cols`} className="text-xs text-muted-foreground">
              子字段列数
            </label>
            <input
              id={`${fid}-cols`}
              type="number"
              value={field.columns ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, fieldIdx, {
                  columns: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
              min={1}
            />
          </div>
        )}
      </div>
      <div className="flex gap-4">
        <div className="flex items-center gap-2">
          <input
            id={`${fid}-ro`}
            type="checkbox"
            checked={field.readonly ?? false}
            onChange={(e) => onUpdate(sectionIdx, fieldIdx, { readonly: e.target.checked })}
            className="rounded"
          />
          <label htmlFor={`${fid}-ro`} className="text-xs text-muted-foreground">
            只读
          </label>
        </div>
        <div className="flex items-center gap-2">
          <input
            id={`${fid}-dis`}
            type="checkbox"
            checked={field.disabled ?? false}
            onChange={(e) => onUpdate(sectionIdx, fieldIdx, { disabled: e.target.checked })}
            className="rounded"
          />
          <label htmlFor={`${fid}-dis`} className="text-xs text-muted-foreground">
            禁用
          </label>
        </div>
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
        <OptionsEditor
          sectionIdx={sectionIdx}
          fieldIdx={fieldIdx}
          options={field.options ?? []}
          onUpdate={onUpdate}
        />
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onDuplicate(sectionIdx, fieldIdx)}
          className="flex-1 px-3 py-1.5 text-xs text-muted-foreground border rounded hover:bg-accent/50 transition-colors"
        >
          复制字段
        </button>
        <button
          type="button"
          onClick={() => onRemove(sectionIdx, fieldIdx)}
          className="flex-1 px-3 py-1.5 text-xs text-destructive border border-destructive rounded hover:bg-destructive/10 transition-colors"
        >
          删除字段
        </button>
      </div>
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
      children: childFields.map((c, i) => (i === childIdx ? { ...c, ...updates } : c)),
    });
  };

  return (
    <div className="space-y-2">
      <span className="text-xs text-muted-foreground">子字段</span>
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

function OptionsEditor({
  sectionIdx,
  fieldIdx,
  options,
  onUpdate,
}: {
  sectionIdx: number;
  fieldIdx: number;
  options: { label: string; value: string | number }[];
  onUpdate: (si: number, fi: number, updates: Partial<FieldDef>) => void;
}) {
  const handleAdd = () => {
    const newOpt = {
      label: `选项${options.length + 1}`,
      value: `opt${options.length + 1}`,
    };
    onUpdate(sectionIdx, fieldIdx, { options: [...options, newOpt] });
  };

  const handleRemove = (oi: number) => {
    onUpdate(sectionIdx, fieldIdx, {
      options: options.filter((_, i) => i !== oi),
    });
  };

  const handleUpdate = (
    oi: number,
    updates: Partial<{ label: string; value: string | number }>,
  ) => {
    onUpdate(sectionIdx, fieldIdx, {
      options: options.map((o, i) => (i === oi ? { ...o, ...updates } : o)),
    });
  };

  return (
    <div className="space-y-1.5">
      <span className="text-xs text-muted-foreground">选项</span>
      {options.map((opt, oi) => (
        <div key={String(opt.value)} className="flex items-center gap-1">
          <input
            type="text"
            value={opt.label}
            onChange={(e) => handleUpdate(oi, { label: e.target.value })}
            placeholder="label"
            className="flex-1 text-[11px] bg-background border rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-ring"
          />
          <input
            type="text"
            value={opt.value}
            onChange={(e) => handleUpdate(oi, { value: e.target.value })}
            placeholder="value"
            className="flex-1 text-[11px] bg-background border rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-ring"
          />
          <button
            type="button"
            onClick={() => handleRemove(oi)}
            className="text-[11px] text-destructive hover:text-destructive/80 px-0.5 shrink-0"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={handleAdd}
        className="w-full px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground border border-dashed rounded hover:bg-accent/50 transition-colors"
      >
        + 添加选项
      </button>
    </div>
  );
}

const RULE_OPS = [
  { value: "==", label: "等于" },
  { value: "!=", label: "不等于" },
  { value: ">", label: "大于" },
  { value: "<", label: "小于" },
  { value: ">=", label: "大于等于" },
  { value: "<=", label: "小于等于" },
  { value: "in", label: "包含在" },
];

function RulesEditor({
  schema,
  onUpdate,
}: {
  schema: Schema;
  onUpdate: (rules: RuleDef[]) => void;
}) {
  const rules = schema.rules ?? [];

  // 收集所有字段 key 供选择
  const allFieldKeys = useMemo(() => {
    const keys: string[] = [];
    for (const section of schema.sections) {
      if (section.fields) {
        for (const f of section.fields) {
          keys.push(f.key);
        }
      }
      if (section.columns) {
        for (const c of section.columns) {
          keys.push(c.key);
        }
      }
    }
    return keys;
  }, [schema]);

  const handleAddRule = () => {
    onUpdate([
      ...rules,
      {
        when: { field: allFieldKeys[0] ?? "", op: "==" as const, value: "" },
        show: [],
      },
    ]);
  };

  const handleRemoveRule = (idx: number) => {
    onUpdate(rules.filter((_, i) => i !== idx));
  };

  const handleUpdateWhen = (idx: number, updates: Partial<RuleDef["when"]>) => {
    onUpdate(rules.map((r, i) => (i === idx ? { ...r, when: { ...r.when, ...updates } } : r)));
  };

  const handleUpdateShow = (idx: number, show: string[]) => {
    onUpdate(rules.map((r, i) => (i === idx ? { ...r, show } : r)));
  };

  const handleUpdateHide = (idx: number, hide: string[]) => {
    onUpdate(rules.map((r, i) => (i === idx ? { ...r, hide } : r)));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">规则</span>
        <button
          type="button"
          onClick={handleAddRule}
          className="text-[11px] text-primary hover:text-primary/80"
        >
          + 添加规则
        </button>
      </div>
      {rules.length === 0 && <p className="text-[11px] text-muted-foreground/60">暂无规则</p>}
      {rules.map((rule, ri) => (
        <div
          key={`rule-${rule.when.field}-${rule.when.op}-${String(rule.when.value)}`}
          className="rounded border bg-background p-2 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground">规则 {ri + 1}</span>
            <button
              type="button"
              onClick={() => handleRemoveRule(ri)}
              className="text-[11px] text-destructive hover:text-destructive/80"
            >
              ×
            </button>
          </div>

          {/* When 条件 */}
          <div className="space-y-1">
            <span className="text-[10px] text-muted-foreground">当</span>
            <div className="flex gap-1">
              <select
                value={rule.when.field}
                onChange={(e) => handleUpdateWhen(ri, { field: e.target.value })}
                className="flex-1 text-[11px] bg-background border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="">选择字段</option>
                {allFieldKeys.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <select
                value={rule.when.op}
                onChange={(e) =>
                  handleUpdateWhen(ri, {
                    op: e.target.value as RuleDef["when"]["op"],
                  })
                }
                className="w-16 text-[11px] bg-background border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
              >
                {RULE_OPS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={
                  rule.when.value === null || rule.when.value === undefined
                    ? ""
                    : String(rule.when.value)
                }
                onChange={(e) => handleUpdateWhen(ri, { value: e.target.value })}
                placeholder="值"
                className="flex-1 text-[11px] bg-background border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          {/* Show 动作 */}
          <div className="space-y-1">
            <span className="text-[10px] text-muted-foreground">显示</span>
            <div className="flex flex-wrap gap-1">
              {allFieldKeys.map((k) => (
                <label
                  key={k}
                  className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                    rule.show?.includes(k)
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={rule.show?.includes(k) ?? false}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...(rule.show ?? []), k]
                        : (rule.show ?? []).filter((s) => s !== k);
                      handleUpdateShow(ri, next);
                    }}
                    className="sr-only"
                  />
                  {k}
                </label>
              ))}
            </div>
          </div>

          {/* Hide 动作 */}
          <div className="space-y-1">
            <span className="text-[10px] text-muted-foreground">隐藏</span>
            <div className="flex flex-wrap gap-1">
              {allFieldKeys.map((k) => (
                <label
                  key={k}
                  className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition-colors ${
                    rule.hide?.includes(k)
                      ? "bg-destructive/10 text-destructive"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={rule.hide?.includes(k) ?? false}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...(rule.hide ?? []), k]
                        : (rule.hide ?? []).filter((s) => s !== k);
                      handleUpdateHide(ri, next);
                    }}
                    className="sr-only"
                  />
                  {k}
                </label>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CalculationsEditor({
  schema,
  onUpdate,
}: {
  schema: Schema;
  onUpdate: (calculations: CalculationDef[]) => void;
}) {
  const calculations = schema.calculations ?? [];

  const handleAdd = () => {
    onUpdate([
      ...calculations,
      {
        key: `calc_${calculations.length + 1}`,
        label: "计算字段",
        type: "number" as const,
        compute: "",
      },
    ]);
  };

  const handleRemove = (idx: number) => {
    onUpdate(calculations.filter((_, i) => i !== idx));
  };

  const handleUpdate = (idx: number, updates: Partial<CalculationDef>) => {
    onUpdate(calculations.map((c, i) => (i === idx ? { ...c, ...updates } : c)));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">计算字段</span>
        <button
          type="button"
          onClick={handleAdd}
          className="text-[11px] text-primary hover:text-primary/80"
        >
          + 添加计算字段
        </button>
      </div>
      {calculations.length === 0 && (
        <p className="text-[11px] text-muted-foreground/60">暂无计算字段</p>
      )}
      {calculations.map((calc, ci) => (
        <div key={calc.key} className="rounded border bg-background p-2 space-y-2">
          <div className="flex items-center justify-between">
            <input
              type="text"
              value={calc.key}
              onChange={(e) => handleUpdate(ci, { key: e.target.value })}
              placeholder="key"
              className="flex-1 text-[11px] bg-background border rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-ring"
            />
            <button
              type="button"
              onClick={() => handleRemove(ci)}
              className="text-[11px] text-destructive hover:text-destructive/80 px-1 shrink-0"
            >
              ×
            </button>
          </div>
          <div className="flex gap-1">
            <input
              type="text"
              value={calc.label}
              onChange={(e) => handleUpdate(ci, { label: e.target.value })}
              placeholder="label"
              className="flex-1 text-[11px] bg-background border rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-ring"
            />
            <select
              value={calc.type}
              onChange={(e) =>
                handleUpdate(ci, {
                  type: e.target.value as CalculationDef["type"],
                })
              }
              className="w-16 text-[11px] bg-background border rounded px-1 py-0.5 outline-none focus:ring-1 focus:ring-ring"
            >
              <option value="number">数字</option>
              <option value="string">文本</option>
            </select>
          </div>
          <div>
            <label htmlFor={`calc-compute-${ci}`} className="text-[10px] text-muted-foreground">
              计算表达式
            </label>
            <input
              id={`calc-compute-${ci}`}
              type="text"
              value={calc.compute}
              onChange={(e) => handleUpdate(ci, { compute: e.target.value })}
              placeholder="例：SUM(details.amount) 或 field1 + field2"
              className="w-full text-[11px] bg-background border rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          {calc.type === "number" && (
            <div>
              <label htmlFor={`calc-precision-${ci}`} className="text-[10px] text-muted-foreground">
                精度（小数位数）
              </label>
              <input
                id={`calc-precision-${ci}`}
                type="number"
                value={calc.precision ?? ""}
                onChange={(e) =>
                  handleUpdate(ci, {
                    precision: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                min={0}
                max={10}
                className="w-20 text-[11px] bg-background border rounded px-1.5 py-0.5 outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const TABLE_COLUMN_TYPES = [
  { value: "string", label: "单行文本" },
  { value: "textarea", label: "多行文本" },
  { value: "number", label: "数字" },
  { value: "boolean", label: "开关" },
  { value: "date", label: "日期" },
  { value: "datetime", label: "日期时间" },
  { value: "select", label: "下拉选择" },
  { value: "radio", label: "单选" },
];

function ColumnPropertyPanel({
  sectionIdx,
  colIdx,
  column,
  onUpdate,
  onRemove,
}: {
  sectionIdx: number;
  colIdx: number;
  column: ColumnDef | undefined;
  onUpdate: (si: number, ci: number, updates: Partial<ColumnDef>) => void;
  onRemove: (si: number, ci: number) => void;
}) {
  if (!column) return null;

  const cid = `cp-${sectionIdx}-${colIdx}`;
  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={`${cid}-key`} className="text-xs text-muted-foreground">
          key
        </label>
        <input
          id={`${cid}-key`}
          type="text"
          value={column.key}
          onChange={(e) => onUpdate(sectionIdx, colIdx, { key: e.target.value })}
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      <div>
        <label htmlFor={`${cid}-type`} className="text-xs text-muted-foreground">
          type
        </label>
        <select
          id={`${cid}-type`}
          value={column.type}
          onChange={(e) =>
            onUpdate(sectionIdx, colIdx, {
              type: e.target.value as ColumnDef["type"],
            })
          }
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        >
          {TABLE_COLUMN_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${cid}-label`} className="text-xs text-muted-foreground">
          label
        </label>
        <input
          id={`${cid}-label`}
          type="text"
          value={column.label ?? ""}
          onChange={(e) => onUpdate(sectionIdx, colIdx, { label: e.target.value })}
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      <div className="flex items-center gap-2">
        <input
          id={`${cid}-required`}
          type="checkbox"
          checked={column.required ?? false}
          onChange={(e) => onUpdate(sectionIdx, colIdx, { required: e.target.checked })}
          className="rounded"
        />
        <label htmlFor={`${cid}-required`} className="text-xs text-muted-foreground">
          必填
        </label>
      </div>
      <div>
        <label htmlFor={`${cid}-ph`} className="text-xs text-muted-foreground">
          placeholder
        </label>
        <input
          id={`${cid}-ph`}
          type="text"
          value={column.placeholder ?? ""}
          onChange={(e) => onUpdate(sectionIdx, colIdx, { placeholder: e.target.value })}
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      <div>
        <label htmlFor={`${cid}-width`} className="text-xs text-muted-foreground">
          width
        </label>
        <input
          id={`${cid}-width`}
          type="text"
          value={column.width ?? ""}
          onChange={(e) => onUpdate(sectionIdx, colIdx, { width: e.target.value })}
          placeholder="例：120px 或 20%"
          className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
        />
      </div>
      {column.type === "number" && (
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor={`${cid}-min`} className="text-xs text-muted-foreground">
              min
            </label>
            <input
              id={`${cid}-min`}
              type="number"
              value={column.min ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, colIdx, {
                  min: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex-1">
            <label htmlFor={`${cid}-max`} className="text-xs text-muted-foreground">
              max
            </label>
            <input
              id={`${cid}-max`}
              type="number"
              value={column.max ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, colIdx, {
                  max: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>
      )}
      {["string", "textarea"].includes(column.type) && (
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor={`${cid}-minLen`} className="text-xs text-muted-foreground">
              minLength
            </label>
            <input
              id={`${cid}-minLen`}
              type="number"
              value={column.minLength ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, colIdx, {
                  minLength: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex-1">
            <label htmlFor={`${cid}-maxLen`} className="text-xs text-muted-foreground">
              maxLength
            </label>
            <input
              id={`${cid}-maxLen`}
              type="number"
              value={column.maxLength ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, colIdx, {
                  maxLength: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>
      )}
      {column.type === "number" && (
        <div className="flex gap-2">
          <div className="flex-1">
            <label htmlFor={`${cid}-step`} className="text-xs text-muted-foreground">
              step
            </label>
            <input
              id={`${cid}-step`}
              type="number"
              value={column.step ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, colIdx, {
                  step: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex-1">
            <label htmlFor={`${cid}-prec`} className="text-xs text-muted-foreground">
              precision
            </label>
            <input
              id={`${cid}-prec`}
              type="number"
              value={column.precision ?? ""}
              onChange={(e) =>
                onUpdate(sectionIdx, colIdx, {
                  precision: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              className="w-full text-sm bg-background border rounded px-2 py-1 outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>
      )}
      {["select", "radio", "checkbox"].includes(column.type) && (
        <OptionsEditor
          sectionIdx={sectionIdx}
          fieldIdx={colIdx}
          options={column.options ?? []}
          onUpdate={(si, ci, updates) => onUpdate(si, ci, updates as Partial<ColumnDef>)}
        />
      )}
      <button
        type="button"
        onClick={() => onRemove(sectionIdx, colIdx)}
        className="w-full px-3 py-1.5 text-xs text-destructive border border-destructive rounded hover:bg-destructive/10 transition-colors"
      >
        删除列
      </button>
    </div>
  );
}
