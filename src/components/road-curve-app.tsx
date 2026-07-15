"use client";

import { useState } from "react";

import {
  HORIZONTAL_CURVE_FORMULA_VERSION,
  HORIZONTAL_CURVE_VERSION,
} from "@/lib/horizontal-curve";
import { VERTICAL_CURVE_FORMULA_VERSION } from "@/lib/vertical-curve";
import { HorizontalCurveWorkbench } from "./horizontal-curve-workbench";
import { VerticalCurveWorkbench } from "./vertical-curve-workbench";

type CalculatorModule = "vertical" | "horizontal";

const MODULE_COPY = {
  vertical: {
    eyebrow: "道路勘测设计 · 纵断面计算",
    title: "道路竖曲线计算器",
    description: "确定性公式 · 单位校核 · 完整计算过程",
    version: `VC ${VERTICAL_CURVE_FORMULA_VERSION}`,
    versionDetail: VERTICAL_CURVE_FORMULA_VERSION,
    reference: "依据《道路勘测设计》第三章例 3-10、3-11 校核",
  },
  horizontal: {
    eyebrow: "道路勘测设计 · 平面线形计算",
    title: "道路平曲线计算器",
    description: "对称缓和曲线 · 五个主点 · 桩号闭合检查",
    version: `HC ${HORIZONTAL_CURVE_VERSION}`,
    versionDetail: HORIZONTAL_CURVE_FORMULA_VERSION,
    reference: "依据平曲线课件公式与用户提供的 Excel 标准案例校核",
  },
} as const;

export function RoadCurveApp() {
  const [activeModule, setActiveModule] = useState<CalculatorModule>("vertical");
  const copy = MODULE_COPY[activeModule];

  return (
    <main>
      <header className="site-header">
        <div className="header-mark" aria-hidden="true"><span>R</span><i /></div>
        <div>
          <p>{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <span>{copy.description}</span>
        </div>
        <div className="header-reference">
          <span>公式版本</span>
          <strong title={copy.versionDetail}>{copy.version}</strong>
        </div>
      </header>

      <nav className="calculator-nav" aria-label="道路曲线计算类型">
        <div>
          <span>选择计算模块</span>
          <small>切换时保留当前输入</small>
        </div>
        <button
          type="button"
          aria-label="竖曲线计算"
          aria-pressed={activeModule === "vertical"}
          onClick={() => setActiveModule("vertical")}
        >
          <b>纵断面</b>竖曲线计算
        </button>
        <button
          type="button"
          aria-label="平曲线计算"
          aria-pressed={activeModule === "horizontal"}
          onClick={() => setActiveModule("horizontal")}
        >
          <b>平面</b>平曲线计算
        </button>
      </nav>

      <section hidden={activeModule !== "vertical"} aria-label="竖曲线计算工作区">
        <VerticalCurveWorkbench />
      </section>
      <section hidden={activeModule !== "horizontal"} aria-label="平曲线计算工作区">
        <HorizontalCurveWorkbench />
      </section>

      <footer className="site-footer">
        <p>本工具用于课程学习、作业复核与方案预估，不替代正式工程设计与专业审查。</p>
        <span>{copy.reference}</span>
      </footer>
    </main>
  );
}
