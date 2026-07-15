import { describe, expect, it } from "vitest";

import { calculateVerticalCurve } from "./vertical-curve";
import { buildVerticalCurveWorkbook } from "./export-workbook";

describe("buildVerticalCurveWorkbook", () => {
  it("builds an auditable workbook for textbook example 3-11", async () => {
    const input = {
      radius: 1800,
      gradeInPercent: -2.5,
      gradeOutPercent: 1.5,
      pviStation: 1520,
      pviElevation: 429,
      stations: [1500, 1520, 1515],
    };
    const result = calculateVerticalCurve(input);

    const workbook = buildVerticalCurveWorkbook({ input, result });
    const summary = workbook.getWorksheet("计算摘要");
    const points = workbook.getWorksheet("逐点结果");

    expect(summary).toBeDefined();
    expect(points).toBeDefined();
    expect(summary?.getCell("B5").value).toBe(1800);
    expect(summary?.getCell("B10").formula).toBe("B5*ABS(B9)");
    expect(summary?.getCell("B10").result).toBe(72);
    expect(summary?.getCell("B15").result).toBeCloseTo(429.36, 6);
    expect(points?.getCell("A3").value).toBe("K1+500.00");
    expect(points?.getCell("E3").value).toBeCloseTo(429.571111, 6);
    expect(summary?.getCell("A1").font.bold).toBe(true);
    expect(summary?.getCell("A1").font.color).toEqual({ argb: "FFFFFF" });

    const buffer = await workbook.xlsx.writeBuffer();
    expect(buffer.byteLength).toBeGreaterThan(5_000);
  });
});
