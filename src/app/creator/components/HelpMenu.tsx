"use client";

import { useState } from "react";

const FIELD_TYPES = [
  { type: "string", label: "单行文本", desc: "短文本输入" },
  { type: "textarea", label: "多行文本", desc: "长文本输入" },
  { type: "number", label: "数字", desc: "数值输入，支持 min/max/step/precision" },
  { type: "boolean", label: "开关", desc: "是/否切换" },
  { type: "date", label: "日期", desc: "日期选择，支持 validAfter/validBefore" },
  { type: "datetime", label: "日期时间", desc: "日期+时间选择" },
  { type: "select", label: "下拉选择", desc: "单选下拉，需要 options" },
  { type: "radio", label: "单选", desc: "单选按钮组，需要 options" },
  { type: "checkbox", label: "多选", desc: "多选框组，需要 options" },
  { type: "file", label: "文件上传", desc: "文件上传，支持 accept/maxFiles" },
  { type: "object", label: "嵌套对象", desc: "包含子字段，需要 children" },
  { type: "divider", label: "分隔线", desc: "视觉分隔，无数据" },
  { type: "description", label: "说明文本", desc: "静态文本说明" },
];

const SECTIONS = [
  {
    title: "Schema 根属性",
    fields: [
      { key: "docType", type: "string", desc: "文档类型标识（英文 snake_case）" },
      { key: "docTitle", type: "string", desc: "文档标题（中文）" },
      { key: "readonly", type: "boolean", desc: "全局只读模式" },
      { key: "sections", type: "Section[]", desc: "分区数组（必填）" },
      { key: "rules", type: "RuleDef[]", desc: "条件规则（显示/隐藏字段）" },
      { key: "calculations", type: "CalculationDef[]", desc: "计算字段" },
    ],
  },
  {
    title: "Section（分区）",
    fields: [
      { key: "key", type: "string", desc: "唯一标识（必填）" },
      { key: "title", type: "string", desc: "分区标题（必填）" },
      { key: "layout", type: "number", desc: "栅格列数，默认 1，最大 6" },
      { key: "fields", type: "FieldDef[]", desc: "普通分区的字段数组" },
      { key: "type", type: '"table"', desc: '设为 "table" 时为明细表格分区' },
      { key: "columns", type: "ColumnDef[]", desc: "表格分区的列定义" },
      { key: "minRows", type: "number", desc: "表格最少行数" },
      { key: "maxRows", type: "number", desc: "表格最多行数" },
    ],
  },
  {
    title: "FieldDef（字段）",
    fields: [
      { key: "key", type: "string", desc: "唯一标识（必填）" },
      { key: "type", type: "FieldType", desc: "字段类型（必填）" },
      { key: "label", type: "string", desc: "显示标签" },
      { key: "required", type: "boolean", desc: "是否必填" },
      { key: "placeholder", type: "string", desc: "占位提示" },
      { key: "readonly", type: "boolean", desc: "只读" },
      { key: "disabled", type: "boolean", desc: "禁用" },
      { key: "layout", type: "number", desc: "跨列数（覆盖 section layout）" },
      { key: "options", type: "OptionDef[]", desc: "选项列表（select/radio/checkbox）" },
      { key: "defaultValue", type: "FieldValue", desc: "默认值" },
    ],
  },
  {
    title: "ColumnDef（表格列）",
    fields: [
      { key: "key", type: "string", desc: "唯一标识（必填）" },
      { key: "type", type: "FieldType", desc: "列类型（必填）" },
      { key: "label", type: "string", desc: "列标题（必填）" },
      { key: "required", type: "boolean", desc: "是否必填" },
      { key: "width", type: "string", desc: "列宽（如 '120px'、'20%'）" },
      { key: "options", type: "OptionDef[]", desc: "选项列表" },
    ],
  },
  {
    title: "RuleDef（条件规则）",
    fields: [
      { key: "when.field", type: "string", desc: "触发条件的字段 key" },
      { key: "when.op", type: "string", desc: "运算符：==、!=、>、<、>=、<=、in" },
      { key: "when.value", type: "FieldValue", desc: "比较值" },
      { key: "show", type: "string[]", desc: "条件满足时显示的字段/分区 key" },
      { key: "hide", type: "string[]", desc: "条件满足时隐藏的字段/分区 key" },
    ],
  },
  {
    title: "CalculationDef（计算字段）",
    fields: [
      { key: "key", type: "string", desc: "计算结果字段 key" },
      { key: "label", type: "string", desc: "显示标签" },
      { key: "type", type: '"number" | "string"', desc: "结果类型" },
      { key: "compute", type: "string", desc: '计算表达式，如 "SUM(details.amount)"' },
      { key: "precision", type: "number", desc: "小数精度" },
    ],
  },
];

export function HelpMenu() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"types" | "structure">("types");

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground border rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        帮助
      </button>

      {open && (
        <>
          {/* 背景遮罩 */}
          <button type="button" className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          {/* 弹出面板 */}
          <div className="absolute right-0 top-full mt-1 w-[520px] max-h-[70vh] bg-card border rounded-lg shadow-lg z-50 flex flex-col">
            {/* 标签页切换 */}
            <div className="flex items-center border-b px-3 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("types")}
                className={`px-3 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === "types"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                字段类型
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("structure")}
                className={`px-3 py-2.5 text-sm font-medium transition-colors ${
                  activeTab === "structure"
                    ? "border-b-2 border-primary text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Schema 结构
              </button>
            </div>

            {/* 内容 */}
            <div className="flex-1 overflow-y-auto p-4 text-sm">
              {activeTab === "types" ? (
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground mb-3">
                    FormEngine 支持的 13 种字段类型
                  </p>
                  {FIELD_TYPES.map((ft) => (
                    <div
                      key={ft.type}
                      className="flex items-start gap-3 px-2 py-1.5 rounded hover:bg-accent/50"
                    >
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded shrink-0 font-mono">
                        {ft.type}
                      </code>
                      <div className="min-w-0">
                        <span className="font-medium">{ft.label}</span>
                        <span className="text-muted-foreground ml-2 text-xs">{ft.desc}</span>
                      </div>
                    </div>
                  ))}

                  <div className="mt-4 pt-3 border-t">
                    <p className="text-xs text-muted-foreground mb-2">OptionDef 选项格式</p>
                    <pre className="text-xs bg-muted rounded p-2 overflow-x-auto">{`{ label: "显示文本", value: "选项值" }`}</pre>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {SECTIONS.map((section) => (
                    <div key={section.title}>
                      <h3 className="text-sm font-semibold mb-2">{section.title}</h3>
                      <div className="border rounded overflow-hidden">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-muted/50">
                              <th className="text-left px-2 py-1.5 font-medium">属性</th>
                              <th className="text-left px-2 py-1.5 font-medium">类型</th>
                              <th className="text-left px-2 py-1.5 font-medium">说明</th>
                            </tr>
                          </thead>
                          <tbody>
                            {section.fields.map((f) => (
                              <tr key={f.key} className="border-t">
                                <td className="px-2 py-1.5">
                                  <code className="font-mono">{f.key}</code>
                                </td>
                                <td className="px-2 py-1.5">
                                  <code className="text-muted-foreground font-mono">{f.type}</code>
                                </td>
                                <td className="px-2 py-1.5 text-muted-foreground">{f.desc}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
