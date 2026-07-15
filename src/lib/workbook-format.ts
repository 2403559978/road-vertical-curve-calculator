import ExcelJS from "exceljs";

export const WORKBOOK_NAVY = "0F172A";
export const WORKBOOK_BLUE = "0369A1";
export const WORKBOOK_TEAL = "0F766E";
const WORKBOOK_BORDER = "C8D4DC";

export function styleWorkbookSheet(
  sheet: ExcelJS.Worksheet,
  widths: number[],
  frozenRows = 2,
) {
  sheet.views = [{ state: "frozen", ySplit: frozenRows }];
  sheet.columns = widths.map((width) => ({ width }));
  sheet.eachRow((row) => {
    row.alignment = { vertical: "middle" };
    row.eachCell((cell) => {
      cell.font = {
        name: "Microsoft YaHei",
        size: 10,
        color: { argb: WORKBOOK_NAVY },
      };
      cell.border = {
        bottom: { style: "hair", color: { argb: WORKBOOK_BORDER } },
      };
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

export function styleWorkbookTitle(sheet: ExcelJS.Worksheet, range: string) {
  sheet.mergeCells(range);
  const startCell = range.split(":")[0];
  const title = sheet.getCell(startCell);
  title.font = {
    name: "Microsoft YaHei",
    size: 18,
    bold: true,
    color: { argb: "FFFFFF" },
  };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: WORKBOOK_NAVY },
  };
  title.alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(Number(startCell.match(/\d+/)?.[0] ?? 1)).height = 32;
}

export function styleWorkbookHeader(row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = {
      name: "Microsoft YaHei",
      size: 10,
      bold: true,
      color: { argb: "FFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: WORKBOOK_BLUE },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });
}

export async function downloadWorkbook(workbook: ExcelJS.Workbook, filename: string) {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }
}
