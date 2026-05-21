import type { Schema } from "@/lib/form-engine";

export interface SchemaTemplate {
  id: string;
  name: string;
  description: string;
  schema: Schema;
}

export const schemaTemplates: SchemaTemplate[] = [
  {
    id: "leave_request",
    name: "请假申请表",
    description: "员工请假申请，包含请假类型、时间、事由等",
    schema: {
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
            { key: "department", type: "string", label: "部门" },
            {
              key: "leave_type",
              type: "select",
              label: "请假类型",
              required: true,
              options: [
                { label: "年假", value: "annual" },
                { label: "事假", value: "personal" },
                { label: "病假", value: "sick" },
                { label: "婚假", value: "marriage" },
                { label: "产假", value: "maternity" },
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
            { key: "reason", type: "textarea", label: "请假事由" },
          ],
        },
      ],
    },
  },
  {
    id: "expense_report",
    name: "费用报销单",
    description: "员工费用报销，包含费用明细、金额汇总",
    schema: {
      docType: "expense_report",
      docTitle: "费用报销单",
      sections: [
        {
          key: "applicant_info",
          title: "申请人信息",
          layout: 2,
          fields: [
            {
              key: "applicant",
              type: "string",
              label: "申请人",
              required: true,
            },
            { key: "department", type: "string", label: "部门" },
            {
              key: "apply_date",
              type: "date",
              label: "申请日期",
              required: true,
            },
          ],
        },
        {
          key: "expenses",
          title: "费用明细",
          type: "table",
          columns: [
            { key: "date", type: "date", label: "日期", required: true },
            {
              key: "category",
              type: "select",
              label: "费用类别",
              options: [
                { label: "交通费", value: "transport" },
                { label: "餐饮费", value: "meal" },
                { label: "住宿费", value: "hotel" },
                { label: "办公用品", value: "office" },
              ],
            },
            { key: "description", type: "string", label: "说明" },
            {
              key: "amount",
              type: "number",
              label: "金额",
              required: true,
              min: 0,
              precision: 2,
            },
          ],
          summary: {
            total: { label: "合计", sum: "amount", precision: 2 },
          },
        },
        {
          key: "total_section",
          title: "报销汇总",
          layout: 2,
          fields: [
            {
              key: "total_amount",
              type: "number",
              label: "总金额",
              readonly: true,
            },
            { key: "remark", type: "textarea", label: "备注" },
          ],
        },
      ],
    },
  },
  {
    id: "purchase_request",
    name: "采购申请单",
    description: "办公用品或设备采购申请",
    schema: {
      docType: "purchase_request",
      docTitle: "采购申请单",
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
            { key: "department", type: "string", label: "部门" },
            {
              key: "apply_date",
              type: "date",
              label: "申请日期",
              required: true,
            },
            {
              key: "urgency",
              type: "radio",
              label: "紧急程度",
              options: [
                { label: "普通", value: "normal" },
                { label: "紧急", value: "urgent" },
                { label: "特急", value: "very_urgent" },
              ],
            },
          ],
        },
        {
          key: "items",
          title: "采购明细",
          type: "table",
          columns: [
            { key: "name", type: "string", label: "物品名称", required: true },
            { key: "spec", type: "string", label: "规格型号" },
            { key: "unit", type: "string", label: "单位" },
            {
              key: "quantity",
              type: "number",
              label: "数量",
              required: true,
              min: 1,
            },
            {
              key: "unit_price",
              type: "number",
              label: "单价",
              min: 0,
              precision: 2,
            },
            { key: "purpose", type: "string", label: "用途说明" },
          ],
        },
        {
          key: "approval",
          title: "审批信息",
          layout: 2,
          fields: [
            {
              key: "total_budget",
              type: "number",
              label: "预算总额",
              min: 0,
              precision: 2,
            },
            { key: "remark", type: "textarea", label: "备注" },
          ],
        },
      ],
    },
  },
  {
    id: "contact_form",
    name: "联系表单",
    description: "简单的联系/反馈表单",
    schema: {
      docType: "contact_form",
      docTitle: "联系表单",
      sections: [
        {
          key: "contact",
          title: "联系信息",
          layout: 2,
          fields: [
            { key: "name", type: "string", label: "姓名", required: true },
            { key: "email", type: "string", label: "邮箱", required: true },
            { key: "phone", type: "string", label: "电话" },
            {
              key: "subject",
              type: "select",
              label: "主题",
              required: true,
              options: [
                { label: "咨询", value: "inquiry" },
                { label: "建议", value: "suggestion" },
                { label: "投诉", value: "complaint" },
                { label: "其他", value: "other" },
              ],
            },
          ],
        },
        {
          key: "message",
          title: "详细内容",
          fields: [
            { key: "content", type: "textarea", label: "内容", required: true },
            {
              key: "attachments",
              type: "file",
              label: "附件",
              accept: ".pdf,.doc,.docx,.jpg,.png",
              maxFiles: 3,
            },
          ],
        },
      ],
    },
  },
  {
    id: "survey",
    name: "调查问卷",
    description: "简单的满意度调查问卷",
    schema: {
      docType: "survey",
      docTitle: "满意度调查",
      sections: [
        {
          key: "basic",
          title: "基本信息",
          layout: 2,
          fields: [
            { key: "name", type: "string", label: "姓名" },
            { key: "department", type: "string", label: "部门" },
          ],
        },
        {
          key: "questions",
          title: "调查问题",
          fields: [
            {
              key: "satisfaction",
              type: "radio",
              label: "整体满意度",
              required: true,
              options: [
                { label: "非常满意", value: "5" },
                { label: "满意", value: "4" },
                { label: "一般", value: "3" },
                { label: "不满意", value: "2" },
                { label: "非常不满意", value: "1" },
              ],
            },
            {
              key: "improvements",
              type: "checkbox",
              label: "希望改进的方面",
              options: [
                { label: "工作环境", value: "environment" },
                { label: "薪资福利", value: "salary" },
                { label: "培训发展", value: "training" },
                { label: "团队氛围", value: "team" },
                { label: "管理制度", value: "management" },
              ],
            },
            { key: "suggestions", type: "textarea", label: "其他建议" },
          ],
        },
      ],
    },
  },
];
