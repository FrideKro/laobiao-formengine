/**
 * FormEngine - JSON Schema 驱动的动态表单引擎
 * 纯 JavaScript 实现，无 React 依赖
 */

// ============================================================
// Types
// ============================================================

/** 表格行数据类型 */
export type TableRow = Record<string, FieldValue>;

/** 表单数据对象 - 使用接口避免循环引用 */
export interface FormData {
  [key: string]: FieldValue;
}

/** 表单字段值的联合类型 */
export type FieldValue =
  | string
  | number
  | boolean
  | string[]
  | number[]
  | TableRow[]
  | FormData
  | null
  | undefined;

export interface Schema {
  docType?: string;
  docTitle?: string;
  readonly?: boolean;
  sections: Section[];
  calculations?: CalculationDef[];
  rules?: RuleDef[];
}

export interface Section {
  key: string;
  title: string;
  layout?: number; // 总栅格列数，默认 1
  type?: "table"; // 如果存在，则为明细表 section
  fields?: FieldDef[];
  columns?: ColumnDef[];
  maxRows?: number;
  minRows?: number;
  summary?: Record<string, SummaryConfig>;
}

export interface FieldDef {
  key: string;
  type: FieldType;
  label?: string;
  placeholder?: string;
  required?: boolean;
  layout?: number; // 跨几列（覆盖 section layout）
  columns?: number; // type='object' 时子字段的 grid 列数，默认 2
  defaultValue?: FieldValue;
  readonly?: boolean;
  disabled?: boolean;
  options?: OptionDef[];
  min?: number;
  max?: number;
  precision?: number;
  step?: number;
  minLength?: number;
  maxLength?: number;
  accept?: string;
  maxFiles?: number;
  description?: string; // type='description' 时的文本内容
  children?: FieldDef[]; // type='object' 时的子字段
  // ── 字段间关联 ──
  computedFrom?: string; // 算术表达式，由其他字段自动计算，如 "totalAmountWithTax / (1 + partyATaxRate / 100)"
  validAfter?: string; // date 类型：值必须晚于此字段 key 的值
  validBefore?: string; // date 类型：值必须早于此字段 key 的值
}

export interface ColumnDef {
  key: string;
  type: FieldType;
  label: string;
  required?: boolean;
  width?: string;
  options?: OptionDef[];
  min?: number;
  max?: number;
  precision?: number;
  step?: number;
  minLength?: number;
  maxLength?: number;
  placeholder?: string;
  defaultValue?: FieldValue;
}

export interface OptionDef {
  label: string;
  value: string | number;
}

export interface CalculationDef {
  key: string;
  label: string;
  type: "string" | "number";
  compute: string; // e.g. "SUM(details.amount)", "UPPER_YUAN(totalAmount)"
  precision?: number;
}

export interface RuleDef {
  when: {
    field: string;
    op: "==" | "!=" | ">" | "<" | ">=" | "<=" | "in";
    value: FieldValue;
  };
  show?: string[]; // 显示的字段/section key
  hide?: string[];
}

export interface SummaryConfig {
  label: string;
  sum: string; // 要累加的 column key
  precision?: number;
}

export type FieldType =
  | "string"
  | "number"
  | "boolean"
  | "date"
  | "datetime"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "file"
  | "object"
  | "divider"
  | "description";

export interface FieldError {
  field: string;
  label: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: FieldError[];
}

// ============================================================
// Hooks Types - 插件扩展系统
// ============================================================

/** hooks.onChange 回调上下文，提供操作表单的能力 */
export interface HookContext {
  /** 当前变更的字段 key */
  fieldKey: string;
  /** 当前变更的字段值 */
  value: FieldValue;
  /** 全量表单数据快照（只读） */
  formData: FormData;
  /** 设置指定字段的值（触发重算和输出） */
  setFieldValue(key: string, value: FieldValue): void;
  /** 获取指定字段的当前值 */
  getFieldValue(key: string): FieldValue;
  /** 设置字段禁用状态 */
  setFieldDisabled(key: string, disabled: boolean): void;
  /** 设置字段可见性 */
  setFieldVisible(key: string, visible: boolean): void;
  /** 设置字段必填状态 */
  setFieldRequired(key: string, required: boolean): void;
  /** 动态更新 select/radio/checkbox 的选项列表 */
  setFieldOptions(key: string, options: OptionDef[]): void;
}

/** FormEngine 构造参数中的 hooks 配置 */
export interface FormEngineHooks {
  /**
   * 字段变更钩子
   * key = 字段 key，或 '*' 通配符（所有字段变更都触发）
   * 返回值会被忽略，通过 ctx.setFieldValue 等方法操作表单
   */
  onChange?: Record<
    string,
    (value: FieldValue, formData: FormData, ctx: HookContext) => void | Promise<void>
  >;

  /**
   * 动态选项加载（select / radio / checkbox）
   * key = 字段 key
   * 返回 OptionDef[] 作为新选项
   */
  loadOptions?: Record<string, (formData: FormData) => Promise<OptionDef[]> | OptionDef[]>;

  /**
   * 自定义校验函数
   * key = 字段 key，或 '*' 通配符
   * 返回错误消息字符串（非空则视为校验失败），null/undefined 表示通过
   */
  validate?: Record<
    string,
    (value: FieldValue, formData: FormData) => string | null | Promise<string | null>
  >;

  /**
   * 提交前钩子
   * 返回错误消息字符串可阻止提交，返回 null/undefined 允许提交
   */
  beforeSubmit?: (formData: FormData) => string | null | Promise<string | null>;
}

/** FormEngine 构造参数 */
export interface FormEngineOptions {
  schemaEl: HTMLTextAreaElement;
  formEl: HTMLElement;
  outputEl: HTMLTextAreaElement;
  /** 插件钩子（可选） */
  hooks?: FormEngineHooks;
}

// ============================================================
// Utility Functions
// ============================================================

/** 数字转中文大写金额 */
export function numberToChineseYuan(num: number): string {
  if (num === 0) return "零元整";
  if (Number.isNaN(num)) return "";

  const isNegative = num < 0;
  const absNum = Math.abs(num);

  const digits = ["零", "壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌", "玖"];
  const units = ["", "拾", "佰", "仟"];
  const bigUnits = ["", "万", "亿"];

  const [intStr, decStr] = absNum.toFixed(2).split(".");
  const intPart = parseInt(intStr, 10);
  const decPart = decStr || "00";
  const jiao = parseInt(decPart[0], 10);
  const fen = parseInt(decPart[1], 10);

  let result = "";

  // 整数部分
  if (intPart > 0) {
    const intDigits = intStr.split("").map(Number);
    const len = intDigits.length;
    let zeroFlag = false;

    for (let i = 0; i < len; i++) {
      const d = intDigits[i];
      const pos = len - 1 - i;
      const bigUnitIdx = Math.floor(pos / 4);
      const unitIdx = pos % 4;

      if (d === 0) {
        zeroFlag = true;
        if (unitIdx === 0 && bigUnitIdx > 0) {
          result += bigUnits[bigUnitIdx];
          zeroFlag = false;
        }
      } else {
        if (zeroFlag) {
          result += "零";
          zeroFlag = false;
        }
        result += digits[d] + units[unitIdx];
        if (unitIdx === 0 && bigUnitIdx > 0) {
          result += bigUnits[bigUnitIdx];
        }
      }
    }
    result += "元";
  }

  // 小数部分
  if (jiao === 0 && fen === 0) {
    result += "整";
  } else {
    if (jiao === 0 && intPart > 0) {
      result += "零";
    }
    if (jiao > 0) {
      result += `${digits[jiao]}角`;
    }
    if (fen > 0) {
      result += `${digits[fen]}分`;
    }
  }

  // 负数添加"负"前缀
  if (isNegative) {
    result = `负${result}`;
  }

  return result;
}

/** 安全获取嵌套属性 */
function getNestedValue(obj: FormData, path: string): FieldValue {
  return path.split(".").reduce((acc: FieldValue, key) => {
    if (acc === null || acc === undefined) return undefined;
    if (typeof acc === "object" && !Array.isArray(acc)) {
      return (acc as Record<string, FieldValue>)[key];
    }
    return undefined;
  }, obj as FieldValue);
}

// ============================================================
// Arithmetic Expression Evaluator
// ============================================================

/**
 * 安全的算术表达式求值器
 * 支持: 数字字面量、字段引用(变量名)、四则运算 + - * /、括号
 * 示例: "totalAmountWithTax / (1 + partyATaxRate / 100)"
 */
function evaluateExpression(expr: string, data: FormData): number {
  const tokens = tokenize(expr);
  let pos = 0;

  function tokenize(input: string): Array<{ type: "num" | "id" | "op" | "paren"; value: string }> {
    const result: Array<{
      type: "num" | "id" | "op" | "paren";
      value: string;
    }> = [];
    let i = 0;
    while (i < input.length) {
      const ch = input[i];
      if (ch === " " || ch === "\t" || ch === "\n") {
        i++;
        continue;
      }
      if ("+-*/".includes(ch)) {
        result.push({ type: "op", value: ch });
        i++;
        continue;
      }
      if (ch === "(" || ch === ")") {
        result.push({ type: "paren", value: ch });
        i++;
        continue;
      }
      // 数字（含小数）
      if (/[0-9.]/.test(ch)) {
        let num = "";
        while (i < input.length && /[0-9.]/.test(input[i])) {
          num += input[i++];
        }
        result.push({ type: "num", value: num });
        continue;
      }
      // 标识符（字段名）
      if (/[a-zA-Z_\u4e00-\u9fff]/.test(ch)) {
        let id = "";
        while (i < input.length && /[a-zA-Z0-9_.\u4e00-\u9fff]/.test(input[i])) {
          id += input[i++];
        }
        result.push({ type: "id", value: id });
        continue;
      }
      i++; // 跳过未知字符
    }
    return result;
  }

  function peek() {
    return pos < tokens.length ? tokens[pos] : null;
  }
  function consume() {
    return tokens[pos++];
  }

  // expr → term (('+' | '-') term)*
  function parseExpr(): number {
    let left = parseTerm();
    while (peek()?.type === "op" && (peek()?.value === "+" || peek()?.value === "-")) {
      const op = consume().value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  // term → factor (('*' | '/') factor)*
  function parseTerm(): number {
    let left = parseFactor();
    while (peek()?.type === "op" && (peek()?.value === "*" || peek()?.value === "/")) {
      const op = consume().value;
      const right = parseFactor();
      left = op === "*" ? left * right : right !== 0 ? left / right : 0;
    }
    return left;
  }

  // factor → NUMBER | IDENTIFIER | '(' expr ')' | '-' factor
  function parseFactor(): number {
    const token = peek();
    if (!token) return 0;

    // 支持一元负号
    if (token.type === "op" && token.value === "-") {
      consume(); // eat '-'
      return -parseFactor();
    }

    if (token.type === "num") {
      consume();
      return parseFloat(token.value) || 0;
    }

    if (token.type === "id") {
      consume();
      // 嵌套路径支持：a.b.c
      const value = getNestedValue(data, token.value);
      return value !== undefined && value !== null && value !== "" ? Number(value) : 0;
    }

    if (token.type === "paren" && token.value === "(") {
      consume(); // eat '('
      const result = parseExpr();
      if (peek()?.type === "paren" && peek()?.value === ")") consume(); // eat ')'
      return result;
    }

    consume();
    return 0;
  }

  return parseExpr();
}

/** 转义 HTML */
function escapeHtml(str: string): string {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ============================================================
// Renderer - DOM 生成
// ============================================================

/** 创建带 class 的元素 */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  attrs?: Record<string, string>,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (attrs) {
    Object.entries(attrs).forEach(([k, v]) => {
      element.setAttribute(k, v);
    });
  }
  return element;
}

/** 创建输入控件通用包装 */
function createFieldWrapper(
  field: FieldDef | ColumnDef,
  span: number,
  _isTable?: boolean,
): { wrapper: HTMLElement; labelEl: HTMLElement; inputContainer: HTMLElement } {
  const wrapper = el("div", "fe-field");
  wrapper.setAttribute("data-field-key", field.key);
  wrapper.setAttribute("data-field-type", field.type);
  if (span > 0) wrapper.style.gridColumn = `span ${span}`;

  const labelEl = el("label", "fe-field-label");
  if (field.label) {
    const labelText = el("span");
    labelText.textContent = field.label;
    labelEl.appendChild(labelText);
    if (field.required) {
      const req = el("span", "fe-required");
      req.textContent = "*";
      labelEl.appendChild(req);
    }
  }
  wrapper.appendChild(labelEl);

  const inputContainer = el("div", "fe-field-input");
  wrapper.appendChild(inputContainer);

  return { wrapper, labelEl, inputContainer };
}

/** 渲染文本输入 */
function renderStringInput(field: FieldDef | ColumnDef, _isTable?: boolean): HTMLInputElement {
  const input = el("input", "fe-input") as HTMLInputElement;
  input.type = "text";
  input.name = field.key;
  if (field.placeholder) input.placeholder = field.placeholder;
  if (field.maxLength) input.maxLength = field.maxLength;
  if (field.minLength) input.setAttribute("minlength", String(field.minLength));
  if (field.defaultValue !== undefined) input.value = String(field.defaultValue ?? "");
  if ("readonly" in field && field.readonly) input.readOnly = true;
  if ("disabled" in field && field.disabled) input.disabled = true;
  return input;
}

/** 渲染数字输入 */
function renderNumberInput(field: FieldDef | ColumnDef, _isTable?: boolean): HTMLInputElement {
  const input = el("input", "fe-input") as HTMLInputElement;
  input.type = "number";
  input.name = field.key;
  if (field.placeholder) input.placeholder = field.placeholder;
  if (field.min !== undefined) input.min = String(field.min);
  if (field.max !== undefined) input.max = String(field.max);
  if (field.precision !== undefined) input.step = String(10 ** -field.precision);
  else if (field.step !== undefined) input.step = String(field.step);
  else input.step = "any";
  if (field.defaultValue !== undefined) input.value = String(field.defaultValue);
  if ("readonly" in field && field.readonly) input.readOnly = true;
  return input;
}

/** 渲染日期输入 */
function renderDateInput(field: FieldDef): HTMLInputElement {
  const input = el("input", "fe-input fe-date-input") as HTMLInputElement;
  input.type = field.type === "datetime" ? "datetime-local" : "date";
  input.name = field.key;
  if (field.defaultValue) input.value = String(field.defaultValue);
  if ("readonly" in field && field.readonly) input.readOnly = true;
  return input;
}

/** 渲染文本域 */
function renderTextarea(field: FieldDef): HTMLTextAreaElement {
  const textarea = el("textarea", "fe-textarea") as HTMLTextAreaElement;
  textarea.name = field.key;
  textarea.rows = 4;
  if (field.placeholder) textarea.placeholder = field.placeholder;
  if (field.maxLength) textarea.maxLength = field.maxLength;
  if (field.minLength) textarea.setAttribute("minlength", String(field.minLength));
  if (field.defaultValue !== undefined) textarea.value = String(field.defaultValue ?? "");
  if (field.readonly) textarea.readOnly = true;
  return textarea;
}

/** 渲染下拉选择 */
function renderSelect(field: FieldDef | ColumnDef, _isTable?: boolean): HTMLSelectElement {
  const select = el("select", "fe-select") as HTMLSelectElement;
  select.name = field.key;
  const defaultOption = el("option");
  defaultOption.value = "";
  defaultOption.textContent = field.placeholder || "请选择";
  select.appendChild(defaultOption);
  field.options?.forEach((opt) => {
    const option = el("option");
    option.value = String(opt.value);
    option.textContent = opt.label;
    if (field.defaultValue !== undefined && opt.value === field.defaultValue) {
      option.selected = true;
    }
    select.appendChild(option);
  });
  if ("readonly" in field && field.readonly) select.disabled = true;
  return select;
}

/** 渲染 Radio 组 */
function renderRadioGroup(field: FieldDef): HTMLDivElement {
  const group = el("div", "fe-radio-group");
  group.setAttribute("data-field-key", field.key);
  group.setAttribute("data-field-type", "radio");
  field.options?.forEach((opt) => {
    const item = el("label", "fe-radio-item");
    const input = el("input") as HTMLInputElement;
    input.type = "radio";
    input.name = field.key;
    input.value = String(opt.value);
    if (field.defaultValue !== undefined && opt.value === field.defaultValue) {
      input.checked = true;
    }
    if (field.readonly) input.disabled = true;
    const text = document.createTextNode(` ${opt.label}`);
    item.appendChild(input);
    item.appendChild(text);
    group.appendChild(item);
  });
  return group;
}

/** 渲染 Checkbox 多选组 */
function renderCheckboxGroup(field: FieldDef): HTMLDivElement {
  const group = el("div", "fe-checkbox-group");
  group.setAttribute("data-field-key", field.key);
  group.setAttribute("data-field-type", "checkbox");
  const defaultValues: (string | number)[] = Array.isArray(field.defaultValue)
    ? (field.defaultValue as (string | number)[])
    : [];
  field.options?.forEach((opt) => {
    const item = el("label", "fe-checkbox-item");
    const input = el("input") as HTMLInputElement;
    input.type = "checkbox";
    input.name = field.key;
    input.value = String(opt.value);
    if (defaultValues.includes(opt.value)) input.checked = true;
    if (field.readonly) input.disabled = true;
    const text = document.createTextNode(` ${opt.label}`);
    item.appendChild(input);
    item.appendChild(text);
    group.appendChild(item);
  });
  return group;
}

/** 渲染 Boolean 开关 */
function renderSwitch(field: FieldDef): HTMLLabelElement {
  const wrapper = el("label", "fe-switch-wrapper");
  const input = el("input", "fe-switch-input") as HTMLInputElement;
  input.type = "checkbox";
  input.name = field.key;
  if (field.defaultValue === true) input.checked = true;
  if (field.readonly) input.disabled = true;
  const slider = el("span", "fe-switch-slider");
  wrapper.appendChild(input);
  wrapper.appendChild(slider);
  return wrapper;
}

/** 渲染文件上传 */
function renderFileInput(field: FieldDef): HTMLDivElement {
  const wrapper = el("div", "fe-file-wrapper");
  const input = el("input", "fe-file-input") as HTMLInputElement;
  input.type = "file";
  input.name = field.key;
  input.accept = field.accept || "*";
  if (field.maxFiles && field.maxFiles > 1) input.multiple = true;
  if (field.readonly) input.disabled = true;
  wrapper.appendChild(input);

  const fileList = el("div", "fe-file-list");
  fileList.setAttribute("data-file-list", field.key);
  wrapper.appendChild(fileList);

  // 监听文件选择
  input.addEventListener("change", () => {
    fileList.innerHTML = "";
    Array.from(input.files || []).forEach((file) => {
      const item = el("div", "fe-file-item");
      item.textContent = file.name;
      fileList.appendChild(item);
    });
  });

  return wrapper;
}

/** 渲染分隔线 */
function renderDivider(): HTMLHRElement {
  return el("hr", "fe-divider") as HTMLHRElement;
}

/** 渲染说明文本 */
function renderDescription(field: FieldDef): HTMLDivElement {
  const desc = el("div", "fe-description");
  desc.innerHTML = escapeHtml(field.description || "");
  return desc;
}

// ============================================================
// TableManager - 明细表管理器
// ============================================================

class TableManager {
  private section: Section;
  private tbody: HTMLTableSectionElement;
  private summaryRow: HTMLTableRowElement | null = null;
  private rowCount = 0;
  private onRowChange: () => void;

  constructor(section: Section, container: HTMLElement, onRowChange: () => void) {
    this.section = section;
    this.onRowChange = onRowChange;
    this.tbody = container.querySelector("tbody") ?? document.createElement("tbody");
    this.summaryRow = container.querySelector(".fe-table-summary");
  }

  addRow(data?: Record<string, FieldValue>): void {
    const maxRows = this.section.maxRows ?? 50;
    if (this.rowCount >= maxRows) return;

    const tr = el("tr", "fe-table-row");
    tr.setAttribute("data-row-index", String(this.rowCount));

    this.section.columns?.forEach((col) => {
      const td = el("td", "fe-table-cell");
      if (col.width && col.width !== "auto") {
        td.style.width = col.width;
      } else if (col.width === "auto") {
        td.style.width = "auto";
      }

      let input: HTMLElement;
      switch (col.type) {
        case "number":
          input = renderNumberInput(col, true);
          break;
        case "select":
          input = renderSelect(col, true);
          break;
        case "date":
        case "datetime":
          input = el("input", "fe-input") as HTMLInputElement;
          input.setAttribute("type", col.type === "datetime" ? "datetime-local" : "date");
          input.setAttribute("name", col.key);
          break;
        case "boolean":
          input = renderSwitch({
            key: col.key,
            type: "boolean",
            defaultValue: col.defaultValue,
          } as FieldDef);
          break;
        case "textarea":
          input = el("textarea", "fe-input fe-table-textarea");
          input.setAttribute("name", col.key);
          (input as HTMLTextAreaElement).rows = 2;
          if (col.placeholder) (input as HTMLTextAreaElement).placeholder = col.placeholder;
          break;
        default:
          input = renderStringInput(col, true);
      }

      if (data && data[col.key] !== undefined) {
        if (col.type === "boolean") {
          (input.querySelector("input") as HTMLInputElement).checked = !!data[col.key];
        } else if (col.type === "select") {
          (input as HTMLSelectElement).value = String(data[col.key]);
        } else {
          (input as HTMLInputElement).value = String(data[col.key]);
        }
      }

      td.appendChild(input);
      tr.appendChild(td);
    });

    // 删除按钮列
    const actionTd = el("td", "fe-table-cell fe-table-action-cell");
    const removeBtn = el("button", "fe-table-remove-btn");
    removeBtn.setAttribute("data-action", "remove-row");
    removeBtn.setAttribute("title", "删除此行");
    removeBtn.innerHTML = "&times;";
    removeBtn.addEventListener("click", () => this.removeRow(tr));
    actionTd.appendChild(removeBtn);
    tr.appendChild(actionTd);

    this.tbody.appendChild(tr);
    this.rowCount++;
    this.recalcSummary();
    this.onRowChange();
  }

  removeRow(tr: HTMLTableRowElement): void {
    const minRows = this.section.minRows ?? 0;
    if (this.rowCount <= minRows) return;

    tr.remove();
    this.rowCount--;
    // 重新编号
    this.tbody.querySelectorAll(".fe-table-row").forEach((row, i) => {
      row.setAttribute("data-row-index", String(i));
    });
    this.recalcSummary();
    this.onRowChange();
  }

  getRowsData(): Record<string, FieldValue>[] {
    const rows: Record<string, FieldValue>[] = [];
    this.tbody.querySelectorAll(".fe-table-row").forEach((tr) => {
      const row: Record<string, FieldValue> = {};
      this.section.columns?.forEach((col) => {
        const cell = tr.querySelector(`[name="${col.key}"]`);
        if (!cell) return;
        if (col.type === "boolean") {
          row[col.key] = (cell as HTMLInputElement).checked;
        } else if (col.type === "number") {
          const val = (cell as HTMLInputElement).value;
          row[col.key] = val === "" ? 0 : parseFloat(val);
        } else if (col.type === "select") {
          row[col.key] = (cell as HTMLSelectElement).value;
        } else {
          row[col.key] = (cell as HTMLInputElement).value;
        }
      });
      rows.push(row);
    });
    return rows;
  }

  recalcSummary(): void {
    if (!this.section.summary || !this.summaryRow) return;

    const rows = this.getRowsData();
    Object.entries(this.section.summary).forEach(([sumKey, config]) => {
      const td = this.summaryRow?.querySelector(`[data-summary-key="${sumKey}"]`);
      if (!td) return;

      const total = rows.reduce((acc, row) => {
        return acc + (parseFloat(String(row[config.sum] ?? 0)) || 0);
      }, 0);
      const precision = config.precision ?? 2;
      td.textContent = total.toFixed(precision);
    });
  }

  getRowCount(): number {
    return this.rowCount;
  }
}

// ============================================================
// FormEngine - 主引擎
// ============================================================

export class FormEngine {
  private schemaEl: HTMLTextAreaElement;
  private formEl: HTMLElement;
  private outputEl: HTMLTextAreaElement;
  private schema: Schema | null = null;
  private tableManagers: Map<string, TableManager> = new Map();
  private handleInput: ((e: Event) => void) | null = null;
  private handleChange: ((e: Event) => void) | null = null;
  private handleClick: ((e: Event) => void) | null = null;
  private hooks: FormEngineHooks | null = null;
  private eventListeners: Map<string, Set<(...args: unknown[]) => void>> = new Map();
  private hookRunning = false; // 防止递归触发
  private pendingFieldChanges: Set<string> = new Set(); // 待处理的字段变更

  constructor(options: FormEngineOptions) {
    this.schemaEl = options.schemaEl;
    this.formEl = options.formEl;
    this.outputEl = options.outputEl;
    this.hooks = options.hooks ?? null;
  }

  /** 初始化引擎：解析 schema → 渲染表单 → 绑定事件 → 加载动态选项 */
  init(): void {
    const schema = this.parseSchema();
    this.schema = schema;
    this.render(schema);
    this.bindEvents();
    this.recalcComputedFields();
    this.collectAndOutput();
    // 加载动态选项
    this.loadDynamicOptions();
  }

  /** 使用新的 schema 对象重新渲染 */
  loadSchema(schema: Schema): void {
    this.schema = schema;
    this.schemaEl.value = JSON.stringify(schema, null, 2);
    this.destroy();
    this.render(schema);
    this.bindEvents();
    this.recalcComputedFields();
    this.collectAndOutput();
    // 加载动态选项
    this.loadDynamicOptions();
  }

  /** 从 URL 加载 schema（预留 AJAX 接口） */
  async loadSchemaFromUrl(url: string): Promise<void> {
    const res = await fetch(url);
    const schema = await res.json();
    this.loadSchema(schema);
  }

  /** 解析 textarea 中的 JSON schema */
  parseSchema(): Schema {
    const raw = this.schemaEl.value.trim();
    if (!raw) throw new Error("Schema textarea is empty");
    try {
      return JSON.parse(raw) as Schema;
    } catch (e) {
      throw new Error(`Invalid JSON: ${(e as Error).message}`);
    }
  }

  /** 格式化 schema textarea */
  formatSchema(): void {
    try {
      const parsed = JSON.parse(this.schemaEl.value);
      this.schemaEl.value = JSON.stringify(parsed, null, 2);
    } catch {
      // ignore
    }
  }

  // ---- 渲染 ----

  private render(schema: Schema): void {
    this.formEl.innerHTML = "";

    // 单据标题
    if (schema.docTitle) {
      const title = el("h2", "fe-doc-title");
      title.textContent = schema.docTitle;
      this.formEl.appendChild(title);
    }

    // 渲染各 section
    schema.sections?.forEach((section) => {
      if (section.type === "table") {
        this.renderTableSection(section);
      } else {
        this.renderFieldSection(section);
      }
    });

    // 渲染计算结果区域
    if (schema.calculations && schema.calculations.length > 0) {
      this.renderComputedSection(schema.calculations);
    }
  }

  private renderFieldSection(section: Section): void {
    const sectionEl = el("div", "fe-section");
    sectionEl.setAttribute("data-section-key", section.key);

    // Section 标题
    const header = el("div", "fe-section-header");
    const title = el("h3", "fe-section-title");
    title.textContent = section.title;
    header.appendChild(title);
    sectionEl.appendChild(header);

    // Section body
    const body = el("div", "fe-section-body");
    const gridCols = section.layout ?? 1;
    const grid = el("div", `fe-grid fe-grid-${gridCols}`);

    section.fields?.forEach((field) => {
      if (field.type === "divider") {
        grid.appendChild(renderDivider());
        return;
      }
      if (field.type === "description") {
        grid.appendChild(renderDescription(field));
        return;
      }

      const span = field.layout ?? 1;
      const { wrapper, inputContainer } = createFieldWrapper(field, span);

      // 根据类型渲染控件
      switch (field.type) {
        case "string":
          inputContainer.appendChild(renderStringInput(field));
          break;
        case "number":
          inputContainer.appendChild(renderNumberInput(field));
          break;
        case "boolean":
          inputContainer.appendChild(renderSwitch(field));
          break;
        case "date":
        case "datetime":
          inputContainer.appendChild(renderDateInput(field));
          break;
        case "textarea":
          inputContainer.appendChild(renderTextarea(field));
          break;
        case "select":
          inputContainer.appendChild(renderSelect(field));
          break;
        case "radio":
          inputContainer.appendChild(renderRadioGroup(field));
          break;
        case "checkbox":
          inputContainer.appendChild(renderCheckboxGroup(field));
          break;
        case "file":
          inputContainer.appendChild(renderFileInput(field));
          break;
        case "object":
          this.renderObjectField(field, inputContainer);
          break;
        default:
          break;
      }

      grid.appendChild(wrapper);
    });

    body.appendChild(grid);
    sectionEl.appendChild(body);
    this.formEl.appendChild(sectionEl);
  }

  private renderObjectField(field: FieldDef, container: HTMLElement): void {
    const objectWrapper = el("div", "fe-object-wrapper");
    objectWrapper.setAttribute("data-field-key", field.key);
    objectWrapper.setAttribute("data-field-type", "object");

    const columns = field.columns ?? 2;
    const innerGrid = el("div", `fe-grid fe-grid-${columns} fe-object-grid`);

    field.children?.forEach((child) => {
      const span = child.layout ?? 1;
      const { wrapper, inputContainer } = createFieldWrapper(child, span);

      switch (child.type) {
        case "string":
          inputContainer.appendChild(renderStringInput(child));
          break;
        case "number":
          inputContainer.appendChild(renderNumberInput(child));
          break;
        case "date":
        case "datetime":
          inputContainer.appendChild(renderDateInput(child as FieldDef));
          break;
        case "textarea":
          inputContainer.appendChild(renderTextarea(child));
          break;
        case "select":
          inputContainer.appendChild(renderSelect(child));
          break;
        case "boolean":
          inputContainer.appendChild(renderSwitch(child));
          break;
        case "radio":
          inputContainer.appendChild(renderRadioGroup(child as FieldDef));
          break;
        case "checkbox":
          inputContainer.appendChild(renderCheckboxGroup(child as FieldDef));
          break;
        case "file":
          inputContainer.appendChild(renderFileInput(child as FieldDef));
          break;
        default:
          inputContainer.appendChild(renderStringInput(child));
      }

      innerGrid.appendChild(wrapper);
    });

    objectWrapper.appendChild(innerGrid);
    container.appendChild(objectWrapper);
  }

  private renderTableSection(section: Section): void {
    const sectionEl = el("div", "fe-section fe-table-section");
    sectionEl.setAttribute("data-section-key", section.key);

    // 标题
    const header = el("div", "fe-section-header");
    const title = el("h3", "fe-section-title");
    title.textContent = section.title;
    const countBadge = el("span", "fe-table-count");
    countBadge.textContent = "(0 行)";
    header.appendChild(title);
    header.appendChild(countBadge);
    sectionEl.appendChild(header);

    // 表格容器
    const tableWrapper = el("div", "fe-table-wrapper");
    const table = el("table", "fe-table");
    const thead = el("thead");
    const tbody = el("tbody");

    // 表头
    const headerRow = el("tr", "fe-table-header");
    section.columns?.forEach((col) => {
      const th = el("th", "fe-table-header-cell");
      th.textContent = col.label;
      if (col.required) {
        const req = el("span", "fe-required");
        req.textContent = "*";
        th.appendChild(req);
      }
      if (col.width && col.width !== "auto") th.style.width = col.width;
      if (col.width === "auto") th.style.width = "auto";
      headerRow.appendChild(th);
    });
    // 操作列表头
    const actionTh = el("th", "fe-table-header-cell fe-table-action-cell");
    actionTh.textContent = "操作";
    actionTh.style.width = "60px";
    headerRow.appendChild(actionTh);
    thead.appendChild(headerRow);
    table.appendChild(thead);

    // 合计行
    if (section.summary) {
      const summaryRow = el("tr", "fe-table-summary");
      section.columns?.forEach(() => {
        const td = el("td", "fe-table-summary-cell");
        td.textContent = "";
        summaryRow.appendChild(td);
      });
      // 合计数据列
      Object.entries(section.summary).forEach(([sumKey, config]) => {
        // 找到对应的 column 索引
        const colIdx = section.columns?.findIndex((c) => c.key === config.sum) ?? -1;
        if (colIdx >= 0 && summaryRow.children[colIdx]) {
          const td = summaryRow.children[colIdx] as HTMLElement;
          td.setAttribute("data-summary-key", sumKey);
          td.textContent = `${config.label}: 0.00`;
        }
      });
      // 操作列
      const actionTd = el("td", "fe-table-summary-cell fe-table-action-cell");
      summaryRow.appendChild(actionTd);
      table.appendChild(summaryRow);
    }

    table.appendChild(tbody);
    tableWrapper.appendChild(table);
    sectionEl.appendChild(tableWrapper);

    // 添加行按钮
    const addBtnWrapper = el("div", "fe-table-add-wrapper");
    const addBtn = el("button", "fe-table-add-btn");
    addBtn.setAttribute("data-action", "add-row");
    addBtn.setAttribute("data-table-key", section.key);
    addBtn.textContent = "+ 添加一行";
    addBtnWrapper.appendChild(addBtn);
    sectionEl.appendChild(addBtnWrapper);

    this.formEl.appendChild(sectionEl);

    // 创建 TableManager
    const tableManager = new TableManager(section, table, () => {
      this.onFieldChange();
      // 更新行数 badge
      const count = tableManager.getRowCount();
      countBadge.textContent = `(${count} 行)`;
    });
    this.tableManagers.set(section.key, tableManager);

    // 初始添加 minRows 行
    const minRows = section.minRows ?? 1;
    for (let i = 0; i < minRows; i++) {
      tableManager.addRow();
    }
  }

  private renderComputedSection(calculations: CalculationDef[]): void {
    const sectionEl = el("div", "fe-section fe-computed-section");
    sectionEl.setAttribute("data-section-key", "_computed");

    const header = el("div", "fe-section-header");
    const title = el("h3", "fe-section-title");
    title.textContent = "计算结果";
    header.appendChild(title);
    sectionEl.appendChild(header);

    const body = el("div", "fe-section-body");
    const grid = el("div", "fe-grid fe-grid-2");

    calculations.forEach((calc) => {
      const wrapper = el("div", "fe-field");
      wrapper.setAttribute("data-field-key", calc.key);
      wrapper.setAttribute("data-field-type", "computed");

      const labelEl = el("label", "fe-field-label");
      const labelSpan = el("span", "fe-computed-label");
      labelSpan.textContent = calc.label;
      labelEl.appendChild(labelSpan);
      wrapper.appendChild(labelEl);

      const inputContainer = el("div", "fe-field-input");
      const valueEl = el("span", "fe-computed-value");
      valueEl.setAttribute("data-computed-key", calc.key);
      valueEl.textContent = "-";
      inputContainer.appendChild(valueEl);
      wrapper.appendChild(inputContainer);

      grid.appendChild(wrapper);
    });

    body.appendChild(grid);
    sectionEl.appendChild(body);
    this.formEl.appendChild(sectionEl);
  }

  // ---- 事件绑定 ----

  private bindEvents(): void {
    this.handleInput = (e: Event) => {
      const target = e.target as HTMLElement;
      // 更新明细表合计
      const tableRow = target.closest?.(".fe-table-row");
      if (tableRow) {
        const tableSection = target.closest(".fe-table-section");
        const sectionKey = tableSection?.getAttribute("data-section-key");
        if (sectionKey) {
          this.tableManagers.get(sectionKey)?.recalcSummary();
        }
      }
      // 提取变更字段的 key
      const fieldKey = this.extractFieldKey(target);
      this.onFieldChange(fieldKey);
    };

    this.handleChange = (e: Event) => {
      const target = e.target as HTMLElement;
      // radio / checkbox / select / file
      const tableRow = target.closest?.(".fe-table-row");
      if (tableRow) {
        const tableSection = target.closest(".fe-table-section");
        const sectionKey = tableSection?.getAttribute("data-section-key");
        if (sectionKey) {
          this.tableManagers.get(sectionKey)?.recalcSummary();
        }
      }
      // 提取变更字段的 key
      const fieldKey = this.extractFieldKey(target);
      this.onFieldChange(fieldKey);
    };

    this.formEl.addEventListener("input", this.handleInput);
    this.formEl.addEventListener("change", this.handleChange);

    // 添加行按钮（事件委托）
    this.handleClick = (e: Event) => {
      const target = e.target as HTMLElement;
      const addBtn = target.closest?.('[data-action="add-row"]') as HTMLElement;
      if (addBtn) {
        const tableKey = addBtn.getAttribute("data-table-key");
        if (tableKey) {
          this.tableManagers.get(tableKey)?.addRow();
        }
      }
    };
    this.formEl.addEventListener("click", this.handleClick);
  }

  /** 从事件目标中提取字段 key */
  private extractFieldKey(target: HTMLElement): string {
    // 优先取 name 属性
    const namedEl = target.closest?.("[name]");
    if (namedEl) return namedEl.getAttribute("name") || "";
    // radio/checkbox group 用 data-field-key
    const groupEl = target.closest?.(
      '[data-field-key][data-field-type="radio"], [data-field-key][data-field-type="checkbox"]',
    );
    if (groupEl) return groupEl.getAttribute("data-field-key") || "";
    return "";
  }

  /** 字段变更回调：内置重算 → hooks.onChange → 输出 */
  private async onFieldChange(fieldKey?: string): Promise<void> {
    // 防止 hook 内的 setFieldValue 导致递归
    if (this.hookRunning) {
      // 记录被跳过的字段变更，以便后续处理
      if (fieldKey) {
        this.pendingFieldChanges.add(fieldKey);
      }
      return;
    }

    // 1. 内置重算
    this.recalcComputedFields();
    this.applyRules();
    this.collectAndOutput();

    // 2. hooks.onChange
    if (!this.hooks?.onChange || !fieldKey) return;
    const data = this.collectData();
    const value = getNestedValue(data, fieldKey);

    // 构建 HookContext
    const ctx = this.createHookContext(fieldKey, value, data);

    this.hookRunning = true;
    try {
      // 精确匹配
      const exactHandler = this.hooks.onChange[fieldKey];
      if (exactHandler) {
        await exactHandler(value, data, ctx);
      }
      // 通配符匹配
      const wildcardHandler = this.hooks.onChange["*"];
      if (wildcardHandler && fieldKey !== "*") {
        await wildcardHandler(value, data, ctx);
      }
    } catch (err) {
      console.error(`[FormEngine] hook onChange error for field "${fieldKey}":`, err);
    } finally {
      this.hookRunning = false;
      // hook 执行完毕后，重新计算和输出（可能有 setFieldValue 改了数据）
      this.recalcComputedFields();
      this.applyRules();
      this.collectAndOutput();

      // 处理待处理的字段变更
      if (this.pendingFieldChanges.size > 0) {
        const pendingKeys = Array.from(this.pendingFieldChanges);
        this.pendingFieldChanges.clear();
        // 异步处理待处理的变更，避免阻塞当前调用
        for (const key of pendingKeys) {
          this.onFieldChange(key);
        }
      }
    }
  }

  /** 创建 HookContext */
  private createHookContext(fieldKey: string, value: FieldValue, formData: FormData): HookContext {
    return {
      fieldKey,
      value,
      formData: { ...formData },
      setFieldValue: (key: string, val: FieldValue) => this.setFieldValue(key, val),
      getFieldValue: (key: string) => this.getFieldValue(key),
      setFieldDisabled: (key: string, disabled: boolean) => this.setFieldDisabled(key, disabled),
      setFieldVisible: (key: string, visible: boolean) => this.setFieldVisible(key, visible),
      setFieldRequired: (key: string, required: boolean) => this.setFieldRequired(key, required),
      setFieldOptions: (key: string, options: OptionDef[]) => this.setFieldOptions(key, options),
    };
  }

  // ---- 字段间关联计算 ----

  /** 收集 schema 中所有有 computedFrom 的字段定义 */
  private collectAllFieldDefs(): FieldDef[] {
    const all: FieldDef[] = [];
    this.schema?.sections?.forEach((section) => {
      section.fields?.forEach((field) => {
        all.push(field);
        field.children?.forEach((child) => {
          all.push(child);
        });
      });
    });
    return all;
  }

  /** 遍历所有 computedFrom 字段，求值并回写到 DOM */
  private recalcComputedFields(): void {
    const data = this.collectData();
    const allFields = this.collectAllFieldDefs();
    const computedFields = allFields.filter((f) => f.computedFrom);

    computedFields.forEach((field) => {
      const precision = field.precision ?? 2;
      const result = evaluateExpression(field.computedFrom ?? "", data);
      const rounded = parseFloat(result.toFixed(precision));

      // 回写到 DOM input
      const inputEl = this.formEl.querySelector(`[name="${field.key}"]`) as HTMLInputElement;
      if (inputEl && !inputEl.matches(".fe-switch-input")) {
        inputEl.value = String(rounded);
      }
    });
  }

  // ---- 条件规则 ----

  private applyRules(): void {
    if (!this.schema?.rules) return;
    const data = this.collectData();

    this.schema.rules.forEach((rule) => {
      const fieldValue = getNestedValue(data, rule.when.field);
      let show = false;

      switch (rule.when.op) {
        case "==":
          show = fieldValue === rule.when.value;
          break;
        case "!=":
          show = fieldValue !== rule.when.value;
          break;
        case ">":
          show = Number(fieldValue) > Number(rule.when.value);
          break;
        case "<":
          show = Number(fieldValue) < Number(rule.when.value);
          break;
        case ">=":
          show = Number(fieldValue) >= Number(rule.when.value);
          break;
        case "<=":
          show = Number(fieldValue) <= Number(rule.when.value);
          break;
        case "in":
          show = Array.isArray(rule.when.value)
            ? (rule.when.value as FieldValue[]).includes(fieldValue)
            : false;
          break;
      }

      // 控制字段显隐
      const targets = show ? rule.show || [] : rule.hide || [];
      const allTargets = [...(rule.show || []), ...(rule.hide || [])];
      allTargets.forEach((key) => {
        const fieldEl = this.formEl.querySelector(`[data-field-key="${key}"]`);
        if (fieldEl) {
          fieldEl.classList.toggle("fe-hidden", !targets.includes(key));
        }
      });
    });
  }

  // ---- 数据收集 ----

  private collectData(): FormData {
    const data: FormData = {};

    this.schema?.sections?.forEach((section) => {
      if (section.type === "table") {
        const tableManager = this.tableManagers.get(section.key);
        data[section.key] = tableManager ? tableManager.getRowsData() : [];
      } else {
        this.collectSectionFields(section, data);
      }
    });

    // 包含计算字段的值
    if (this.schema?.calculations) {
      const enriched = this.runCalculations(data);
      const computedOutput: FormData = {};
      this.schema.calculations.forEach((calc) => {
        computedOutput[calc.key] = enriched[calc.key];
      });
      if (Object.keys(computedOutput).length > 0) {
        data._computed = computedOutput;
      }
    }

    return data;
  }

  private collectSectionFields(section: Section, data: FormData): void {
    const sectionEl = this.formEl.querySelector(`[data-section-key="${section.key}"]`);
    if (!sectionEl) return;

    section.fields?.forEach((field) => {
      if (field.type === "divider" || field.type === "description") return;
      if (field.type === "object") {
        data[field.key] = this.collectObjectData(field);
        return;
      }

      const value = this.collectFieldValue(field, sectionEl);
      data[field.key] = value;
    });
  }

  private collectFieldValue(field: FieldDef | ColumnDef, container: Element): FieldValue {
    switch (field.type) {
      case "string":
      case "date":
      case "datetime":
      case "textarea": {
        const el = container.querySelector(`[name="${field.key}"]`) as HTMLInputElement;
        return el ? el.value : (field.defaultValue ?? "");
      }
      case "number": {
        const el = container.querySelector(`[name="${field.key}"]`) as HTMLInputElement;
        if (!el) return field.defaultValue ?? 0;
        const val = el.value;
        return val === "" ? 0 : parseFloat(val);
      }
      case "boolean": {
        const el = container.querySelector(
          `.fe-switch-input[name="${field.key}"]`,
        ) as HTMLInputElement;
        return el ? el.checked : false;
      }
      case "select": {
        const el = container.querySelector(`select[name="${field.key}"]`) as HTMLSelectElement;
        return el ? el.value : "";
      }
      case "radio": {
        const el = container.querySelector(
          `input[name="${field.key}"]:checked`,
        ) as HTMLInputElement;
        return el ? el.value : "";
      }
      case "checkbox": {
        const checked = container.querySelectorAll(`input[name="${field.key}"]:checked`);
        return Array.from(checked).map((el) => (el as HTMLInputElement).value);
      }
      case "file": {
        const input = container.querySelector(
          `input[type="file"][name="${field.key}"]`,
        ) as HTMLInputElement;
        if (!input?.files) return [];
        return Array.from(input.files).map((f) => f.name);
      }
      default:
        return undefined;
    }
  }

  private collectObjectData(field: FieldDef): FormData {
    const obj: FormData = {};
    const objWrapper = this.formEl.querySelector(
      `.fe-object-wrapper[data-field-key="${field.key}"]`,
    );
    if (!objWrapper) return obj;

    field.children?.forEach((child) => {
      if (child.type === "divider" || child.type === "description") return;
      const value = this.collectFieldValue(child, objWrapper);
      obj[child.key] = value;
    });

    return obj;
  }

  /** 执行计算并更新计算字段显示 */
  private runCalculations(data: FormData): FormData {
    if (!this.schema?.calculations) return data;

    const computed: FormData = {};
    const enriched = { ...data };

    this.schema.calculations.forEach((calc) => {
      const expr = calc.compute.trim();

      // SUM(sectionKey.columnKey)
      const sumMatch = expr.match(/^SUM\(([\w.]+)\)$/);
      if (sumMatch) {
        const [sectionKey, colKey] = sumMatch[1].split(".");
        const rows = enriched[sectionKey] as Record<string, FieldValue>[] | undefined;
        const total =
          rows?.reduce((acc, row) => acc + (parseFloat(String(row[colKey])) || 0), 0) ?? 0;
        const precision = calc.precision ?? 2;
        const result = parseFloat(total.toFixed(precision));
        computed[calc.key] = result;
        enriched[calc.key] = result;
      }

      // UPPER_YUAN(fieldName)
      const upperMatch = expr.match(/^UPPER_YUAN\(([\w.]+)\)$/);
      if (upperMatch) {
        const fieldName = upperMatch[1];
        const value = parseFloat(String(getNestedValue(enriched, fieldName) ?? 0)) || 0;
        computed[calc.key] = numberToChineseYuan(value);
        enriched[calc.key] = computed[calc.key];
      }
    });

    // 更新 DOM 中的计算值
    Object.entries(computed).forEach(([key, value]) => {
      const valueEl = this.formEl.querySelector(`[data-computed-key="${key}"]`);
      if (valueEl) {
        valueEl.textContent = String(value);
      }
    });

    return enriched;
  }

  /** 收集数据并写入输出 textarea */
  collectAndOutput(): void {
    const data = this.collectData();
    const enriched = this.runCalculations(data);

    // 分离计算字段
    const output: FormData = {};
    const computedOutput: FormData = {};

    this.schema?.sections?.forEach((section) => {
      if (section.type === "table") {
        output[section.key] = enriched[section.key];
      } else {
        section.fields?.forEach((field) => {
          if (field.type === "divider" || field.type === "description") return;
          output[field.key] = enriched[field.key];
        });
      }
    });

    if (this.schema?.calculations) {
      this.schema.calculations.forEach((calc) => {
        computedOutput[calc.key] = enriched[calc.key];
      });
    }

    const finalOutput =
      computedOutput && Object.keys(computedOutput).length > 0
        ? { ...output, _computed: computedOutput }
        : output;

    this.outputEl.value = JSON.stringify(finalOutput, null, 2);
  }

  // ---- 校验 ----

  /**
   * 同步校验：仅运行内置校验 + 同步自定义校验
   * 如需异步校验，使用 asyncValidate()
   */
  validate(): ValidationResult {
    const errors: FieldError[] = [];

    this.schema?.sections?.forEach((section) => {
      if (section.type === "table") {
        this.validateTableSection(section, errors);
      } else {
        this.validateFieldSection(section, errors);
      }
    });

    // 同步自定义校验
    this.runSyncCustomValidation(errors);

    // 显示/清除错误状态
    this.renderValidationErrors(errors);

    return { valid: errors.length === 0, errors };
  }

  /**
   * 异步校验：运行内置校验 + 自定义校验（含异步） + beforeSubmit
   */
  async asyncValidate(): Promise<ValidationResult> {
    const errors: FieldError[] = [];

    this.schema?.sections?.forEach((section) => {
      if (section.type === "table") {
        this.validateTableSection(section, errors);
      } else {
        this.validateFieldSection(section, errors);
      }
    });

    // 同步 + 异步自定义校验
    await this.runAsyncCustomValidation(errors);

    // 显示/清除错误状态
    this.renderValidationErrors(errors);

    return { valid: errors.length === 0, errors };
  }

  private validateFieldSection(section: Section, errors: FieldError[]): void {
    const sectionEl = this.formEl.querySelector(`[data-section-key="${section.key}"]`);
    if (!sectionEl) return;

    const data = this.collectData();

    section.fields?.forEach((field) => {
      if (field.type === "divider" || field.type === "description") return;
      if (field.type === "object") {
        this.validateObjectField(field, sectionEl, errors);
        return;
      }
      this.validateField(field as FieldDef, sectionEl, errors);

      // ── 日期范围校验 ──
      if (field.type === "date" || field.type === "datetime") {
        const fieldValue = data[field.key];
        if (!fieldValue) return;

        const label = field.label || field.key;

        if (field.validAfter) {
          const refValue = data[field.validAfter];
          const refLabel = this.findFieldLabel(field.validAfter);
          if (refValue && new Date(String(fieldValue)) <= new Date(String(refValue))) {
            errors.push({
              field: field.key,
              label,
              message: `${label}必须晚于「${refLabel}」`,
            });
          }
        }

        if (field.validBefore) {
          const refValue = data[field.validBefore];
          const refLabel = this.findFieldLabel(field.validBefore);
          if (refValue && new Date(String(fieldValue)) >= new Date(String(refValue))) {
            errors.push({
              field: field.key,
              label,
              message: `${label}必须早于「${refLabel}」`,
            });
          }
        }
      }
    });
  }

  /** 通过 field key 查找 label */
  private findFieldLabel(key: string): string {
    const allFields = this.collectAllFieldDefs();
    return allFields.find((f) => f.key === key)?.label || key;
  }

  private validateField(field: FieldDef, container: Element, errors: FieldError[]): void {
    if (!field.required) return;

    const value = this.collectFieldValue(field, container);
    const label = field.label || field.key;

    switch (field.type) {
      case "string":
      case "date":
      case "datetime":
      case "select":
      case "radio":
      case "textarea":
        if (!value || String(value).trim() === "") {
          errors.push({ field: field.key, label, message: `${label}不能为空` });
        }
        if (field.minLength && String(value).length < field.minLength) {
          errors.push({
            field: field.key,
            label,
            message: `${label}至少${field.minLength}个字符`,
          });
        }
        if (field.maxLength && String(value).length > field.maxLength) {
          errors.push({
            field: field.key,
            label,
            message: `${label}不能超过${field.maxLength}个字符`,
          });
        }
        break;
      case "number": {
        const num = Number(value);
        if (value === "" || value === undefined || value === null || Number.isNaN(num)) {
          errors.push({ field: field.key, label, message: `${label}不能为空` });
        }
        if (field.min !== undefined && num < field.min) {
          errors.push({
            field: field.key,
            label,
            message: `${label}不能小于${field.min}`,
          });
        }
        if (field.max !== undefined && num > field.max) {
          errors.push({
            field: field.key,
            label,
            message: `${label}不能大于${field.max}`,
          });
        }
        break;
      }
      case "boolean":
        // boolean 不做 required 校验
        break;
      case "checkbox":
        if (!Array.isArray(value) || value.length === 0) {
          errors.push({
            field: field.key,
            label,
            message: `请至少选择一个${label}`,
          });
        }
        break;
      case "file":
        // file 类型通过其他方式校验
        break;
    }
  }

  private validateObjectField(field: FieldDef, container: Element, errors: FieldError[]): void {
    const objWrapper = container.querySelector(`.fe-object-wrapper[data-field-key="${field.key}"]`);
    if (!objWrapper) return;

    field.children?.forEach((child) => {
      this.validateField(child, objWrapper, errors);
    });
  }

  private validateTableSection(section: Section, errors: FieldError[]): void {
    const tableManager = this.tableManagers.get(section.key);
    if (!tableManager) return;

    const rows = tableManager.getRowsData();
    rows.forEach((row, idx) => {
      section.columns?.forEach((col) => {
        if (!col.required) return;
        const value = row[col.key];
        const label = `${section.title} 第${idx + 1}行 - ${col.label}`;

        if (col.type === "number") {
          const num = Number(value);
          if (value === "" || value === undefined || value === null || Number.isNaN(num)) {
            errors.push({
              field: `${section.key}.${idx}.${col.key}`,
              label,
              message: `${col.label}不能为空`,
            });
          }
          if (col.min !== undefined && num < col.min) {
            errors.push({
              field: `${section.key}.${idx}.${col.key}`,
              label,
              message: `${col.label}不能小于${col.min}`,
            });
          }
        } else {
          if (!value || String(value).trim() === "") {
            errors.push({
              field: `${section.key}.${idx}.${col.key}`,
              label,
              message: `${col.label}不能为空`,
            });
          }
        }
      });
    });
  }

  // ---- 公开 API：字段操作 ----

  /** 设置字段值（会触发重算和输出） */
  setFieldValue(key: string, value: FieldValue): void {
    // 查找字段的 schema 定义以确定类型
    const fieldDef = this.findFieldDef(key);
    if (!fieldDef) return;

    const inputEl = this.formEl.querySelector(`[name="${key}"]`);

    switch (fieldDef.type) {
      case "boolean": {
        const sw = this.formEl.querySelector(`.fe-switch-input[name="${key}"]`) as HTMLInputElement;
        if (sw) sw.checked = !!value;
        break;
      }
      case "radio": {
        const radios = this.formEl.querySelectorAll(`input[name="${key}"][type="radio"]`);
        radios.forEach((r) => {
          (r as HTMLInputElement).checked = (r as HTMLInputElement).value === String(value);
        });
        break;
      }
      case "checkbox": {
        const checks = this.formEl.querySelectorAll(`input[name="${key}"][type="checkbox"]`);
        const vals = Array.isArray(value) ? value.map(String) : [];
        checks.forEach((c) => {
          (c as HTMLInputElement).checked = vals.includes((c as HTMLInputElement).value);
        });
        break;
      }
      case "select": {
        if (inputEl) (inputEl as HTMLSelectElement).value = String(value);
        break;
      }
      default: {
        if (inputEl) (inputEl as HTMLInputElement).value = String(value ?? "");
      }
    }

    // 如果不在 hook 运行中，触发完整的变更流程
    if (!this.hookRunning) {
      this.recalcComputedFields();
      this.applyRules();
      this.collectAndOutput();
    }

    // 触发事件
    this.emit("field:change", { key, value });
  }

  /** 获取字段当前值 */
  getFieldValue(key: string): FieldValue {
    const data = this.collectData();
    return getNestedValue(data, key);
  }

  /** 设置字段禁用/启用 */
  setFieldDisabled(key: string, disabled: boolean): void {
    const fieldDef = this.findFieldDef(key);
    if (!fieldDef) return;

    const fieldEl = this.formEl.querySelector(`[data-field-key="${key}"]`);
    if (!fieldEl) return;

    // string/number/date/textarea/select
    const input = fieldEl.querySelector(
      "input:not([type=radio]):not([type=checkbox]):not([type=file]), textarea, select",
    ) as HTMLElement;
    if (input) {
      if (disabled) {
        input.setAttribute("disabled", "");
      } else {
        input.removeAttribute("disabled");
        // 如果 schema 中标记为 readonly，不取消 readonly
        if (!fieldDef.readonly) {
          (input as HTMLInputElement).readOnly = false;
        }
      }
    }

    // radio / checkbox
    const radios = fieldEl.querySelectorAll('input[type="radio"], input[type="checkbox"]');
    radios.forEach((r) => {
      if (disabled) {
        (r as HTMLInputElement).disabled = true;
      } else if (!fieldDef.readonly) {
        (r as HTMLInputElement).disabled = false;
      }
    });

    // switch
    const sw = fieldEl.querySelector(".fe-switch-input") as HTMLInputElement;
    if (sw) {
      if (disabled) {
        sw.disabled = true;
      } else if (!fieldDef.readonly) {
        sw.disabled = false;
      }
    }

    // 文件输入
    const fileInput = fieldEl.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      if (disabled) {
        fileInput.disabled = true;
      } else if (!fieldDef.readonly) {
        fileInput.disabled = false;
      }
    }
  }

  /** 设置字段可见性 */
  setFieldVisible(key: string, visible: boolean): void {
    const fieldEl = this.formEl.querySelector(`[data-field-key="${key}"]`);
    if (fieldEl) {
      fieldEl.classList.toggle("fe-hidden", !visible);
    }
  }

  /** 设置字段必填状态（动态修改 DOM 中的必填标记） */
  setFieldRequired(key: string, required: boolean): void {
    const fieldEl = this.formEl.querySelector(`[data-field-key="${key}"]`);
    if (!fieldEl) return;

    // 更新 label 上的必填星号
    const labelEl = fieldEl.querySelector(".fe-field-label");
    if (labelEl) {
      let reqStar = labelEl.querySelector(".fe-required") as HTMLElement;
      if (required && !reqStar) {
        reqStar = el("span", "fe-required");
        reqStar.textContent = "*";
        labelEl.appendChild(reqStar);
      } else if (!required && reqStar) {
        reqStar.remove();
      }
    }
  }

  /** 动态更新 select / radio / checkbox 的选项列表 */
  setFieldOptions(key: string, options: OptionDef[]): void {
    const fieldDef = this.findFieldDef(key);
    if (!fieldDef) return;

    if (fieldDef.type === "select") {
      const selectEl = this.formEl.querySelector(`select[name="${key}"]`) as HTMLSelectElement;
      if (!selectEl) return;

      // 保留当前选中值
      const currentValue = selectEl.value;

      // 清空现有选项（保留第一个 placeholder）
      while (selectEl.options.length > 1) {
        selectEl.remove(1);
      }

      // 添加新选项
      options.forEach((opt) => {
        const option = el("option") as HTMLOptionElement;
        option.value = String(opt.value);
        option.textContent = opt.label;
        if (String(opt.value) === currentValue) option.selected = true;
        selectEl.appendChild(option);
      });
    } else if (fieldDef.type === "radio") {
      const groupEl = this.formEl.querySelector(
        `[data-field-key="${key}"][data-field-type="radio"]`,
      );
      if (!groupEl) return;

      const currentValue = (groupEl.querySelector("input:checked") as HTMLInputElement)?.value;
      groupEl.innerHTML = "";

      options.forEach((opt) => {
        const item = el("label", "fe-radio-item");
        const input = el("input") as HTMLInputElement;
        input.type = "radio";
        input.name = key;
        input.value = String(opt.value);
        if (String(opt.value) === currentValue) input.checked = true;
        if (fieldDef.readonly) input.disabled = true;
        const text = document.createTextNode(` ${opt.label}`);
        item.appendChild(input);
        item.appendChild(text);
        groupEl.appendChild(item);
      });
    } else if (fieldDef.type === "checkbox") {
      const groupEl = this.formEl.querySelector(
        `[data-field-key="${key}"][data-field-type="checkbox"]`,
      );
      if (!groupEl) return;

      const currentValues = Array.from(groupEl.querySelectorAll("input:checked")).map(
        (el) => (el as HTMLInputElement).value,
      );
      groupEl.innerHTML = "";

      options.forEach((opt) => {
        const item = el("label", "fe-checkbox-item");
        const input = el("input") as HTMLInputElement;
        input.type = "checkbox";
        input.name = key;
        input.value = String(opt.value);
        if (currentValues.includes(String(opt.value))) input.checked = true;
        if (fieldDef.readonly) input.disabled = true;
        const text = document.createTextNode(` ${opt.label}`);
        item.appendChild(input);
        item.appendChild(text);
        groupEl.appendChild(item);
      });
    }
  }

  // ---- 事件系统 ----

  /** 注册事件监听 */
  on(event: string, callback: (...args: unknown[]) => void): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)?.add(callback);
  }

  /** 移除事件监听 */
  off(event: string, callback: (...args: unknown[]) => void): void {
    this.eventListeners.get(event)?.delete(callback);
  }

  /** 触发事件 */
  private emit(event: string, data?: unknown): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`[FormEngine] event "${event}" listener error:`, err);
        }
      });
    }
  }

  // ---- 内部辅助方法 ----

  /** 在 schema 定义中查找字段 */
  private findFieldDef(key: string): FieldDef | null {
    const allFields = this.collectAllFieldDefs();
    return allFields.find((f) => f.key === key) ?? null;
  }

  /** 渲染校验错误到 DOM */
  private renderValidationErrors(errors: FieldError[]): void {
    errors.forEach((err) => {
      // 对于表格行内的字段，用 section.row.col 定位
      const parts = err.field.split(".");
      let fieldEl: Element | null = null;

      if (parts.length === 3) {
        // sectionKey.rowIdx.colKey — 表格行内字段
        const rowIdx = parseInt(parts[1], 10);
        const colKey = parts[2];
        const rows = this.formEl.querySelectorAll(`[data-row-index="${rowIdx}"]`);
        rows.forEach((row) => {
          const cell = row.querySelector(`[name="${colKey}"]`);
          if (cell) fieldEl = cell.closest(".fe-field") || cell;
        });
      } else {
        fieldEl = this.formEl.querySelector(`[data-field-key="${err.field}"]`);
      }

      if (fieldEl) {
        fieldEl.classList.add("fe-error");
        let msgEl = fieldEl.querySelector(".fe-error-msg") as HTMLElement;
        if (!msgEl) {
          msgEl = el("span", "fe-error-msg");
          msgEl.textContent = err.message;
          const inputContainer = fieldEl.querySelector(".fe-field-input");
          inputContainer?.appendChild(msgEl);
        }
      }
    });

    // 清除之前的非错误字段
    const allFields = this.formEl.querySelectorAll(".fe-field");
    allFields.forEach((fieldEl) => {
      const key = fieldEl.getAttribute("data-field-key");
      const hasError = errors.some((e) => e.field === key);
      if (!hasError) {
        fieldEl.classList.remove("fe-error");
        const msgEl = fieldEl.querySelector(".fe-error-msg");
        if (msgEl) msgEl.remove();
      }
    });

    // 清除表格行内的错误样式
    const allTableRows = this.formEl.querySelectorAll(".fe-table-row");
    allTableRows.forEach((row) => {
      const rowIndex = row.getAttribute("data-row-index");
      if (!rowIndex) return;

      // 获取该行所有有错误的列
      const errorCols = errors
        .filter((e) => {
          const parts = e.field.split(".");
          return parts.length === 3 && parts[1] === rowIndex;
        })
        .map((e) => e.field.split(".")[2]);

      // 清除该行内没有错误的字段
      const cells = row.querySelectorAll("[name]");
      cells.forEach((cell) => {
        const colKey = cell.getAttribute("name");
        if (colKey && !errorCols.includes(colKey)) {
          const fieldWrapper = cell.closest(".fe-field") || cell.parentElement;
          if (fieldWrapper) {
            fieldWrapper.classList.remove("fe-error");
            const msgEl = fieldWrapper.querySelector(".fe-error-msg");
            if (msgEl) msgEl.remove();
          }
        }
      });
    });
  }

  /** 运行同步自定义校验 */
  private runSyncCustomValidation(errors: FieldError[]): void {
    if (!this.hooks?.validate) return;
    const data = this.collectData();

    Object.entries(this.hooks.validate).forEach(([key, validator]) => {
      // 只处理同步的
      const result = validator(getNestedValue(data, key), data);
      if (result && typeof result !== "object") {
        const label = this.findFieldLabel(key);
        errors.push({
          field: key,
          label: label || key,
          message: String(result),
        });
      }
    });
  }

  /** 运行异步自定义校验（含 beforeSubmit） */
  private async runAsyncCustomValidation(errors: FieldError[]): Promise<void> {
    if (!this.hooks) return;
    const data = this.collectData();

    // 自定义字段校验
    if (this.hooks.validate) {
      for (const [key, validator] of Object.entries(this.hooks.validate)) {
        try {
          const result = await validator(getNestedValue(data, key), data);
          if (result) {
            const label = this.findFieldLabel(key);
            errors.push({
              field: key,
              label: label || key,
              message: String(result),
            });
          }
        } catch (err) {
          console.error(`[FormEngine] async validate error for "${key}":`, err);
        }
      }
    }

    // beforeSubmit 钩子
    if (this.hooks.beforeSubmit) {
      try {
        const result = await this.hooks.beforeSubmit(data);
        if (result) {
          errors.push({
            field: "_beforeSubmit",
            label: "提交校验",
            message: String(result),
          });
        }
      } catch (err) {
        console.error("[FormEngine] beforeSubmit hook error:", err);
        errors.push({
          field: "_beforeSubmit",
          label: "提交校验",
          message: "提交前校验异常，请稍后重试",
        });
      }
    }
  }

  /** 加载动态选项（hooks.loadOptions） */
  private async loadDynamicOptions(): Promise<void> {
    if (!this.hooks?.loadOptions) return;
    const data = this.collectData();

    for (const [fieldKey, loader] of Object.entries(this.hooks.loadOptions)) {
      try {
        const options = await loader(data);
        if (Array.isArray(options)) {
          this.setFieldOptions(fieldKey, options);
        }
      } catch (err) {
        console.error(`[FormEngine] loadOptions error for "${fieldKey}":`, err);
      }
    }
  }

  /** 销毁引擎，清理事件和 DOM */
  destroy(): void {
    if (this.handleInput) {
      this.formEl.removeEventListener("input", this.handleInput);
      this.handleInput = null;
    }
    if (this.handleChange) {
      this.formEl.removeEventListener("change", this.handleChange);
      this.handleChange = null;
    }
    if (this.handleClick) {
      this.formEl.removeEventListener("click", this.handleClick);
      this.handleClick = null;
    }
    this.formEl.innerHTML = "";
    this.tableManagers.clear();
    this.eventListeners.clear();
  }
}
