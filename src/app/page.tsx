"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FormEngine, type Schema } from "@/lib/form-engine";
import "./form-engine.css";

// ============================================================
// Demo Schema - 物业清洁服务合同录入
// ============================================================
const DEMO_SCHEMA: Schema = {
	docType: "contract",
	docTitle: "物业清洁服务合同录入",

	sections: [
		// ── 一、合同基本信息 ──
		{
			key: "basicInfo",
			title: "合同基本信息",
			layout: 4,
			fields: [
				{
					key: "projectName",
					type: "string",
					label: "项目名称",
					placeholder: "请输入项目名称",
					required: true,
					layout: 2,
				},
				{
					key: "signDate",
					type: "date",
					label: "签约日期",
					required: true,
					layout: 1,
					defaultValue: "2026-05-13",
				},
				{
					key: "contractNo",
					type: "string",
					label: "合同编号",
					placeholder: "系统自动生成",
					required: true,
					layout: 1,
					readonly: true,
					defaultValue: "HT-2026-00158",
				},
				{
					key: "shopName",
					type: "string",
					label: "店铺名称",
					placeholder: "请输入店铺名称",
					required: true,
					layout: 2,
				},
				{
					key: "shopAddress",
					type: "string",
					label: "店铺地址",
					placeholder: "请输入店铺详细地址",
					required: true,
					layout: 2,
				},
				{
					key: "partyAPhone",
					type: "string",
					label: "甲方联系电话",
					placeholder: "请输入联系电话",
					required: true,
					layout: 1,
				},
				{
					key: "partyBPhone",
					type: "string",
					label: "乙方联系电话",
					placeholder: "请输入联系电话",
					required: true,
					layout: 1,
				},
			],
		},

		// ── 二、甲方信息 ──
		{
			key: "partyA",
			title: "甲方信息",
			layout: 3,
			fields: [
				{
					key: "partyAName",
					type: "string",
					label: "甲方名称",
					placeholder: "请输入甲方公司全称",
					required: true,
					layout: 1,
				},
				{
					key: "partyAAddress",
					type: "string",
					label: "甲方单位地址",
					placeholder: "请输入地址",
					required: true,
					layout: 1,
				},
				{
					key: "partyAContact",
					type: "string",
					label: "甲方联系人",
					placeholder: "请输入联系人",
					required: true,
					layout: 1,
				},
				{
					key: "partyALegalRep",
					type: "string",
					label: "甲方法定代表人",
					placeholder: "请输入法定代表人",
					required: true,
					layout: 1,
				},
				{
					key: "partyASignRep",
					type: "string",
					label: "甲方签字代表",
					placeholder: "请输入签字代表",
					required: true,
					layout: 1,
				},
				{
					key: "partyATaxRate",
					type: "number",
					label: "增值税税率 (%)",
					placeholder: "如 6",
					required: true,
					layout: 1,
					min: 0,
					max: 100,
					precision: 1,
					defaultValue: 6,
				},
			],
		},

		// ── 三、乙方信息 ──
		{
			key: "partyB",
			title: "乙方信息",
			layout: 3,
			fields: [
				{
					key: "partyBName",
					type: "string",
					label: "乙方名称",
					placeholder: "请输入乙方公司全称（试填：深圳市绿洁物业服务有限公司）",
					required: true,
					layout: 1,
				},
				{
					key: "partyBAddress",
					type: "string",
					label: "乙方单位地址",
					placeholder: "请输入地址",
					required: true,
					layout: 1,
				},
				{
					key: "partyBContact",
					type: "string",
					label: "乙方联系人",
					placeholder: "请输入联系人",
					required: true,
					layout: 1,
				},
				{
					key: "partyBLegalRep",
					type: "string",
					label: "乙方法定代表人",
					placeholder: "请输入法定代表人",
					required: true,
					layout: 1,
				},
				{
					key: "partyBSignRep",
					type: "string",
					label: "乙方签字代表",
					placeholder: "请输入签字代表",
					required: true,
					layout: 1,
				},
				{
					key: "partyBBankName",
					type: "string",
					label: "乙方开户银行名称",
					placeholder: "请输入开户行",
					required: true,
					layout: 1,
				},
				{
					key: "partyBBankAccount",
					type: "string",
					label: "乙方开户银行账号",
					placeholder: "请输入银行账号",
					required: true,
					layout: 3,
				},
			],
		},

		// ── 四、合同金额（字段间关联）──
		{
			key: "contractAmount",
			title: "合同金额",
			layout: 3,
			fields: [
				{
					key: "totalAmountWithTax",
					type: "number",
					label: "合同总金额（含税）/月（元）",
					placeholder: "请输入含税总额",
					required: true,
					layout: 1,
					min: 0,
					precision: 2,
				},
				{
					key: "amountWithoutTax",
					type: "number",
					label: "不含税金额/月（元）",
					placeholder: "自动计算",
					required: true,
					layout: 1,
					min: 0,
					precision: 2,
					readonly: true,
					computedFrom: "totalAmountWithTax / (1 + partyATaxRate / 100)",
				},
				{
					key: "taxAmount",
					type: "number",
					label: "增值税额/月（元）",
					placeholder: "自动计算",
					required: true,
					layout: 1,
					min: 0,
					precision: 2,
					readonly: true,
					computedFrom: "totalAmountWithTax - amountWithoutTax",
				},
				{
					key: "unitPrice",
					type: "number",
					label: "人均单价（元/月）",
					placeholder: "0.00",
					required: true,
					layout: 1,
					min: 0,
					precision: 2,
				},
				{
					key: "terminationPenalty",
					type: "number",
					label: "单方终止赔偿（一个月服务费）",
					placeholder: "0.00",
					required: true,
					layout: 1,
					min: 0,
					precision: 2,
				},
				{
					key: "garbageFeeLower",
					type: "number",
					label: "乙方支付回收垃圾费用（元）",
					placeholder: "0.00",
					layout: 1,
					min: 0,
					precision: 2,
				},
			],
		},

		// ── 五、合同期限 ──
		{
			key: "contractPeriod",
			title: "合同期限",
			layout: 4,
			fields: [
				{
					key: "startDate",
					type: "date",
					label: "合同起始日期",
					required: true,
					layout: 1,
					defaultValue: "2026-06-01",
				},
				{
					key: "endDate",
					type: "date",
					label: "合同结束日期",
					required: true,
					layout: 1,
					defaultValue: "2027-05-31",
					validAfter: "startDate",
				},
				{
					key: "trialStartDate",
					type: "date",
					label: "试用起始日期",
					required: true,
					layout: 1,
					defaultValue: "2026-06-01",
					validAfter: "startDate",
				},
				{
					key: "trialEndDate",
					type: "date",
					label: "试用结束日期",
					required: true,
					layout: 1,
					defaultValue: "2026-06-30",
					validAfter: "trialStartDate",
					validBefore: "endDate",
				},
			],
		},

		// ── 六、人员配置 ──
		{
			key: "staffing",
			title: "人员配置",
			layout: 4,
			fields: [
				{
					key: "totalStaff",
					type: "number",
					label: "乙方派驻员工总数",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
				{
					key: "cleanerCount",
					type: "number",
					label: "清洁工人数",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
				{
					key: "supervisorCount",
					type: "number",
					label: "清洁主管人数",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
				{
					key: "managerCount",
					type: "number",
					label: "项目经理人数",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
				{
					key: "dailyOnDuty",
					type: "number",
					label: "每日实际在岗人数",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
				{
					key: "holidayStaff",
					type: "number",
					label: "节假日大促期间人数",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
				{
					key: "totalContractStaff",
					type: "number",
					label: "合同总人数",
					placeholder: "自动计算",
					layout: 1,
					readonly: true,
					defaultValue: 0,
				},
			],
		},

		// ── 七、服务要求 ──
		{
			key: "serviceReq",
			title: "清运服务要求",
			layout: 3,
			fields: [
				{
					key: "disposalMethod",
					type: "select",
					label: "指定清运方式",
					required: true,
					layout: 1,
					options: [
						{ label: "自行清运", value: "self" },
						{ label: "政府指定中转站", value: "government" },
						{ label: "第三方清运", value: "thirdParty" },
						{ label: "混合方式", value: "mixed" },
					],
				},
				{
					key: "shopDisposalFreq",
					type: "number",
					label: "门店指定地点清运（次/天）",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
				{
					key: "govDisposalFreq",
					type: "number",
					label: "政府指定中转站清运（次/天）",
					placeholder: "0",
					required: true,
					layout: 1,
					min: 0,
					defaultValue: 0,
				},
			],
		},

		// ── 八、月度费用明细 ──
		{
			key: "monthlyDetails",
			title: "月度费用明细",
			type: "table",
			maxRows: 30,
			minRows: 1,
			columns: [
				{
					key: "feeType",
					type: "select",
					label: "费用类型",
					required: true,
					width: "140px",
					options: [
						{ label: "人工费", value: "labor" },
						{ label: "物料费", value: "material" },
						{ label: "垃圾清运费", value: "disposal" },
						{ label: "设备折旧", value: "equipment" },
						{ label: "管理费", value: "management" },
						{ label: "其他", value: "other" },
					],
				},
				{
					key: "feeItem",
					type: "string",
					label: "费用项目",
					required: true,
					width: "140px",
					placeholder: "如：日常保洁人工费",
				},
				{
					key: "unitPrice",
					type: "number",
					label: "单价（元）",
					required: true,
					width: "100px",
					min: 0,
					precision: 2,
					placeholder: "0.00",
				},
				{
					key: "quantity",
					type: "number",
					label: "数量",
					width: "70px",
					min: 0,
					defaultValue: 1,
				},
				{
					key: "subtotal",
					type: "number",
					label: "小计（元）",
					width: "110px",
					min: 0,
					precision: 2,
					placeholder: "0.00",
				},
				{
					key: "remark",
					type: "string",
					label: "备注",
					width: "auto",
					placeholder: "选填",
				},
			],
			summary: {
				totalMonthly: { label: "月度合计", sum: "subtotal", precision: 2 },
			},
		},

		// ── 九、附件与备注 ──
		{
			key: "attachments",
			title: "附件与备注",
			layout: 1,
			fields: [
				{
					key: "contractFile",
					type: "file",
					label: "合同扫描件",
					layout: 1,
					accept: ".pdf,.jpg,.png,.doc,.docx",
					maxFiles: 10,
				},
				{
					key: "remark",
					type: "textarea",
					label: "备注说明",
					layout: 1,
					placeholder: "其他需要补充说明的内容（选填）",
					maxLength: 1000,
				},
				{
					type: "divider",
					key: "divider1",
					layout: 1,
				},
				{
					type: "description",
					key: "desc1",
					layout: 1,
					description:
						"请确认以上信息准确无误后提交。合同录入将进入法务审核 → 财务审核 → 总经理审批流程。如有疑问请联系合同管理部（分机 8003）。",
				},
			],
		},
	],

	// ── 计算规则 ──
	calculations: [
		{
			key: "totalMonthlyAmount",
			label: "月度费用合计",
			type: "number",
			compute: "SUM(monthlyDetails.subtotal)",
			precision: 2,
		},
		{
			key: "upperTotalWithTax",
			label: "合同总金额（含税）大写",
			type: "string",
			compute: "UPPER_YUAN(totalAmountWithTax)",
		},
		{
			key: "upperAmountWithoutTax",
			label: "不含税金额大写",
			type: "string",
			compute: "UPPER_YUAN(amountWithoutTax)",
		},
		{
			key: "upperTaxAmount",
			label: "增值税额大写",
			type: "string",
			compute: "UPPER_YUAN(taxAmount)",
		},
		{
			key: "upperGarbageFee",
			label: "垃圾回收费用大写",
			type: "string",
			compute: "UPPER_YUAN(garbageFeeLower)",
		},
	],
};

// ============================================================
// Page Component
// ============================================================
export default function HomePage() {
	const schemaRef = useRef<HTMLTextAreaElement>(null);
	const formRef = useRef<HTMLDivElement>(null);
	const outputRef = useRef<HTMLTextAreaElement>(null);
	const engineRef = useRef<FormEngine | null>(null);
	const [validationErrors, setValidationErrors] = useState<
		{ field: string; label: string; message: string }[]
	>([]);
	const [submitToast, setSubmitToast] = useState<string | null>(null);

	// 初始化引擎（含 Hooks 演示）
	useEffect(() => {
		if (schemaRef.current && formRef.current && outputRef.current) {
			const engine = new FormEngine({
				schemaEl: schemaRef.current,
				formEl: formRef.current,
				outputEl: outputRef.current,
				hooks: {
					// ── Demo 1: 人员配置联动 ──
					// 当清洁工/主管/项目经理人数变化时，自动计算合同总人数
					onChange: {
						cleanerCount: (value, _formData, ctx) => {
							const total =
								(Number(ctx.getFieldValue("cleanerCount")) || 0) +
								(Number(ctx.getFieldValue("supervisorCount")) || 0) +
								(Number(ctx.getFieldValue("managerCount")) || 0);
							ctx.setFieldValue("totalContractStaff", total);
						},
						supervisorCount: (value, _formData, ctx) => {
							const total =
								(Number(ctx.getFieldValue("cleanerCount")) || 0) +
								(Number(ctx.getFieldValue("supervisorCount")) || 0) +
								(Number(ctx.getFieldValue("managerCount")) || 0);
							ctx.setFieldValue("totalContractStaff", total);
						},
						managerCount: (value, _formData, ctx) => {
							const total =
								(Number(ctx.getFieldValue("cleanerCount")) || 0) +
								(Number(ctx.getFieldValue("supervisorCount")) || 0) +
								(Number(ctx.getFieldValue("managerCount")) || 0);
							ctx.setFieldValue("totalContractStaff", total);
						},
						// ── Demo 2: 供应商联动（模拟 API 调用）──
						// 选择乙方后，模拟从 API 获取乙方信息并自动填充
						partyBName: async (value, _formData, ctx) => {
							if (!value) return;
							// 模拟 API 延迟
							await new Promise((r) => setTimeout(r, 300));
							// 模拟从 API 返回的数据
							const mockSupplierDb: Record<string, Record<string, string>> = {
								深圳市绿洁物业服务有限公司: {
									address: "深圳市南山区科技园南区深南大道9966号威盛科技大厦",
									legalRep: "张建国",
									signRep: "李明华",
									bankName: "中国工商银行深圳科技园支行",
									bankAccount: "4000023609200123456",
								},
								广州净美保洁服务有限公司: {
									address: "广州市天河区天河路385号太古汇",
									legalRep: "王秀兰",
									signRep: "陈志强",
									bankName: "中国建设银行广州天河支行",
									bankAccount: "4400123456789012345",
								},
							};
							const info = mockSupplierDb[value];
							if (info) {
								ctx.setFieldValue("partyBAddress", info.address);
								ctx.setFieldValue("partyBLegalRep", info.legalRep);
								ctx.setFieldValue("partyBSignRep", info.signRep);
								ctx.setFieldValue("partyBBankName", info.bankName);
								ctx.setFieldValue("partyBBankAccount", info.bankAccount);
							}
						},
					},
					// ── Demo 3: 自定义校验 ──
					validate: {
						totalAmountWithTax: (value, _formData) => {
							if (Number(value) > 1000000) {
								return "月度含税总额超过100万元，需走特殊审批流程";
							}
							return null;
						},
						endDate: (value, formData) => {
							if (value && formData.startDate) {
								const start = new Date(formData.startDate);
								const end = new Date(value);
								const months =
									(end.getFullYear() - start.getFullYear()) * 12 +
									(end.getMonth() - start.getMonth());
								if (months > 36) {
									return "合同期限超过3年，需董事会审批";
								}
							}
							return null;
						},
					},
					// ── Demo 4: 提交前钩子 ──
					beforeSubmit: async (formData) => {
						// 模拟异步校验（如调用后端接口检查合同编号唯一性）
						await new Promise((r) => setTimeout(r, 200));
						if (formData.totalAmountWithTax > 500000) {
							console.log("[beforeSubmit] 大额合同，已记录审批日志");
						}
						return null; // 返回 null 表示允许提交
					},
				},
			});
			engine.init();
			engineRef.current = engine;

			return () => {
				engine.destroy();
			};
		}
	}, []);

	// 提交校验（使用异步校验，支持 hooks.beforeSubmit）
	const handleSubmit = useCallback(async () => {
		if (!engineRef.current) return;
		const result = await engineRef.current.asyncValidate();
		setValidationErrors(result.errors);
		if (result.valid) {
			setSubmitToast("校验通过（含 Hooks 校验），表单数据已就绪！");
			setTimeout(() => setSubmitToast(null), 3000);
		} else {
			setSubmitToast(null);
		}
	}, []);

	// 重置表单
	const handleReset = useCallback(() => {
		if (schemaRef.current && engineRef.current) {
			engineRef.current.loadSchema(DEMO_SCHEMA);
			setValidationErrors([]);
			setSubmitToast(null);
		}
	}, []);

	// 格式化 Schema
	const handleFormat = useCallback(() => {
		if (engineRef.current) {
			engineRef.current.formatSchema();
		}
	}, []);

	// 复制输出
	const handleCopy = useCallback(async () => {
		if (outputRef.current) {
			await navigator.clipboard.writeText(outputRef.current.value);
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
							>
								<polyline points="1 4 1 10 7 10" />
								<path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
							</svg>
							重置
						</button>
						<button
							onClick={handleSubmit}
							className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-primary-foreground bg-primary rounded-md hover:bg-primary/90 transition-colors"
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
							>
								<polyline points="20 6 9 17 4 12" />
							</svg>
							提交校验
						</button>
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
						{/* Schema Panel */}
						<div className="rounded-xl border bg-card shadow-sm overflow-hidden">
							<div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/50">
								<div className="flex items-center gap-2">
									<span className="w-2 h-2 rounded-full bg-emerald-500" />
									<span className="text-sm font-semibold">Schema 定义</span>
								</div>
								<button
									onClick={handleFormat}
									className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-accent"
									title="格式化 JSON"
								>
									格式化
								</button>
							</div>
							<textarea
								ref={schemaRef}
								id="schema"
								className="w-full h-[320px] sm:h-[400px] p-3 text-xs font-mono leading-relaxed bg-background text-foreground resize-none outline-none"
								defaultValue={JSON.stringify(DEMO_SCHEMA, null, 2)}
								spellCheck={false}
							/>
						</div>

						{/* Output Panel */}
						<div className="rounded-xl border bg-card shadow-sm overflow-hidden">
							<div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/50">
								<div className="flex items-center gap-2">
									<span className="w-2 h-2 rounded-full bg-amber-500" />
									<span className="text-sm font-semibold">表单数据输出</span>
								</div>
								<button
									onClick={handleCopy}
									className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-accent"
									title="复制 JSON"
								>
									复制
								</button>
							</div>
							<textarea
								ref={outputRef}
								id="formdata"
								readOnly
								className="w-full h-[260px] sm:h-[300px] p-3 text-xs font-mono leading-relaxed bg-background text-foreground resize-none outline-none cursor-default"
								placeholder="填写表单后数据将实时显示在此..."
								spellCheck={false}
							/>
						</div>

						{/* Validation Errors */}
						{validationErrors.length > 0 && (
							<div className="rounded-xl border border-destructive/50 bg-destructive/5 shadow-sm overflow-hidden">
								<div className="flex items-center gap-2 px-4 py-2.5 border-b border-destructive/20">
									<svg
										width="16"
										height="16"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
										className="text-destructive"
									>
										<circle cx="12" cy="12" r="10" />
										<line x1="12" y1="8" x2="12" y2="12" />
										<line x1="12" y1="16" x2="12.01" y2="16" />
									</svg>
									<span className="text-sm font-semibold text-destructive">
										校验未通过 ({validationErrors.length} 项)
									</span>
								</div>
								<div className="max-h-48 overflow-y-auto p-3 space-y-1.5">
									{validationErrors.map((err, i) => (
										<div
											key={i}
											className="text-xs text-destructive/90 flex items-start gap-1.5"
										>
											<span className="mt-0.5 shrink-0">•</span>
											<span>
												<span className="font-medium">{err.label}</span>
												{" — "}
												{err.message}
											</span>
										</div>
									))}
								</div>
							</div>
						)}
					</aside>

					{/* Right Panel - Dynamic Form */}
					<section className="lg:col-span-8 xl:col-span-9">
						<div className="rounded-xl border bg-card shadow-sm overflow-hidden">
							<div className="flex items-center gap-2 px-4 py-2.5 border-b bg-muted/50">
								<span className="w-2 h-2 rounded-full bg-sky-500" />
								<span className="text-sm font-semibold">表单预览</span>
								<span className="text-xs text-muted-foreground ml-auto">
									实时编辑 · 自动采集
								</span>
							</div>
							<div className="p-4 sm:p-6" id="form-container" ref={formRef}>
								{/* FormEngine will render here */}
							</div>
						</div>
					</section>
				</div>
			</main>

			{/* Footer */}
			<footer className="border-t bg-background">
				<div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between text-xs text-muted-foreground">
					<span>OA 动态表单引擎 · 纯 JavaScript 实现</span>
					<span>Schema → Form → JSON 实时双向联动</span>
				</div>
			</footer>
		</div>
	);
}
