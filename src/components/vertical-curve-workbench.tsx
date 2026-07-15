"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Calculator,
  FileSpreadsheet,
  Printer,
  Ruler,
  TriangleAlert,
} from "lucide-react";

import {
  calculateVerticalCurve,
  formatDecimal,
  formatStation,
  parseStation,
  solveRadiusRange,
  type VerticalCurveInput,
  type VerticalCurveResult,
} from "@/lib/vertical-curve";
import { VerticalCurveChart } from "./vertical-curve-chart";

type Mode = "forward" | "inverse";

interface FormState {
  radius: string;
  gradeInPercent: string;
  gradeOutPercent: string;
  pviStation: string;
  pviElevation: string;
  stations: string;
  midpointElevationMin: string;
  midpointElevationMax: string;
}

const EXAMPLE_311: FormState = {
  radius: "1800",
  gradeInPercent: "-2.5",
  gradeOutPercent: "1.5",
  pviStation: "K1+520.00",
  pviElevation: "429.00",
  stations: "K1+500.00\nK1+520.00\nK1+515.00",
  midpointElevationMin: "429.30",
  midpointElevationMax: "429.40",
};

const EXAMPLE_310: FormState = {
  radius: "5000",
  gradeInPercent: "0.8",
  gradeOutPercent: "5",
  pviStation: "K25+460.00",
  pviElevation: "780.72",
  stations: "K25+355.00\nK25+400.00\nK25+460.00\nK25+500.00\nK25+565.00",
  midpointElevationMin: "781.72",
  midpointElevationMax: "781.92",
};

function parseNumeric(label: string, value: string) {
  if (value.trim() === "") {
    throw new Error(`${label}必须是有效数字`);
  }
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new Error(`${label}必须是有效数字`);
  }
  return number;
}

function formatSignedDecimal(value: number, fractionDigits: number) {
  const formatted = formatDecimal(value, fractionDigits);
  return formatted.startsWith("-") ? formatted : `+${formatted}`;
}

function inputFromForm(form: FormState, radiusOverride?: number): VerticalCurveInput {
  const parsedStations = form.stations
    .split(/[\n,，;；]+/)
    .map((value) => value.trim())
    .filter(Boolean)
    .map(parseStation);
  if (parsedStations.length === 0) {
    throw new Error("请至少输入一个目标桩号");
  }
  const stations = [...new Set(parsedStations)];

  return {
    radius: radiusOverride ?? parseNumeric("竖曲线半径", form.radius),
    gradeInPercent: parseNumeric("前坡", form.gradeInPercent),
    gradeOutPercent: parseNumeric("后坡", form.gradeOutPercent),
    pviStation: parseStation(form.pviStation),
    pviElevation: parseNumeric("变坡点高程", form.pviElevation),
    stations,
  };
}

function radiusConstraintFromForm(form: FormState) {
  return {
    gradeInPercent: parseNumeric("前坡", form.gradeInPercent),
    gradeOutPercent: parseNumeric("后坡", form.gradeOutPercent),
    pviElevation: parseNumeric("变坡点高程", form.pviElevation),
    midpointElevationMin: parseNumeric("中点最低高程", form.midpointElevationMin),
    midpointElevationMax: parseNumeric("中点最高高程", form.midpointElevationMax),
  };
}

const INITIAL_INPUT = inputFromForm(EXAMPLE_311);
const INITIAL_RESULT = calculateVerticalCurve(INITIAL_INPUT);

export function VerticalCurveWorkbench() {
  const [mode, setMode] = useState<Mode>("forward");
  const [form, setForm] = useState<FormState>(EXAMPLE_311);
  const [calculation, setCalculation] = useState<{
    input: VerticalCurveInput;
    result: VerticalCurveResult;
  }>({ input: INITIAL_INPUT, result: INITIAL_RESULT });
  const [calculationError, setCalculationError] = useState("");
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);

  const radiusRange = useMemo(() => {
    if (mode !== "inverse") return null;
    try {
      return solveRadiusRange(radiusConstraintFromForm(form));
    } catch {
      return null;
    }
  }, [form, mode]);

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function runCalculation(nextForm = form, nextMode = mode) {
    try {
      const solved =
        nextMode === "inverse"
          ? solveRadiusRange(radiusConstraintFromForm(nextForm))
          : null;
      const input = inputFromForm(nextForm, solved?.recommended);
      const calculated = calculateVerticalCurve(input);
      setCalculation({ input, result: calculated });
      if (solved) {
        setForm((current) => ({ ...current, radius: solved.recommended.toFixed(0) }));
      }
      setCalculationError("");
    } catch (caught) {
      setCalculationError(caught instanceof Error ? caught.message : "计算失败，请检查输入");
    }
  }

  function loadExample(example: FormState) {
    setForm(example);
    setMode("forward");
    runCalculation(example, "forward");
  }

  function switchMode(nextMode: Mode) {
    setMode(nextMode);
    if (nextMode === "inverse") {
      runCalculation(form, nextMode);
    }
  }

  async function exportWorkbook() {
    try {
      setExporting(true);
      const { downloadVerticalCurveWorkbook } = await import("@/lib/export-workbook");
      await downloadVerticalCurveWorkbook(calculation);
      setExportError("");
    } catch (caught) {
      console.error("Excel workbook export failed", caught);
      setExportError("Excel 计算书生成失败，请稍后重试");
    } finally {
      setExporting(false);
    }
  }

  const { input: activeInput, result } = calculation;
  const radius = activeInput.radius;
  const gradeInPercent = activeInput.gradeInPercent;
  const gradeOutPercent = activeInput.gradeOutPercent;

  return (
    <div className="workbench">
      <section className="input-panel" aria-labelledby="input-title">
        <div className="panel-title-row">
          <div>
            <span className="eyebrow">01 · 设计条件</span>
            <h2 id="input-title">输入竖曲线参数</h2>
          </div>
          <Calculator aria-hidden="true" />
        </div>

        <div className="mode-switch" aria-label="计算模式">
          <button type="button" aria-pressed={mode === "forward"} onClick={() => switchMode("forward")}>给定半径正算</button>
          <button type="button" aria-pressed={mode === "inverse"} onClick={() => switchMode("inverse")}>反算半径</button>
        </div>

        <div className="preset-row">
          <span>教材示例</span>
          <button type="button" onClick={() => loadExample(EXAMPLE_310)}>载入例 3-10</button>
          <button type="button" onClick={() => loadExample(EXAMPLE_311)}>载入例 3-11</button>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            runCalculation();
          }}
        >
          <div className="field-grid">
            <label>
              <span>前坡 i₁（%）</span>
              <input type="number" step="0.01" required value={form.gradeInPercent} onChange={(event) => updateField("gradeInPercent", event.target.value)} />
            </label>
            <label>
              <span>后坡 i₂（%）</span>
              <input type="number" step="0.01" required value={form.gradeOutPercent} onChange={(event) => updateField("gradeOutPercent", event.target.value)} />
            </label>
            <label>
              <span>变坡点桩号</span>
              <input type="text" required value={form.pviStation} onChange={(event) => updateField("pviStation", event.target.value)} />
              <small>支持 K1+520.00 或 1520</small>
            </label>
            <label>
              <span>变坡点高程（m）</span>
              <input type="number" step="0.001" required value={form.pviElevation} onChange={(event) => updateField("pviElevation", event.target.value)} />
            </label>
          </div>

          {mode === "forward" ? (
            <label className="full-field">
              <span>竖曲线半径 R（m）</span>
              <input id="radius" aria-label="竖曲线半径 R（m）" type="number" min="1" step="1" required value={form.radius} onChange={(event) => updateField("radius", event.target.value)} />
            </label>
          ) : (
            <div className="inverse-fields">
              <label>
                <span>中点最低高程（m）</span>
                <input type="number" step="0.001" required value={form.midpointElevationMin} onChange={(event) => updateField("midpointElevationMin", event.target.value)} />
              </label>
              <label>
                <span>中点最高高程（m）</span>
                <input type="number" step="0.001" required value={form.midpointElevationMax} onChange={(event) => updateField("midpointElevationMax", event.target.value)} />
              </label>
              {radiusRange && (
                <div className="radius-solution" aria-live="polite">
                  <span>允许半径</span>
                  <strong>{formatDecimal(radiusRange.minimum, 2)}–{formatDecimal(radiusRange.maximum, 2)} m</strong>
                  <em>推荐 {formatDecimal(radiusRange.recommended, 0)} m</em>
                </div>
              )}
            </div>
          )}

          <label className="full-field">
            <span>目标桩号</span>
            <textarea rows={4} required value={form.stations} onChange={(event) => updateField("stations", event.target.value)} />
            <small>每行一个，也可用逗号分隔；必须位于竖曲线范围内。</small>
          </label>

          {calculationError && (
            <p className="form-error" role="alert"><TriangleAlert aria-hidden="true" />{calculationError}</p>
          )}
          <button className="calculate-button" type="submit"><Calculator aria-hidden="true" />开始计算</button>
        </form>
      </section>

      <section className="result-panel" aria-labelledby="result-title">
        <div className="panel-title-row result-title-row">
          <div>
            <span className="eyebrow">02 · 即时校核</span>
            <h2 id="result-title">计算结果</h2>
          </div>
          <div className="result-actions">
            <span className={`curve-type ${result.curveType}`}>{result.curveType === "sag" ? "凹形竖曲线" : "凸形竖曲线"}</span>
            <button type="button" onClick={exportWorkbook} disabled={exporting}>
              <FileSpreadsheet aria-hidden="true" />{exporting ? "生成中…" : "导出 Excel"}
            </button>
            <button type="button" onClick={() => window.print()}>
              <Printer aria-hidden="true" />打印
            </button>
          </div>
        </div>

        {exportError && (
          <p className="form-error export-error" role="alert"><TriangleAlert aria-hidden="true" />{exportError}</p>
        )}

        <div className="result-strip">
          <div><span>转角 ω</span><strong>{formatDecimal(result.deltaGradePercent, 2)}%</strong></div>
          <div><span>曲线长 L</span><strong>{formatDecimal(result.length, 2)} m</strong></div>
          <div><span>切线长 T</span><strong>{formatDecimal(result.tangent, 2)} m</strong></div>
          <div><span>外距 E</span><strong>{formatDecimal(result.externalDistance, 3)} m</strong></div>
        </div>

        <div className="control-points">
          {[
            { label: "PVC · 起点", point: result.pvc },
            { label: "PVI · 变坡点", point: result.pvi },
            { label: "EVC · 终点", point: result.evc },
          ].map(({ label, point }) => {
            return (
              <div key={label}>
                <span>{label}</span>
                <strong>{formatStation(point.station)}</strong>
                <small>{formatDecimal(point.elevation, 3)} m</small>
              </div>
            );
          })}
        </div>

        <VerticalCurveChart
          result={result}
          input={activeInput}
        />
      </section>

      <section className="steps-section print-section" aria-labelledby="steps-title">
        <div className="section-heading">
          <div><span className="eyebrow">03 · 公式代入</span><h2 id="steps-title">计算步骤</h2></div>
          <BookOpen aria-hidden="true" />
        </div>
        <ol className="formula-steps">
          <li><span>判断曲线</span><code>ω = i₂ − i₁ = {formatDecimal(gradeOutPercent, 2)}% − ({formatDecimal(gradeInPercent, 2)}%) = {formatDecimal(result.deltaGradePercent, 2)}%</code><p>{result.deltaGradePercent > 0 ? "ω > 0，因此为凹形竖曲线。" : "ω < 0，因此为凸形竖曲线。"}</p></li>
          <li><span>计算要素</span><code>L = R × |ω| = {formatDecimal(radius, 0)} × {formatDecimal(Math.abs(result.deltaGradePercent), 2)}% = {formatDecimal(result.length, 2)} m</code><p>T = L / 2 = {formatDecimal(result.tangent, 2)} m；E = T² / (2R) = {formatDecimal(result.externalDistance, 3)} m。</p></li>
          <li><span>确定起终点</span><code>PVC = {formatStation(result.pvi.station)} − {formatDecimal(result.tangent, 2)} = {formatStation(result.pvc.station)}</code><p>EVC = {formatStation(result.pvi.station)} + {formatDecimal(result.tangent, 2)} = {formatStation(result.evc.station)}。</p></li>
          <li><span>计算任意点</span><code>H(x) = H₀ + i₁x + (i₂ − i₁)x² / (2L)</code><p>二次项自动保留坡差符号，因此同一公式同时适用于凸形和凹形。</p></li>
        </ol>
      </section>

      <section className="table-section print-section" aria-labelledby="table-title">
        <div className="section-heading">
          <div><span className="eyebrow">04 · 逐点成果</span><h2 id="table-title">设计高程计算表</h2></div>
          <Ruler aria-hidden="true" />
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>桩号</th><th>x（m）</th><th>切线高程（m）</th><th>改正值（m）</th><th>设计高程（m）</th></tr></thead>
            <tbody>
              {result.points.map((point) => (
                <tr key={point.station}>
                  <th scope="row">{formatStation(point.station)}</th>
                  <td>{formatDecimal(point.distanceFromPvc, 2)}</td>
                  <td>{formatDecimal(point.tangentElevation, 3)}</td>
                  <td>{formatSignedDecimal(point.correction, 3)}</td>
                  <td><strong>{formatDecimal(point.curveElevation, 3)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
