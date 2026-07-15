import ExcelJS from "exceljs";

import { formatStation } from "./engineering-format";
import type {
  HorizontalCurveInput,
  HorizontalCurveResult,
} from "./horizontal-curve";

export interface HorizontalCurveWorkbookData {
  input: HorizontalCurveInput;
  result: HorizontalCurveResult;
}

const navy = "0F172A";
const blue = "0369A1";
const teal = "0F766E";
const border = "C8D4DC";

function styleSheet(sheet: ExcelJS.Worksheet, widths: number[]) {
  sheet.views = [{ state: "frozen", ySplit: 2 }];
  sheet.columns = widths.map((width) => ({ width }));
  sheet.eachRow((row) => {
    row.alignment = { vertical: "middle" };
    row.eachCell((cell) => {
      cell.font = { name: "Microsoft YaHei", size: 10, color: { argb: navy } };
      cell.border = { bottom: { style: "hair", color: { argb: border } } };
    });
  });
  sheet.pageSetup = {
    paperSize: 9,
    orientation: "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.3,
      right: 0.3,
      top: 0.5,
      bottom: 0.5,
      header: 0.2,
      footer: 0.2,
    },
  };
}

function styleTitle(sheet: ExcelJS.Worksheet, range: string) {
  sheet.mergeCells(range);
  const startCell = range.split(":")[0];
  const title = sheet.getCell(startCell);
  title.font = {
    name: "Microsoft YaHei",
    size: 18,
    bold: true,
    color: { argb: "FFFFFF" },
  };
  title.fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };
  title.alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(Number(startCell.match(/\d+/)?.[0] ?? 1)).height = 32;
}

function styleHeader(row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = {
      name: "Microsoft YaHei",
      size: 10,
      bold: true,
      color: { argb: "FFFFFF" },
    };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: blue } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });
}

function formatAngle(input: HorizontalCurveInput) {
  return `${input.angleDegrees}°${input.angleMinutes}′${input.angleSeconds.toFixed(2)}″`;
}

export function buildHorizontalCurveWorkbook({
  input,
  result,
}: HorizontalCurveWorkbookData): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "道路平曲线计算器";
  workbook.created = new Date();

  const summary = workbook.addWorksheet("计算摘要");
  summary.getCell("A1").value = "道路平曲线计算书";
  summary.getCell("A2").value = "公式版本";
  summary.getCell("B2").value = result.formulaVersion;
  summary.mergeCells("B2:D2");
  summary.getRow(3).values = ["项目", "数值", "单位", "计算依据 / 说明"];
  const summaryRows: Array<[string, ExcelJS.CellValue, string, string]> = [
    ["交点桩号 JD", formatStation(input.intersectionStation, 3), "", "输入参数"],
    ["圆曲线半径 R", input.radius, "m", "输入参数"],
    ["缓和曲线长度 Ls", input.transitionLength, "m", "输入参数（单侧）"],
    ["转角 α", formatAngle(input), "", "输入参数"],
    ["切线加长 q", result.tangentCorrection, "m", "q = Ls/2 − Ls³/(240R²)"],
    ["内移值 p", result.shift, "m", "p = Ls²/(24R) − Ls⁴/(2688R³)"],
    ["缓和曲线角 β₀", result.transitionAngleDegrees, "°", "β₀ = Ls/(2R)"],
    ["切线长 T", result.tangentLength, "m", "T = (R+p)tan(α/2)+q"],
    ["曲线总长 L", result.totalLength, "m", "L = Lc + 2Ls"],
    ["圆曲线长 Lc", result.circularLength, "m", "Lc = (α−2β₀)R"],
    ["外距 E", result.externalDistance, "m", "E = (R+p)sec(α/2)−R"],
    ["切曲差 J", result.tangentDifference, "m", "J = 2T−L"],
  ];
  summaryRows.forEach((row) => summary.addRow(row));
  styleSheet(summary, [24, 24, 11, 37]);
  styleTitle(summary, "A1:D1");
  styleHeader(summary.getRow(3));
  for (let row = 5; row <= 15; row += 1) {
    if (typeof summary.getCell(`B${row}`).value === "number") {
      summary.getCell(`B${row}`).numFmt = "0.000000";
    }
  }

  const points = workbook.addWorksheet("主点桩号");
  points.getCell("A1").value = "平曲线五个主点桩号";
  points.getCell("A2").value = "按线路前进方向排列";
  points.mergeCells("A2:D2");
  points.getRow(2).values = ["代号", "名称", "规范桩号", "累计里程（m）"];
  result.points.forEach((point) => {
    points.addRow([
      point.code,
      point.name,
      formatStation(point.station, 3),
      point.station,
    ]);
  });
  styleSheet(points, [12, 18, 20, 20]);
  styleTitle(points, "A1:D1");
  styleHeader(points.getRow(2));
  points.getColumn(4).numFmt = "0.000000";
  points.getColumn(3).font = {
    name: "Microsoft YaHei",
    size: 10,
    bold: true,
    color: { argb: teal },
  };

  const checks = workbook.addWorksheet("闭合检查");
  checks.getCell("A1").value = "平曲线桩号闭合检查";
  checks.getCell("A2").value = "误差绝对值不大于 1×10⁻⁹ m 判定为通过";
  checks.mergeCells("A2:D2");
  checks.getRow(2).values = ["关系", "误差（m）", "允许误差（m）", "状态"];
  result.closures.forEach((closure) => {
    checks.addRow([
      closure.label,
      closure.error,
      1e-9,
      Math.abs(closure.error) <= 1e-9 ? "通过" : "异常",
    ]);
  });
  styleSheet(checks, [28, 20, 20, 14]);
  styleTitle(checks, "A1:D1");
  styleHeader(checks.getRow(2));
  checks.getColumn(2).numFmt = "0.000000000000";
  checks.getColumn(3).numFmt = "0.000000000000";

  return workbook;
}

export async function downloadHorizontalCurveWorkbook(data: HorizontalCurveWorkbookData) {
  const workbook = buildHorizontalCurveWorkbook(data);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `平曲线计算书_${formatStation(data.input.intersectionStation, 3)}.xlsx`;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
