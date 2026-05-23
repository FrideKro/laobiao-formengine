"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FormEngine } from "@/lib/form-engine";
import { type SchemaValidationError, validateSchema } from "@/lib/form-engine/validate-schema";

interface FormPreviewProps {
  /** Schema JSON 字符串，传入后自动渲染表单 */
  schemaJson: string | null;
  /** 错误回调 */
  onError?: (error: string | null) => void;
  /** 表单数据变化回调 */
  onDataChange?: (data: string) => void;
  /** 字段点击回调 */
  onFieldClick?: (fieldKey: string) => void;
  /** 显示表单预览区，默认 true */
  showForm?: boolean;
  /** 显示数据输出区，默认 true */
  showData?: boolean;
  /** 额外的 CSS 类名 */
  className?: string;
}

export function FormPreview({
  schemaJson,
  onError,
  onDataChange,
  onFieldClick,
  showForm = true,
  showData = true,
  className,
}: FormPreviewProps) {
  const outputRef = useRef<HTMLTextAreaElement>(null);
  const engineRef = useRef<FormEngine | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<SchemaValidationError[]>([]);

  // 同步错误到父组件
  useEffect(() => {
    onError?.(error);
  }, [error, onError]);

  // callback ref：form 容器 div 挂载时初始化引擎
  const formContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (!node || formKey === 0) return;
      if (outputRef.current) {
        try {
          // 创建隐藏的 schema textarea
          const schemaEl = document.createElement("textarea");
          schemaEl.value = schemaJson || "";
          schemaEl.style.display = "none";
          document.body.appendChild(schemaEl);

          const engine = new FormEngine({
            schemaEl,
            formEl: node,
            outputEl: outputRef.current,
          });
          engine.init();
          engineRef.current = engine;
          setError(null);

          // 清理临时元素
          document.body.removeChild(schemaEl);
        } catch (e) {
          const msg = (e as Error).message || "未知错误";
          setError(`Schema 解析失败：${msg}`);
        }
      }
    },
    [formKey, schemaJson],
  );

  // 监听 schemaJson 变化，自动渲染
  useEffect(() => {
    if (schemaJson) {
      try {
        const parsed = JSON.parse(schemaJson);

        // 验证 Schema 结构
        const errors = validateSchema(parsed);
        if (errors.length > 0) {
          setValidationErrors(errors);
          setError(`Schema 结构验证失败（${errors.length} 个错误）`);
          setFormKey(0);
          return;
        }

        setValidationErrors([]);
        setError(null);
        setFormKey((k) => k + 1);
      } catch {
        setError("JSON 格式不正确");
        setValidationErrors([]);
      }
    } else {
      // 清空
      setFormKey(0);
      engineRef.current = null;
      setError(null);
      setValidationErrors([]);
    }
  }, [schemaJson]);

  // 监听输出变化
  useEffect(() => {
    const output = outputRef.current;
    if (!output) return;

    const observer = new MutationObserver(() => {
      onDataChange?.(output.value);
    });

    observer.observe(output, {
      attributes: true,
      attributeFilter: ["value"],
    });

    // 也监听 input 事件
    const handleInput = () => {
      onDataChange?.(output.value);
    };
    output.addEventListener("input", handleInput);

    return () => {
      observer.disconnect();
      output.removeEventListener("input", handleInput);
    };
  }, [onDataChange]);

  // 监听字段点击事件
  useEffect(() => {
    if (!onFieldClick || formKey === 0) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // 查找最近的带有 name 属性的元素
      const namedEl = target.closest?.("[name]") as HTMLElement;
      if (namedEl) {
        const fieldKey = namedEl.getAttribute("name");
        if (fieldKey) {
          onFieldClick(fieldKey);
          return;
        }
      }
      // 查找 radio/checkbox group
      const groupEl = target.closest?.(
        '[data-field-key][data-field-type="radio"], [data-field-key][data-field-type="checkbox"]',
      ) as HTMLElement;
      if (groupEl) {
        const fieldKey = groupEl.getAttribute("data-field-key");
        if (fieldKey) {
          onFieldClick(fieldKey);
        }
      }
    };

    // 使用事件委托，监听 form 容器的 click 事件
    const formContainer = document.querySelector(`[key="${formKey}"]`)?.parentElement;
    if (formContainer) {
      formContainer.addEventListener("click", handleClick);
      return () => formContainer.removeEventListener("click", handleClick);
    }
  }, [formKey, onFieldClick]);

  const formLoaded = formKey > 0;

  return (
    <div className={`flex flex-col h-full ${className ?? ""}`}>
      {/* 表单渲染区：按 showForm 控制可见性，始终在 DOM 中供 FormEngine 初始化 */}
      <div className={`flex flex-col min-h-0 ${showForm ? "flex-1" : "hidden"}`}>
        <div className="flex items-center gap-2 px-4 py-2.5 border-b bg-muted/50">
          <span className="w-2 h-2 rounded-full bg-sky-500" />
          <span className="text-sm font-semibold">表单预览</span>
        </div>
        {error ? (
          <div className="p-4">
            <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4">
              <p className="text-sm text-destructive font-medium mb-2">{error}</p>
              {validationErrors.length > 0 && (
                <ul className="text-xs text-destructive/80 space-y-1 mt-2">
                  {validationErrors.map((err) => (
                    <li key={err.path} className="flex items-start gap-1">
                      <span className="shrink-0">•</span>
                      <span>
                        <code className="text-[10px] bg-destructive/10 px-1 py-0.5 rounded">
                          {err.path}
                        </code>{" "}
                        {err.message}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : !formLoaded ? (
          <div className="p-4 sm:p-6">
            <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
              <p className="text-sm font-medium">请先输入 Schema</p>
              <p className="text-xs mt-1">在左侧输入 JSON 后点击「应用」</p>
            </div>
          </div>
        ) : (
          <div
            key={formKey}
            className="p-4 sm:p-6 overflow-auto flex-1 min-h-0"
            ref={formContainerRef}
          />
        )}
      </div>

      {/* 数据输出区：按 showData 控制可见性，始终渲染 textarea 供 FormEngine 写入 */}
      <div className={`flex flex-col min-h-0 ${showData ? "flex-1" : "hidden"}`}>
        <div className="flex items-center gap-2 px-4 py-2.5 border-b bg-muted/50">
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          <span className="text-sm font-semibold">表单数据</span>
        </div>
        <textarea
          ref={outputRef}
          readOnly
          className="w-full flex-1 min-h-0 p-4 text-xs font-mono leading-relaxed bg-background text-foreground resize-none outline-none cursor-default"
          placeholder="填写表单后数据将实时显示..."
          spellCheck={false}
        />
      </div>
    </div>
  );
}
