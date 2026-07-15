import ExcelJS from "exceljs";

import {
  formatStation,
  type VerticalCurveInput,
  type VerticalCurveResult,
} from "./vertical-curve";

export interface VerticalCurveWorkbookData {
  input: VerticalCurveInput;
  result: VerticalCurveResult;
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
      cell.border = {
        bottom: { style: "hair", color: { argb: border } },
      };
    });
  });
  sheet.pageSetup = {
    paperSize: 9,
    orientation: "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.3, right: 0.3, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
  };
}

function styleTitle(sheet: ExcelJS.Worksheet, range: string) {
  sheet.mergeCells(range);
  const startCell = range.split(":")[0];
  const title = sheet.getCell(startCell);
  title.font = { name: "Microsoft YaHei", size: 18, bold: true, color: { argb: "FFFFFF" } };
  title.fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };
  title.alignment = { vertical: "middle", horizontal: "left" };
  const titleRow = Number(startCell.match(/\d+/)?.[0] ?? 1);
  sheet.getRow(titleRow).height = 32;
}

function styleHeader(row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: "Microsoft YaHei", size: 10, bold: true, color: { argb: "FFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: blue } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });
}

export function buildVerticalCurveWorkbook({
  input,
  result,
}: VerticalCurveWorkbookData): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "道路竖曲线计算器";
  workbook.created = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;

  const summary = workbook.addWorksheet("计算摘要");
  summary.getCell("A1").value = "道路竖曲线计算书";
  summary.getCell("A2").value = `公式版本 ${result.formulaVersion}｜所有坡度以小数参与 Excel 公式计算`;
  summary.mergeCells("A2:D2");
  summary.getRow(3).values = ["项目", "数值", "单位", "计算依据 / 说明"];

  const midpointElevation = result.pvi.elevation + result.midpointCorrection;
  const summaryRows: Array<[string, ExcelJS.CellValue, string, string]> = [
    ["前坡 i₁", input.gradeInPercent / 100, "%", "输入参数"],
    ["竖曲线半径 R", input.radius, "m", "输入参数"],
    ["后坡 i₂", input.gradeOutPercent / 100, "%", "输入参数"],
    ["变坡点桩号 PVI", formatStation(input.pviStation), "", "输入参数"],
    ["变坡点高程", input.pviElevation, "m", "输入参数"],
    ["坡差 ω", { formula: "B6-B4", result: result.deltaGradePercent / 100 }, "%", "ω = i₂ − i₁"],
    ["曲线长 L", { formula: "B5*ABS(B9)", result: result.length }, "m", "L = R × |ω|"],
    ["切线长 T", { formula: "B10/2", result: result.tangent }, "m", "T = L / 2"],
    ["外距 E", { formula: "B11^2/(2*B5)", result: result.externalDistance }, "m", "E = T² / (2R)"],
    ["竖曲线起点 PVC", formatStation(result.pvc.station), "", "PVI − T"],
    ["PVC 高程", { formula: "B8-B4*B11", result: result.pvc.elevation }, "m", "H₀ = H_PVI − i₁T"],
    ["曲线中点高程", { formula: "B8+SIGN(B9)*B12", result: midpointElevation }, "m", "H_PVI ± E"],
    ["竖曲线终点 EVC", formatStation(result.evc.station), "", "PVI + T"],
    ["EVC 高程", { formula: "B8+B6*B11", result: result.evc.elevation }, "m", "H_PVI + i₂T"],
  ];
  summaryRows.forEach((values) => summary.addRow(values));

  styleSheet(summary, [24, 20, 11, 32]);
  styleTitle(summary, "A1:D1");
  styleHeader(summary.getRow(3));
  [4, 6, 9].forEach((row) => { summary.getCell(`B${row}`).numFmt = "0.00%"; });
  [8, 10, 11, 12, 14, 15, 17].forEach((row) => { summary.getCell(`B${row}`).numFmt = "0.000"; });
  [4, 5, 6, 7, 8].forEach((row) => {
    summary.getCell(`B${row}`).font = { name: "Microsoft YaHei", size: 10, bold: true, color: { argb: blue } };
  });
  summary.getCell("B15").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "E6F4F2" } };
  summary.getCell("B15").font = { name: "Microsoft YaHei", size: 11, bold: true, color: { argb: teal } };

  const points = workbook.addWorksheet("逐点结果");
  points.getCell("A1").value = "逐点设计高程计算表";
  points.getRow(2).values = ["桩号", "距 PVC 距离 x（m）", "切线高程（m）", "改正值（m）", "设计高程（m）"];
  result.points.forEach((point) => {
    points.addRow([
      formatStation(point.station),
      point.distanceFromPvc,
      point.tangentElevation,
      point.correction,
      point.curveElevation,
    ]);
  });
  styleSheet(points, [18, 21, 20, 18, 20]);
  styleTitle(points, "A1:E1");
  styleHeader(points.getRow(2));
  points.getColumn(2).numFmt = "0.00";
  [3, 4, 5].forEach((column) => { points.getColumn(column).numFmt = "0.000"; });
  points.getColumn(5).font = { name: "Microsoft YaHei", size: 10, bold: true, color: { argb: teal } };
  points.autoFilter = "A2:E2";

  return workbook;
}

export async function downloadVerticalCurveWorkbook(data: VerticalCurveWorkbookData) {
  const workbook = buildVerticalCurveWorkbook(data);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `竖曲线计算书_${formatStation(data.input.pviStation)}.xlsx`;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
