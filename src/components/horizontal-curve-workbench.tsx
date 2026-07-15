"use client";

import { useState } from "react";
import {
  BookOpen,
  Calculator,
  FileSpreadsheet,
  Printer,
  Ruler,
  TriangleAlert,
} from "lucide-react";

import {
  formatDecimal,
  formatStation,
  parseNumericInput,
  parseStation,
} from "@/lib/engineering-format";
import {
  calculateHorizontalCurve,
  HORIZONTAL_CURVE_CLOSURE_TOLERANCE,
  HORIZONTAL_CURVE_EXAMPLE,
  type HorizontalCurveInput,
  type HorizontalCurveResult,
} from "@/lib/horizontal-curve";
import { HorizontalCurveDiagram } from "./horizontal-curve-diagram";

interface FormState {
  intersectionStation: string;
  radius: string;
  transitionLength: string;
  angleDegrees: string;
  angleMinutes: string;
  angleSeconds: string;
}

const EXAMPLE_FORM: FormState = {
  intersectionStation: formatStation(HORIZONTAL_CURVE_EXAMPLE.intersectionStation),
  radius: String(HORIZONTAL_CURVE_EXAMPLE.radius),
  transitionLength: String(HORIZONTAL_CURVE_EXAMPLE.transitionLength),
  angleDegrees: String(HORIZONTAL_CURVE_EXAMPLE.angleDegrees),
  angleMinutes: String(HORIZONTAL_CURVE_EXAMPLE.angleMinutes),
  angleSeconds: String(HORIZONTAL_CURVE_EXAMPLE.angleSeconds),
};

function inputFromForm(form: FormState): HorizontalCurveInput {
  return {
    intersectionStation: parseStation(form.intersectionStation),
    radius: parseNumericInput("圆曲线半径", form.radius),
    transitionLength: parseNumericInput("缓和曲线长度", form.transitionLength),
    angleDegrees: parseNumericInput("转角度", form.angleDegrees),
    angleMinutes: parseNumericInput("转角分", form.angleMinutes),
    angleSeconds: parseNumericInput("转角秒", form.angleSeconds),
  };
}

const INITIAL_RESULT = calculateHorizontalCurve(HORIZONTAL_CURVE_EXAMPLE);

export function HorizontalCurveWorkbench() {
  const [form, setForm] = useState<FormState>(EXAMPLE_FORM);
  const [calculation, setCalculation] = useState<{
    input: HorizontalCurveInput;
    result: HorizontalCurveResult;
  } | null>({ input: HORIZONTAL_CURVE_EXAMPLE, result: INITIAL_RESULT });
  const [calculationError, setCalculationError] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setCalculation(null);
    setCalculationError("");
    setExportError("");
  }

  function runCalculation(nextForm = form) {
    try {
      const input = inputFromForm(nextForm);
      const result = calculateHorizontalCurve(input);
      setCalculation({ input, result });
      setCalculationError("");
      setExportError("");
    } catch (caught) {
      setCalculation(null);
      setCalculationError(caught instanceof Error ? caught.message : "计算失败，请检查输入");
    }
  }

  function loadExample() {
    setForm(EXAMPLE_FORM);
    runCalculation(EXAMPLE_FORM);
  }

  function clearForm() {
    setForm({
      intersectionStation: "",
      radius: "",
      transitionLength: "",
      angleDegrees: "",
      angleMinutes: "",
      angleSeconds: "",
    });
    setCalculation(null);
    setCalculationError("");
    setExportError("");
  }

  async function exportWorkbook() {
    if (!calculation) {
      setExportError("请先完成一次有效计算再导出 Excel");
      return;
    }
    try {
      setExporting(true);
      const { downloadHorizontalCurveWorkbook } = await import(
        "@/lib/horizontal-curve-workbook"
      );
      await downloadHorizontalCurveWorkbook(calculation);
      setExportError("");
    } catch (caught) {
      console.error("Horizontal curve workbook export failed", caught);
      setExportError("Excel 计算书生成失败，请稍后重试");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="workbench horizontal-workbench">
      <section className="input-panel" aria-labelledby="horizontal-input-title">
        <div className="panel-title-row">
          <div>
            <span className="eyebrow">01 · 设计条件</span>
            <h2 id="horizontal-input-title">输入平曲线参数</h2>
          </div>
          <Calculator aria-hidden="true" />
        </div>

        <div className="preset-row horizontal-presets">
          <span>标准数据</span>
          <button type="button" onClick={loadExample}>载入 Excel 例题</button>
          <button type="button" onClick={clearForm}>清空输入</button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            runCalculation();
          }}
        >
          <div className="field-grid">
            <label>
              <span>交点桩号 JD</span>
              <input
                type="text"
                required
                value={form.intersectionStation}
                onChange={(event) => updateField("intersectionStation", event.target.value)}
              />
              <small>支持 K1+168.58 或 1168.58</small>
            </label>
            <label>
              <span>圆曲线半径 R（m）</span>
              <input
                aria-label="圆曲线半径 R（m）"
                type="number"
                min="0.001"
                step="0.001"
                required
                value={form.radius}
                onChange={(event) => updateField("radius", event.target.value)}
              />
            </label>
          </div>
          <label className="full-field">
            <span>单侧缓和曲线长度 Ls（m）</span>
            <input
              type="number"
              min="0.001"
              step="0.001"
              required
              value={form.transitionLength}
              onChange={(event) => updateField("transitionLength", event.target.value)}
            />
          </label>
          <fieldset className="angle-fieldset">
            <legend>转角 α</legend>
            <div className="angle-grid">
              <label>
                <span>度</span>
                <input
                  aria-label="转角（度）"
                  type="number"
                  min="0"
                  max="180"
                  step="1"
                  required
                  value={form.angleDegrees}
                  onChange={(event) => updateField("angleDegrees", event.target.value)}
                />
              </label>
              <label>
                <span>分</span>
                <input
                  aria-label="转角（分）"
                  type="number"
                  min="0"
                  max="59"
                  step="1"
                  required
                  value={form.angleMinutes}
                  onChange={(event) => updateField("angleMinutes", event.target.value)}
                />
              </label>
              <label>
                <span>秒</span>
                <input
                  aria-label="转角（秒）"
                  type="number"
                  min="0"
                  max="59.999"
                  step="0.01"
                  required
                  value={form.angleSeconds}
                  onChange={(event) => updateField("angleSeconds", event.target.value)}
                />
              </label>
            </div>
          </fieldset>

          {calculationError && (
            <p className="form-error" role="alert">
              <TriangleAlert aria-hidden="true" />{calculationError}
            </p>
          )}
          <button className="calculate-button" type="submit">
            <Calculator aria-hidden="true" />开始计算
          </button>
        </form>
      </section>

      <section className="result-panel" aria-labelledby="horizontal-result-title">
        <div className="panel-title-row result-title-row">
          <div>
            <span className="eyebrow">02 · 要素与主点</span>
            <h2 id="horizontal-result-title">计算结果</h2>
          </div>
          <div className="result-actions">
            <span className="curve-type sag">对称型平曲线</span>
            <button type="button" onClick={exportWorkbook} disabled={exporting || !calculation}>
              <FileSpreadsheet aria-hidden="true" />{exporting ? "生成中…" : "导出 Excel"}
            </button>
            <button type="button" onClick={() => window.print()} disabled={!calculation}>
              <Printer aria-hidden="true" />打印
            </button>
          </div>
        </div>

        {exportError && (
          <p className="form-error export-error" role="alert">
            <TriangleAlert aria-hidden="true" />{exportError}
          </p>
        )}

        {!calculation ? (
          <div className="result-empty" aria-live="polite">
            <Ruler aria-hidden="true" />
            <p>请修正输入并重新计算，结果区不会展示无效或过期数值。</p>
          </div>
        ) : (
          <HorizontalResults input={calculation.input} result={calculation.result} />
        )}
      </section>

      {calculation && (
        <>
          <HorizontalFormulaSteps input={calculation.input} result={calculation.result} />
          <HorizontalClosures result={calculation.result} />
        </>
      )}
    </div>
  );
}

function HorizontalResults({
  input,
  result,
}: {
  input: HorizontalCurveInput;
  result: HorizontalCurveResult;
}) {
  const principalElements = [
    ["切线长 T", result.tangentLength],
    ["曲线总长 L", result.totalLength],
    ["外距 E", result.externalDistance],
    ["切曲差 J", result.tangentDifference],
  ] as const;
  const secondaryElements = [
    ["切线加长 q", result.tangentCorrection, "m"],
    ["内移值 p", result.shift, "m"],
    ["缓和曲线角 β₀", result.transitionAngleDegrees, "°"],
    ["圆曲线长 Lc", result.circularLength, "m"],
  ] as const;

  return (
    <>
      <div className="result-strip horizontal-elements">
        {principalElements.map(([label, value]) => (
          <div key={label}><span>{label}</span><strong>{formatDecimal(value, 3)} m</strong></div>
        ))}
      </div>
      <div className="secondary-elements">
        {secondaryElements.map(([label, value, unit]) => (
          <div key={label}><span>{label}</span><strong>{formatDecimal(value, 6)} {unit}</strong></div>
        ))}
      </div>
      <div className="horizontal-control-points" aria-label="平曲线五个主点">
        {result.points.map((point) => (
          <div key={point.code}>
            <span>{point.code} · {point.name}</span>
            <strong>{formatStation(point.station, 3)}</strong>
          </div>
        ))}
      </div>
      <HorizontalCurveDiagram input={input} result={result} />
    </>
  );
}

function HorizontalFormulaSteps({
  input,
  result,
}: {
  input: HorizontalCurveInput;
  result: HorizontalCurveResult;
}) {
  return (
    <section className="steps-section print-section" aria-labelledby="horizontal-steps-title">
      <div className="section-heading">
        <div><span className="eyebrow">03 · 公式代入</span><h2 id="horizontal-steps-title">计算步骤</h2></div>
        <BookOpen aria-hidden="true" />
      </div>
      <ol className="formula-steps horizontal-formula-steps">
        <li>
          <span>计算 q 与 p</span>
          <code>q = Ls/2 − Ls³/(240R²) = {formatDecimal(result.tangentCorrection, 6)} m</code>
          <p>p = Ls²/(24R) − Ls⁴/(2688R³) = {formatDecimal(result.shift, 6)} m。</p>
        </li>
        <li>
          <span>计算缓和曲线角</span>
          <code>β₀ = Ls/(2R) = {formatDecimal(result.transitionAngleRadians, 9)} rad</code>
          <p>换算为 {formatDecimal(result.transitionAngleDegrees, 6)}°。</p>
        </li>
        <li>
          <span>计算曲线要素</span>
          <code>T = (R+p)tan(α/2)+q = {formatDecimal(result.tangentLength, 3)} m</code>
          <p>L = {formatDecimal(result.circularLength, 3)} + 2×{formatDecimal(input.transitionLength, 3)} = {formatDecimal(result.totalLength, 3)} m。</p>
        </li>
        <li>
          <span>推算主点桩号</span>
          <code>ZH = JD − T = {formatStation(result.points[0].station, 3)}</code>
          <p>依次加 Ls、Lc/2、Lc/2、Ls 得到 HY、QZ、YH、HZ。</p>
        </li>
      </ol>
    </section>
  );
}

function HorizontalClosures({ result }: { result: HorizontalCurveResult }) {
  return (
    <section className="table-section print-section" aria-labelledby="closure-title">
      <div className="section-heading">
        <div><span className="eyebrow">04 · 结果复核</span><h2 id="closure-title">桩号闭合检查</h2></div>
        <Ruler aria-hidden="true" />
      </div>
      <div className="closure-grid">
        {result.closures.map((closure) => {
          const passed = Math.abs(closure.error) <= HORIZONTAL_CURVE_CLOSURE_TOLERANCE;
          return (
            <div key={closure.label}>
              <span>{closure.label}</span>
              <strong>{passed ? "通过" : "异常"}</strong>
              <small>误差 {formatDecimal(closure.error, 9)} m</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}
