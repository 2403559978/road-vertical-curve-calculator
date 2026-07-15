# 道路平曲线计算器 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有道路竖曲线网站中加入经过课件和 Excel 核验的对称型道路平曲线计算器，并发布到同一个 GitHub Pages 公开网址。

**Architecture:** 保留 `src/app/page.tsx` 为服务端页面入口，用一个小型客户端外壳管理“竖曲线 / 平曲线”切换。平曲线公式、界面和 Excel 导出分层实现；两种计算器共享数值与桩号格式化工具，所有计算均在浏览器本地完成。

**Tech Stack:** Next.js 16.2 App Router、React 19、TypeScript、Vitest、Testing Library、ExcelJS、SVG、GitHub Pages static export。

## Global Constraints

- 先阅读并遵守 `AGENTS.md`，以及 `node_modules/next/dist/docs/` 中 App Router、Client Components、CSS、Vitest 和 static export 指南。
- 平曲线首版只支持对称型“缓和曲线—圆曲线—缓和曲线”；不实现任意桩号坐标或详细放样点表。
- 核心计算使用 `Math.PI` 和未提前舍入的双精度数值；Excel 标准案例以 `0.001 m` 容差核对。
- `p = Ls²/(24R) - Ls⁴/(2688R³)`，不得沿用旧 HTML 中缺少高阶项的公式。
- 计算器不增加服务端 API、数据库、CDN 运行时依赖、登录、支付或 AI 数值计算。
- 公式版本固定为 `horizontal-curve-symmetric-v1.0.0`。
- 默认仍显示原竖曲线模块；新增功能不得破坏正算、反算、例题、Excel 导出和打印。
- 每个功能遵循 RED → GREEN → REFACTOR；提交前运行目标测试，发布前运行完整测试、类型检查、lint 和两种生产构建。

---

## File Map

- Create `src/lib/engineering-format.ts`: 两个计算器共享的有限数校验、工程小数格式、桩号解析和桩号格式化。
- Create `src/lib/engineering-format.test.ts`: 共享格式工具边界测试。
- Modify `src/lib/vertical-curve.ts`: 从共享模块导入并继续重新导出原公开格式函数，保持兼容。
- Create `src/lib/horizontal-curve.ts`: 平曲线输入、验证、纯计算函数、闭合检查和标准案例。
- Create `src/lib/horizontal-curve.test.ts`: Excel 黄金案例和失败路径测试。
- Create `src/lib/horizontal-curve-workbook.ts`: 平曲线 `.xlsx` 构建与下载。
- Create `src/lib/horizontal-curve-workbook.test.ts`: 工作表字段、数值、公式版本和样式测试。
- Create `src/components/horizontal-curve-diagram.tsx`: 响应式、可访问的平曲线 SVG 示意图。
- Create `src/components/horizontal-curve-workbench.tsx`: 输入、计算、结果、步骤、闭合检查、导出和打印。
- Create `src/components/horizontal-curve-workbench.test.tsx`: 黄金案例交互与错误提示测试。
- Create `src/components/road-curve-app.tsx`: 统一页首、模块切换、公式版本和页尾。
- Create `src/components/road-curve-app.test.tsx`: 默认模块和切换回归测试。
- Modify `src/app/page.tsx`: 渲染统一客户端外壳。
- Modify `src/app/globals.css`: 模块切换、平曲线结果、主点、示意图、响应式与打印样式。
- Modify `README.md`: 记录两个计算模块、公开网址和验证命令。

---

### Task 1: 提取共享工程格式工具且保持竖曲线兼容

**Files:**
- Create: `src/lib/engineering-format.ts`
- Create: `src/lib/engineering-format.test.ts`
- Modify: `src/lib/vertical-curve.ts`
- Test: `src/lib/vertical-curve.test.ts`

**Interfaces:**
- Produces: `assertFinite(label, value)`, `formatDecimal(value, fractionDigits)`, `parseStation(text)`, `formatStation(station, fractionDigits?)`。
- Compatibility: `vertical-curve.ts` 继续重新导出 `formatDecimal`、`parseStation`、`formatStation`，已有 import 不需要改动。

- [ ] **Step 1: 写共享工具失败测试**

```ts
import { describe, expect, it } from "vitest";
import { formatDecimal, formatStation, parseStation } from "./engineering-format";

describe("engineering formatting", () => {
  it("parses equivalent road station notations", () => {
    expect(parseStation("K1+168.58")).toBe(1168.58);
    expect(parseStation("1+168.58")).toBe(1168.58);
    expect(parseStation("1168.58")).toBe(1168.58);
  });

  it("formats stations with selectable precision", () => {
    expect(formatStation(1168.58)).toBe("K1+168.58");
    expect(formatStation(1168.58, 3)).toBe("K1+168.580");
  });

  it("rejects malformed or negative stations", () => {
    expect(() => parseStation("K1+1000")).toThrow("加号后的米数必须小于 1000");
    expect(() => parseStation("-1")).toThrow("桩号格式应为 K1+520.00 或 1520");
  });

  it("rounds textbook half values away from zero", () => {
    expect(formatDecimal(780.4425, 3)).toBe("780.443");
    expect(formatDecimal(-0.4425, 3)).toBe("-0.443");
  });
});
```

- [ ] **Step 2: 运行测试并确认因模块不存在而失败**

Run: `pnpm test --run src/lib/engineering-format.test.ts`

Expected: FAIL，提示无法解析 `./engineering-format`。

- [ ] **Step 3: 实现共享模块并在竖曲线模块中兼容导出**

```ts
export function assertFinite(label: string, value: number) {
  if (!Number.isFinite(value)) throw new Error(`${label}必须是有效数字`);
}

export function formatDecimal(value: number, fractionDigits: number): string {
  assertFinite("数值", value);
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 10) {
    throw new Error("小数位数必须是 0–10 之间的整数");
  }
  const magnitude = Math.abs(value);
  const factor = 10 ** fractionDigits;
  const nudge = Number.EPSILON * Math.max(1, magnitude);
  const rounded = Math.sign(value) * Math.round((magnitude + nudge) * factor) / factor;
  return rounded.toFixed(fractionDigits);
}

export function parseStation(text: string): number {
  const normalized = text.trim().toUpperCase().replaceAll(" ", "");
  const match = normalized.match(/^K?(\d+)\+(\d+(?:\.\d+)?)$/);
  if (match) {
    const kilometers = Number(match[1]);
    const meters = Number(match[2]);
    if (meters >= 1000) throw new Error("加号后的米数必须小于 1000");
    return kilometers * 1000 + meters;
  }
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new Error("桩号格式应为 K1+520.00 或 1520");
  }
  return numeric;
}

export function formatStation(station: number, fractionDigits = 2): string {
  assertFinite("桩号", station);
  if (station < 0) throw new Error("桩号不能为负数");
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 6) {
    throw new Error("桩号小数位数必须是 0–6 之间的整数");
  }
  const factor = 10 ** fractionDigits;
  const rounded = Math.round(station * factor) / factor;
  const kilometers = Math.floor(rounded / 1000);
  const meters = rounded - kilometers * 1000;
  const width = fractionDigits === 0 ? 3 : 4 + fractionDigits;
  return `K${kilometers}+${meters.toFixed(fractionDigits).padStart(width, "0")}`;
}
```

在 `vertical-curve.ts` 删除原实现，改为从 `engineering-format.ts` 导入 `assertFinite`，并重新导出三个原有格式函数。

- [ ] **Step 4: 运行共享与竖曲线回归测试**

Run: `pnpm test --run src/lib/engineering-format.test.ts src/lib/vertical-curve.test.ts src/lib/export-workbook.test.ts`

Expected: PASS，原竖曲线桩号仍保持两位小数。

- [ ] **Step 5: 提交共享工具**

```powershell
git add src/lib/engineering-format.ts src/lib/engineering-format.test.ts src/lib/vertical-curve.ts
git commit -m "refactor: share engineering station formatting"
```

---

### Task 2: 用黄金案例驱动平曲线纯计算引擎

**Files:**
- Create: `src/lib/horizontal-curve.ts`
- Create: `src/lib/horizontal-curve.test.ts`

**Interfaces:**
- Consumes: `assertFinite` from `src/lib/engineering-format.ts`。
- Produces: `HORIZONTAL_CURVE_FORMULA_VERSION`, `HORIZONTAL_CURVE_EXAMPLE`, `calculateHorizontalCurve(input)`, `HorizontalCurveInput`, `HorizontalCurveResult`, `HorizontalCurveControlPoint`。

- [ ] **Step 1: 写 Excel 黄金案例失败测试**

```ts
import { describe, expect, it } from "vitest";
import { calculateHorizontalCurve, HORIZONTAL_CURVE_EXAMPLE } from "./horizontal-curve";

describe("calculateHorizontalCurve", () => {
  it("reproduces the supplied Excel example with exact constants", () => {
    const result = calculateHorizontalCurve(HORIZONTAL_CURVE_EXAMPLE);
    expect(result.tangentCorrection).toBeCloseTo(34.9771333333, 9);
    expect(result.shift).toBeCloseTo(0.816095, 9);
    expect(result.transitionAngleDegrees).toBeCloseTo(8.0214091318, 9);
    expect(result.tangentLength).toBeCloseTo(103.2790731828, 8);
    expect(result.circularLength).toBeCloseTo(62.9359113602, 8);
    expect(result.totalLength).toBeCloseTo(202.9359113602, 8);
    expect(result.externalDistance).toBeCloseTo(9.9497422546, 8);
    expect(result.tangentDifference).toBeCloseTo(3.6222350053, 8);
    expect(result.points.map(({ station }) => station)).toEqual([
      expect.closeTo(1065.3009268172, 8),
      expect.closeTo(1135.3009268172, 8),
      expect.closeTo(1166.7688824973, 8),
      expect.closeTo(1198.2368381775, 8),
      expect.closeTo(1268.2368381775, 8),
    ]);
  });

  it("closes the principal station equations", () => {
    const result = calculateHorizontalCurve(HORIZONTAL_CURVE_EXAMPLE);
    expect(result.closures.every(({ error }) => Math.abs(error) < 1e-9)).toBe(true);
  });

  it.each([
    [{ ...HORIZONTAL_CURVE_EXAMPLE, radius: 0 }, "圆曲线半径必须大于 0"],
    [{ ...HORIZONTAL_CURVE_EXAMPLE, transitionLength: -1 }, "缓和曲线长度必须大于 0"],
    [{ ...HORIZONTAL_CURVE_EXAMPLE, angleMinutes: 60 }, "转角分必须是 0–59 之间的整数"],
    [{ ...HORIZONTAL_CURVE_EXAMPLE, angleSeconds: 60 }, "转角秒必须大于等于 0 且小于 60"],
    [{ ...HORIZONTAL_CURVE_EXAMPLE, angleDegrees: 1, angleMinutes: 0 }, "当前转角不能形成有效圆曲线段"],
  ])("rejects invalid geometry", (input, message) => {
    expect(() => calculateHorizontalCurve(input)).toThrow(message);
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm test --run src/lib/horizontal-curve.test.ts`

Expected: FAIL，提示无法解析 `./horizontal-curve`。

- [ ] **Step 3: 实现完整类型和最小纯计算函数**

```ts
export const HORIZONTAL_CURVE_FORMULA_VERSION = "horizontal-curve-symmetric-v1.0.0" as const;

export interface HorizontalCurveInput {
  intersectionStation: number;
  radius: number;
  transitionLength: number;
  angleDegrees: number;
  angleMinutes: number;
  angleSeconds: number;
}

export type HorizontalPointCode = "ZH" | "HY" | "QZ" | "YH" | "HZ";

export interface HorizontalCurveControlPoint {
  code: HorizontalPointCode;
  name: string;
  station: number;
}

export interface HorizontalCurveResult {
  deflectionRadians: number;
  transitionAngleRadians: number;
  transitionAngleDegrees: number;
  tangentCorrection: number;
  shift: number;
  tangentLength: number;
  circularLength: number;
  totalLength: number;
  externalDistance: number;
  tangentDifference: number;
  points: HorizontalCurveControlPoint[];
  closures: Array<{ label: string; error: number }>;
  formulaVersion: typeof HORIZONTAL_CURVE_FORMULA_VERSION;
}
```

实现时先逐项验证有限数、正值、整数度分、秒范围和总转角，再按设计文档第 6 节公式计算；构建 `ZH/HY/QZ/YH/HZ` 固定顺序数组，并计算四个闭合误差。禁止在纯函数中格式化字符串或提前舍入。

- [ ] **Step 4: 增加负起点和零圆曲线长度测试并补齐校验**

```ts
it("rejects a negative ZH station", () => {
  expect(() => calculateHorizontalCurve({
    ...HORIZONTAL_CURVE_EXAMPLE,
    intersectionStation: 50,
  })).toThrow("交点桩号必须不小于切线长");
});
```

Run: `pnpm test --run src/lib/horizontal-curve.test.ts`

Expected: PASS。

- [ ] **Step 5: 提交计算引擎**

```powershell
git add src/lib/horizontal-curve.ts src/lib/horizontal-curve.test.ts
git commit -m "feat: add verified horizontal curve engine"
```

---

### Task 3: 生成可审计的平曲线 Excel 计算书

**Files:**
- Create: `src/lib/horizontal-curve-workbook.ts`
- Create: `src/lib/horizontal-curve-workbook.test.ts`

**Interfaces:**
- Consumes: `{ input: HorizontalCurveInput; result: HorizontalCurveResult }`。
- Produces: `buildHorizontalCurveWorkbook(data): ExcelJS.Workbook` 和 `downloadHorizontalCurveWorkbook(data): Promise<void>`。

- [ ] **Step 1: 写工作簿失败测试**

```ts
import { describe, expect, it } from "vitest";
import { calculateHorizontalCurve, HORIZONTAL_CURVE_EXAMPLE } from "./horizontal-curve";
import { buildHorizontalCurveWorkbook } from "./horizontal-curve-workbook";

describe("buildHorizontalCurveWorkbook", () => {
  it("exports inputs, elements, principal stations and closure checks", async () => {
    const result = calculateHorizontalCurve(HORIZONTAL_CURVE_EXAMPLE);
    const workbook = buildHorizontalCurveWorkbook({ input: HORIZONTAL_CURVE_EXAMPLE, result });
    const summary = workbook.getWorksheet("计算摘要");
    const points = workbook.getWorksheet("主点桩号");
    const checks = workbook.getWorksheet("闭合检查");
    expect(summary?.getCell("A1").value).toBe("道路平曲线计算书");
    expect(summary?.getCell("B2").value).toContain("horizontal-curve-symmetric-v1.0.0");
    expect(summary?.getCell("B12").value).toBeCloseTo(result.totalLength, 9);
    expect(points?.getCell("A3").value).toBe("ZH");
    expect(points?.getCell("B7").value).toBe("缓直点");
    expect(checks?.getCell("D3").value).toBe("通过");
    expect((await workbook.xlsx.writeBuffer()).byteLength).toBeGreaterThan(5_000);
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm test --run src/lib/horizontal-curve-workbook.test.ts`

Expected: FAIL，提示工作簿模块不存在。

- [ ] **Step 3: 实现工作簿和下载函数**

建立“计算摘要”“主点桩号”“闭合检查”三个工作表。摘要按输入、缓和曲线参数、主曲线要素顺序写入原始数值；主点严格按 `ZH/HY/QZ/YH/HZ` 排列并用 `formatStation(station, 3)`；闭合检查写入关系、误差和 `通过/异常`。样式沿用竖曲线工作簿的海军蓝标题、蓝色表头、微软雅黑和打印页面设置，但不让导出模块重新计算结果。

下载函数使用动态导入调用，文件名为 `平曲线计算书_${formatStation(input.intersectionStation, 3)}.xlsx`，并在点击后释放对象 URL。

- [ ] **Step 4: 运行工作簿和引擎测试**

Run: `pnpm test --run src/lib/horizontal-curve.test.ts src/lib/horizontal-curve-workbook.test.ts`

Expected: PASS。

- [ ] **Step 5: 提交 Excel 能力**

```powershell
git add src/lib/horizontal-curve-workbook.ts src/lib/horizontal-curve-workbook.test.ts
git commit -m "feat: export horizontal curve workbook"
```

---

### Task 4: 建立平曲线工作台和响应式示意图

**Files:**
- Create: `src/components/horizontal-curve-diagram.tsx`
- Create: `src/components/horizontal-curve-workbench.tsx`
- Create: `src/components/horizontal-curve-workbench.test.tsx`

**Interfaces:**
- Consumes: `HORIZONTAL_CURVE_EXAMPLE`, `calculateHorizontalCurve`, formatting utilities, workbook dynamic import。
- Produces: `<HorizontalCurveWorkbench />` and `<HorizontalCurveDiagram result={result} input={input} />`。

- [ ] **Step 1: 写黄金案例交互失败测试**

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HorizontalCurveWorkbench } from "./horizontal-curve-workbench";

describe("HorizontalCurveWorkbench", () => {
  it("loads the supplied Excel example and shows principal stations", async () => {
    const user = userEvent.setup();
    render(<HorizontalCurveWorkbench />);
    await user.click(screen.getByRole("button", { name: "载入 Excel 例题" }));
    expect(screen.getByLabelText("圆曲线半径 R（m）")).toHaveValue(250);
    expect(screen.getByText("202.936 m")).toBeInTheDocument();
    expect(screen.getByText("K1+065.301")).toBeInTheDocument();
    expect(screen.getByText("K1+268.237")).toBeInTheDocument();
    expect(screen.getAllByText("通过").length).toBeGreaterThanOrEqual(4);
  });

  it("shows a Chinese error instead of stale output for invalid geometry", async () => {
    const user = userEvent.setup();
    render(<HorizontalCurveWorkbench />);
    await user.clear(screen.getByLabelText("转角（度）"));
    await user.type(screen.getByLabelText("转角（度）"), "1");
    await user.click(screen.getByRole("button", { name: "开始计算" }));
    expect(screen.getByRole("alert")).toHaveTextContent("当前转角不能形成有效圆曲线段");
  });
});
```

- [ ] **Step 2: 运行组件测试并确认失败**

Run: `pnpm test --run src/components/horizontal-curve-workbench.test.tsx`

Expected: FAIL，提示组件模块不存在。

- [ ] **Step 3: 实现表单、计算状态和结果层级**

工作台使用一个 `FormState` 保存字符串输入，包含 `intersectionStation/radius/transitionLength/angleDegrees/angleMinutes/angleSeconds`。`inputFromForm()` 负责把表单解析为 `HorizontalCurveInput`；`runCalculation()` 只在纯函数成功后替换当前结果。初始状态直接使用 Excel 案例，保证首次打开有可读示例。

界面顺序固定为：输入与例题 → `T/L/E/J` → `q/p/β₀/Lc` → 五个主点 → SVG → 四步公式代入 → 闭合检查。每个数值使用统一格式函数，长度显示三位小数，主点使用三位桩号。

- [ ] **Step 4: 实现可访问 SVG 示意图**

SVG 使用固定 `viewBox` 和百分比宽度；绘制两条交点切线、左右缓和曲线、中央圆曲线、六个标记点和虚线角平分线。提供 `<title>` 与 `<desc>`，标注 `JD/ZH/HY/QZ/YH/HZ`。图注明确“示意图不按实际半径比例绘制，不能替代施工坐标放样”。

- [ ] **Step 5: 实现导出、打印和清空行为**

“导出 Excel”动态导入 `horizontal-curve-workbook.ts`；导出期间禁用按钮，失败时显示独立错误。输入修改后标记结果为过期，导出前重新计算或提示先计算。“清空”将六个字段设为空且不伪造结果；“打印”调用 `window.print()`。

- [ ] **Step 6: 运行组件、引擎和工作簿测试**

Run: `pnpm test --run src/components/horizontal-curve-workbench.test.tsx src/lib/horizontal-curve.test.ts src/lib/horizontal-curve-workbook.test.ts`

Expected: PASS。

- [ ] **Step 7: 提交工作台**

```powershell
git add src/components/horizontal-curve-diagram.tsx src/components/horizontal-curve-workbench.tsx src/components/horizontal-curve-workbench.test.tsx
git commit -m "feat: add horizontal curve workbench"
```

---

### Task 5: 接入统一页面模块切换

**Files:**
- Create: `src/components/road-curve-app.tsx`
- Create: `src/components/road-curve-app.test.tsx`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: `<VerticalCurveWorkbench />`, `<HorizontalCurveWorkbench />` 和两个公式版本。
- Produces: `<RoadCurveApp />`，默认模式为 `vertical`。

- [ ] **Step 1: 写模块切换失败测试**

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RoadCurveApp } from "./road-curve-app";

describe("RoadCurveApp", () => {
  it("keeps vertical curve as the default and switches to horizontal curve", async () => {
    const user = userEvent.setup();
    render(<RoadCurveApp />);
    expect(screen.getByRole("heading", { name: "道路竖曲线计算器" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "平曲线计算" }));
    expect(screen.getByRole("heading", { name: "道路平曲线计算器" })).toBeInTheDocument();
    expect(screen.getByText(/horizontal-curve-symmetric-v1\.0\.0/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: 运行测试并确认失败**

Run: `pnpm test --run src/components/road-curve-app.test.tsx`

Expected: FAIL，提示统一外壳不存在。

- [ ] **Step 3: 实现统一外壳并精简 page.tsx**

`road-curve-app.tsx` 顶部声明 `"use client"`，使用 `useState<"vertical" | "horizontal">("vertical")`。页首标题、课程副标题、公式版本和页尾依据随模块变化；模块切换按钮使用 `aria-pressed`，并保留两种工作台组件自身状态。`page.tsx` 作为服务端组件仅返回：

```tsx
import { RoadCurveApp } from "@/components/road-curve-app";

export default function Home() {
  return <RoadCurveApp />;
}
```

- [ ] **Step 4: 运行切换和竖曲线组件回归测试**

Run: `pnpm test --run src/components/road-curve-app.test.tsx src/components/vertical-curve-workbench.test.tsx src/components/horizontal-curve-workbench.test.tsx`

Expected: PASS。

- [ ] **Step 5: 提交页面接入**

```powershell
git add src/components/road-curve-app.tsx src/components/road-curve-app.test.tsx src/app/page.tsx
git commit -m "feat: switch between road curve calculators"
```

---

### Task 6: 完成视觉、响应式和打印样式

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/components/horizontal-curve-workbench.tsx`
- Modify: `src/components/horizontal-curve-diagram.tsx`

**Interfaces:**
- Consumes: 已稳定的 DOM 类名和语义结构。
- Produces: 桌面双栏、移动单栏、无横向溢出、可见焦点和 A4 打印布局。

- [ ] **Step 1: 增加结构化样式**

加入 `.calculator-nav`、`.horizontal-elements`、`.secondary-elements`、`.horizontal-control-points`、`.horizontal-diagram`、`.closure-grid` 和 `.angle-grid`。延续现有 `--ink/--blue/--teal/--orange`，避免新建无意义渐变；主点用线路顺序和线型区分。

- [ ] **Step 2: 增加响应式与可访问状态**

在 `1120px` 以下把工作台改为单列；`720px` 以下把角度三列、四个主结果、次要结果和五个主点改为适合手机的两列或单列。保证最小宽度 320 px 下无页面横向滚动，按钮触控高度至少 44 px，焦点样式和错误对比度不被覆盖。

- [ ] **Step 3: 增加平曲线打印规则**

打印时隐藏输入面板、模块切换和操作按钮；保留标题、输入摘要、关键结果、五个主点、示意图、公式和闭合检查。避免示意图、公式步骤和主点组跨页断裂。

- [ ] **Step 4: 运行组件测试和生产构建**

Run: `pnpm test --run src/components/road-curve-app.test.tsx src/components/horizontal-curve-workbench.test.tsx`

Run: `pnpm build`

Expected: 两条命令均成功。

- [ ] **Step 5: 提交视觉样式**

```powershell
git add src/app/globals.css src/components/horizontal-curve-workbench.tsx src/components/horizontal-curve-diagram.tsx
git commit -m "style: polish horizontal curve interface"
```

---

### Task 7: 文档、精修、简化审查和发布验证

**Files:**
- Modify: `README.md`
- Review: 本计划引入的全部差异。

- [ ] **Step 1: 更新 README**

写明公开网址、竖曲线与平曲线两个模块、平曲线输入和输出、Excel 例题数据、教学用途限制，以及 `pnpm test --run`、`pnpm exec tsc --noEmit`、`pnpm lint`、`pnpm build`、`pnpm build:pages` 验证命令。

- [ ] **Step 2: 使用 impeccable-design-polish 做现有页面精修**

实际打开本地网站，检查层级、间距、字体、颜色、按钮状态、错误状态、键盘焦点、320/390/768/1440 px 布局、打印预览和减少动画。只修改高影响问题，保留现有品牌与内容。

- [ ] **Step 3: 使用 simplify-code 执行三路并行审查**

以 `git diff origin/main...HEAD` 的完整差异为输入，同时启动复用、代码质量、效率三个审查者。合并并去重发现；自动应用 SAFE 修正，CAREFUL 修正逐文件测试，RISKY 只报告不自动应用。每次修正后运行对应目标测试。

- [ ] **Step 4: 使用 github-code-review 做发布前审查**

检查正确性、安全性、输入边界、公式单位、测试覆盖、性能、文档、调试语句、密钥、冲突标记和大文件。所有 Critical/Warning 必须在发布前解决并重新验证。

- [ ] **Step 5: 运行完整验证**

Run: `pnpm test --run`

Expected: 所有 Vitest 测试 PASS。

Run: `pnpm exec tsc --noEmit`

Expected: exit code 0，无 TypeScript 错误。

Run: `pnpm lint`

Expected: exit code 0，无 ESLint 错误。

Run: `pnpm build`

Expected: Vinext 生产构建成功。

Run:

```powershell
$env:GITHUB_ACTIONS='true'
$env:GITHUB_REPOSITORY='2403559978/road-vertical-curve-calculator'
pnpm build:pages
Remove-Item Env:GITHUB_ACTIONS
Remove-Item Env:GITHUB_REPOSITORY
```

Expected: Next.js static export 成功，`out/index.html` 存在。

- [ ] **Step 6: 提交文档和最终安全修正**

```powershell
git add README.md docs src
git commit -m "docs: document horizontal curve calculator"
```

若没有未提交变化，不创建空提交。

- [ ] **Step 7: 推送并验证 GitHub Pages**

把已验证分支合入 `main`，推送 `origin/main`，等待 `.github/workflows/deploy-pages.yml` 成功。打开公开网址，切换到“平曲线计算”，加载 Excel 例题，确认 `L = 202.936 m`、`ZH = K1+065.301`、`HZ = K1+268.237`，并复查原竖曲线例 3-11。

Expected public URL: `https://2403559978.github.io/road-vertical-curve-calculator/`
