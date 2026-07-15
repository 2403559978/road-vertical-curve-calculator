import { describe, expect, it } from "vitest";

import {
  calculateHorizontalCurve,
  HORIZONTAL_CURVE_CLOSURE_TOLERANCE,
  HORIZONTAL_CURVE_EXAMPLE,
} from "./horizontal-curve";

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
    expect(result.points.map(({ code, station }) => [code, station])).toEqual([
      ["ZH", expect.closeTo(1065.3009268172, 8)],
      ["HY", expect.closeTo(1135.3009268172, 8)],
      ["QZ", expect.closeTo(1166.7688824973, 8)],
      ["YH", expect.closeTo(1198.2368381775, 8)],
      ["HZ", expect.closeTo(1268.2368381775, 8)],
    ]);
    expect(result.formulaVersion).toBe("horizontal-curve-symmetric-v1.0.0");
  });

  it("closes the principal station equations", () => {
    const result = calculateHorizontalCurve(HORIZONTAL_CURVE_EXAMPLE);

    expect(result.closures).toHaveLength(4);
    expect(
      result.closures.every(
        ({ error }) => Math.abs(error) <= HORIZONTAL_CURVE_CLOSURE_TOLERANCE,
      ),
    ).toBe(true);
  });

  it("rejects non-positive radius and transition length", () => {
    expect(() =>
      calculateHorizontalCurve({ ...HORIZONTAL_CURVE_EXAMPLE, radius: 0 }),
    ).toThrow("圆曲线半径必须大于 0");
    expect(() =>
      calculateHorizontalCurve({ ...HORIZONTAL_CURVE_EXAMPLE, transitionLength: -1 }),
    ).toThrow("缓和曲线长度必须大于 0");
  });

  it("rejects invalid degree-minute-second angles", () => {
    expect(() =>
      calculateHorizontalCurve({ ...HORIZONTAL_CURVE_EXAMPLE, angleMinutes: 60 }),
    ).toThrow("转角分必须是 0–59 之间的整数");
    expect(() =>
      calculateHorizontalCurve({ ...HORIZONTAL_CURVE_EXAMPLE, angleSeconds: 60 }),
    ).toThrow("转角秒必须大于等于 0 且小于 60");
    expect(() =>
      calculateHorizontalCurve({ ...HORIZONTAL_CURVE_EXAMPLE, angleDegrees: 180 }),
    ).toThrow("总转角必须大于 0° 且小于 180°");
  });

  it("rejects geometry without a positive circular arc", () => {
    expect(() =>
      calculateHorizontalCurve({
        ...HORIZONTAL_CURVE_EXAMPLE,
        angleDegrees: 1,
        angleMinutes: 0,
      }),
    ).toThrow("当前转角不能形成有效圆曲线段");
  });

  it("rejects a negative ZH station", () => {
    expect(() =>
      calculateHorizontalCurve({
        ...HORIZONTAL_CURVE_EXAMPLE,
        intersectionStation: 50,
      }),
    ).toThrow("交点桩号必须不小于切线长");
  });
});
