export interface SchemaValidationError {
  path: string;
  message: string;
}

const VALID_FIELD_TYPES = new Set([
  "string",
  "number",
  "boolean",
  "date",
  "datetime",
  "textarea",
  "select",
  "radio",
  "checkbox",
  "file",
  "object",
  "divider",
  "description",
]);

export function validateSchema(schema: unknown): SchemaValidationError[] {
  const errors: SchemaValidationError[] = [];

  if (!schema || typeof schema !== "object") {
    errors.push({ path: "$", message: "Schema 必须是一个对象" });
    return errors;
  }

  const s = schema as Record<string, unknown>;

  // sections 是必须的
  if (!Array.isArray(s.sections)) {
    errors.push({ path: "$.sections", message: "sections 必须是数组" });
    return errors;
  }

  // 验证每个 section
  for (let i = 0; i < s.sections.length; i++) {
    validateSection(s.sections[i], `$.sections[${i}]`, errors);
  }

  return errors;
}

function validateSection(section: unknown, path: string, errors: SchemaValidationError[]): void {
  if (!section || typeof section !== "object") {
    errors.push({ path, message: "Section 必须是对象" });
    return;
  }

  const sec = section as Record<string, unknown>;

  // key 是必须的
  if (typeof sec.key !== "string" || sec.key.trim() === "") {
    errors.push({ path: `${path}.key`, message: "key 必须是非空字符串" });
  }

  // title 是必须的
  if (typeof sec.title !== "string" || sec.title.trim() === "") {
    errors.push({
      path: `${path}.title`,
      message: "title 必须是非空字符串",
    });
  }

  // 检查 section 类型
  const isTable = sec.type === "table";

  if (isTable) {
    // 表格 section 必须有 columns
    if (!Array.isArray(sec.columns)) {
      errors.push({
        path: `${path}.columns`,
        message: "表格 section 必须有 columns 数组",
      });
    } else {
      for (let i = 0; i < sec.columns.length; i++) {
        validateColumn(sec.columns[i], `${path}.columns[${i}]`, errors);
      }
    }
  } else {
    // 普通 section 必须有 fields
    if (!Array.isArray(sec.fields)) {
      errors.push({
        path: `${path}.fields`,
        message: "普通 section 必须有 fields 数组",
      });
    } else {
      for (let i = 0; i < sec.fields.length; i++) {
        validateField(sec.fields[i], `${path}.fields[${i}]`, errors);
      }
    }
  }
}

function validateField(field: unknown, path: string, errors: SchemaValidationError[]): void {
  if (!field || typeof field !== "object") {
    errors.push({ path, message: "Field 必须是对象" });
    return;
  }

  const f = field as Record<string, unknown>;

  // key 是必须的
  if (typeof f.key !== "string" || f.key.trim() === "") {
    errors.push({ path: `${path}.key`, message: "key 必须是非空字符串" });
  }

  // type 是必须的
  if (typeof f.type !== "string") {
    errors.push({ path: `${path}.type`, message: "type 必须是字符串" });
  } else if (!VALID_FIELD_TYPES.has(f.type)) {
    errors.push({
      path: `${path}.type`,
      message: `type "${f.type}" 不是有效的字段类型，有效类型：${Array.from(VALID_FIELD_TYPES).join(", ")}`,
    });
  }

  // select/radio/checkbox 必须有 options
  if (["select", "radio", "checkbox"].includes(f.type as string)) {
    if (!Array.isArray(f.options) || f.options.length === 0) {
      errors.push({
        path: `${path}.options`,
        message: `${f.type} 类型必须有 options 数组`,
      });
    }
  }

  // object 类型必须有 children
  if (f.type === "object" && !Array.isArray(f.children)) {
    errors.push({
      path: `${path}.children`,
      message: "object 类型必须有 children 数组",
    });
  }

  // 递归验证 children
  if (Array.isArray(f.children)) {
    for (let i = 0; i < f.children.length; i++) {
      validateField(f.children[i], `${path}.children[${i}]`, errors);
    }
  }
}

function validateColumn(column: unknown, path: string, errors: SchemaValidationError[]): void {
  if (!column || typeof column !== "object") {
    errors.push({ path, message: "Column 必须是对象" });
    return;
  }

  const c = column as Record<string, unknown>;

  // key 是必须的
  if (typeof c.key !== "string" || c.key.trim() === "") {
    errors.push({ path: `${path}.key`, message: "key 必须是非空字符串" });
  }

  // type 是必须的
  if (typeof c.type !== "string") {
    errors.push({ path: `${path}.type`, message: "type 必须是字符串" });
  } else if (!VALID_FIELD_TYPES.has(c.type)) {
    errors.push({
      path: `${path}.type`,
      message: `type "${c.type}" 不是有效的字段类型`,
    });
  }

  // label 是必须的
  if (typeof c.label !== "string" || c.label.trim() === "") {
    errors.push({
      path: `${path}.label`,
      message: "label 必须是非空字符串",
    });
  }
}
