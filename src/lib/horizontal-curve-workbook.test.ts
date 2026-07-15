import { describe, expect, it } from "vitest";

import {
  calculateHorizontalCurve,
  HORIZONTAL_CURVE_EXAMPLE,
} from "./horizontal-curve";
import { buildHorizontalCurveWorkbook } from "./horizontal-curve-workbook";

describe("buildHorizontalCurveWorkbook", () => {
  it("exports inputs, elements, principal stations and closure checks", async () => {
    const result = calculateHorizontalCurve(HORIZONTAL_CURVE_EXAMPLE);
    const workbook = buildHorizontalCurveWorkbook({
      input: HORIZONTAL_CURVE_EXAMPLE,
      result,
    });

    const summary = workbook.getWorksheet("计算摘要");
    const points = workbook.getWorksheet("主点桩号");
    const checks = workbook.getWorksheet("闭合检查");
    expect(summary?.getCell("A1").value).toBe("道路平曲线计算书");
    expect(summary?.getCell("B2").value).toBe(
      "horizontal-curve-symmetric-v1.0.0",
    );
    expect(summary?.getCell("B12").value).toBeCloseTo(result.totalLength, 9);
    expect(summary?.getCell("A16").value).toBe("生成时间");
    expect(summary?.getCell("B16").value).toBeInstanceOf(Date);
    expect(points?.getCell("A3").value).toBe("代号");
    expect(points?.getCell("A4").value).toBe("ZH");
    expect(points?.getCell("B8").value).toBe("缓直点");
    expect(points?.getCell("C4").value).toBe("K1+065.301");
    expect(checks?.getCell("A3").value).toBe("关系");
    expect(checks?.getCell("D4").value).toBe("通过");
    expect(summary?.getCell("A1").font.bold).toBe(true);
    expect(summary?.getCell("A1").font.color).toEqual({ argb: "FFFFFF" });

    const buffer = await workbook.xlsx.writeBuffer();
    expect(buffer.byteLength).toBeGreaterThan(5_000);
  });
});
