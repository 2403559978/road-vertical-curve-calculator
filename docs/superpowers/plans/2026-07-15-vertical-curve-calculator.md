# 道路竖曲线计算器 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个支持凸/凹竖曲线、正算、反算半径、逐点高程、图形、Excel 和打印计算书的单页网站。

**Architecture:** Next.js App Router 负责静态页面与资源，交互集中在叶子级 Client Component。所有公式位于无副作用 TypeScript 模块，UI、图形和导出只消费经过验证的计算结果，不复制公式。

**Tech Stack:** Next.js 16、React 19、TypeScript、CSS tokens、Vitest、Testing Library、ExcelJS、Lucide React。

## Global Constraints

- 核心数值必须来自确定性纯函数，AI 不参与计算。
- 统一公式必须同时处理凸形与凹形竖曲线。
- 内置 3-10、3-11 黄金样例并以教材与 Excel 数据校验。
- 页面必须在 375、768、1024、1440 px 宽度可用，打印版隐藏交互控件。
- 首版无登录、数据库、支付、AI、后台和服务端计算 API。

---

### Task 1: 项目骨架与测试入口

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- Create: `src/lib/vertical-curve.test.ts`

**Interfaces:**
- Produces: `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm build` 可执行入口。

- [ ] **Step 1: 生成 Next.js TypeScript App Router 基础项目并加入 Vitest、Testing Library、ExcelJS、Lucide。**
- [ ] **Step 2: 在 `vertical-curve.test.ts` 写入 3-10 正算测试，引用尚不存在的 `calculateVerticalCurve`。**
- [ ] **Step 3: 运行 `pnpm test --run src/lib/vertical-curve.test.ts`，预期因模块或函数不存在而失败。**
- [ ] **Step 4: 提交仅含骨架、测试配置和失败测试的变更。**

### Task 2: 计算引擎与黄金样例

**Files:**
- Create: `src/lib/vertical-curve.ts`
- Modify: `src/lib/vertical-curve.test.ts`

**Interfaces:**
- Produces: `parseStation(text: string): number`, `formatStation(station: number): string`, `calculateVerticalCurve(input: VerticalCurveInput): VerticalCurveResult`, `solveRadiusRange(input: RadiusConstraintInput): RadiusRangeResult`。
- `VerticalCurveInput` 包含 `radius`, `gradeInPercent`, `gradeOutPercent`, `pviStation`, `pviElevation`, `stations`。
- `VerticalCurveResult` 包含 `curveType`, `deltaGradePercent`, `length`, `tangent`, `externalOffset`, `pvc`, `pvi`, `evc`, `points`, `formulaVersion`。

- [ ] **Step 1: 以最小实现通过 3-10 测试，公式为 `H₀ + g₁x + Δg·x²/(2L)`。**
- [ ] **Step 2: 添加 3-11、桩号解析/格式化、凸曲线符号、端点闭合测试并确认新增测试先失败。**
- [ ] **Step 3: 实现类型、校验、逐点切线高程和改正值，使正算测试全部通过。**
- [ ] **Step 4: 添加 3-11 中点约束反算测试：允许半径 1500–2000 m、推荐 1800 m，并确认先失败。**
- [ ] **Step 5: 实现 `solveRadiusRange` 及方向冲突、区间倒置、零坡差错误，使全部测试通过。**
- [ ] **Step 6: 运行 `pnpm test --run src/lib/vertical-curve.test.ts`，预期 0 失败。**

### Task 3: A 方案双栏工作台

**Files:**
- Create: `src/components/vertical-curve-workbench.tsx`
- Create: `src/components/vertical-curve-chart.tsx`
- Create: `src/components/vertical-curve-workbench.test.tsx`
- Modify: `src/app/page.tsx`, `src/app/globals.css`

**Interfaces:**
- Consumes: Task 2 的四个公共函数和结果类型。
- Produces: 正算/反算模式切换、3-10/3-11 示例按钮、表单、摘要、图形、步骤、明细表。

- [ ] **Step 1: 写组件测试，要求加载 3-11 后出现 R=1800、K1+484.00 和 429.571；确认测试因组件不存在而失败。**
- [ ] **Step 2: 实现语义化表单与模式切换，只在工作台组件使用 `use client`。**
- [ ] **Step 3: 实现 SVG 纵断面图，精确包含 PVC/PVI/EVC，曲线与切线使用颜色加线型双重编码。**
- [ ] **Step 4: 实现结果摘要、公式代入步骤、逐点表格与字段级中文错误。**
- [ ] **Step 5: 应用浅色道路测设设计系统、桌面双栏和移动单列布局，确保控件高度至少 44 px。**
- [ ] **Step 6: 运行 `pnpm test --run src/components/vertical-curve-workbench.test.tsx`，预期 0 失败。**

### Task 4: Excel 与打印计算书

**Files:**
- Create: `src/lib/export-workbook.ts`
- Create: `src/lib/export-workbook.test.ts`
- Modify: `src/components/vertical-curve-workbench.tsx`, `src/app/globals.css`

**Interfaces:**
- Consumes: `VerticalCurveResult`。
- Produces: `buildVerticalCurveWorkbook(result): Promise<ExcelJS.Workbook>` 和浏览器下载/打印动作。

- [ ] **Step 1: 写失败测试，要求工作簿含“计算摘要”和“逐点结果”两个工作表、公式版本、R/L/T/E 与三条 3-11 结果。**
- [ ] **Step 2: 实现工作簿构建，输入单元格、派生结果、单位和来源分区清晰，导出文件名包含 PVI 桩号。**
- [ ] **Step 3: 连接“导出 Excel”按钮，动态加载 ExcelJS 后生成 `.xlsx` Blob。**
- [ ] **Step 4: 加入打印按钮和 `@media print`，隐藏输入区与无关按钮，保留标题、参数、图形、公式和明细表。**
- [ ] **Step 5: 运行 `pnpm test --run src/lib/export-workbook.test.ts`，预期 0 失败。**

### Task 5: 完整验证与视觉打磨

**Files:**
- Modify: implementation files only when verification exposes a concrete defect.

**Interfaces:**
- Consumes: 全部页面与测试入口。
- Produces: 可本地预览、可构建部署的最终网站。

- [ ] **Step 1: 运行 `pnpm test --run`、`pnpm lint`、`pnpm build`，每条命令必须退出码 0。**
- [ ] **Step 2: 在本地开发地址验证 3-10、3-11、凸曲线、非法输入、反算半径、Excel 下载和打印预览。**
- [ ] **Step 3: 在 375、768、1024、1440 px 检查无横向溢出、表格可用、焦点可见和减少动态效果。**
- [ ] **Step 4: 调用 `impeccable-design-polish` 做最终审查，只修复与层级、间距、响应式、对比度和交互状态直接相关的问题。**
- [ ] **Step 5: 再次完整运行测试、lint 和 build，记录最终证据。**
