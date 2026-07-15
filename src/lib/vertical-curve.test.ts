import { describe, expect, it } from "vitest";

import {
  calculateVerticalCurve,
  formatDecimal,
  formatStation,
  parseStation,
  solveRadiusRange,
} from "./vertical-curve";

describe("engineering number formatting", () => {
  it("rounds textbook half values away from zero", () => {
    expect(formatDecimal(780.4425, 3)).toBe("780.443");
    expect(formatDecimal(-0.4425, 3)).toBe("-0.443");
  });
});

describe("calculateVerticalCurve", () => {
  it("reproduces textbook example 3-10", () => {
    const result = calculateVerticalCurve({
      radius: 5000,
      gradeInPercent: 0.8,
      gradeOutPercent: 5,
      pviStation: 25460,
      pviElevation: 780.72,
      stations: [25355, 25400, 25460, 25500, 25565],
    });

    expect(result.curveType).toBe("sag");
    expect(result.length).toBeCloseTo(210, 8);
    expect(result.tangent).toBeCloseTo(105, 8);
    expect(result.pvc.station).toBeCloseTo(25355, 8);
    expect(result.evc.station).toBeCloseTo(25565, 8);
    expect(result.points.map((point) => point.curveElevation)).toEqual([
      expect.closeTo(779.88, 5),
      expect.closeTo(780.4425, 5),
      expect.closeTo(781.8225, 5),
      expect.closeTo(783.1425, 5),
      expect.closeTo(785.97, 5),
    ]);
  });

  it("reproduces textbook example 3-11 with the selected 1800 m radius", () => {
    const result = calculateVerticalCurve({
      radius: 1800,
      gradeInPercent: -2.5,
      gradeOutPercent: 1.5,
      pviStation: 1520,
      pviElevation: 429,
      stations: [1500, 1520, 1515],
    });

    expect(result.curveType).toBe("sag");
    expect(result.length).toBeCloseTo(72, 8);
    expect(result.tangent).toBeCloseTo(36, 8);
    expect(result.pvc.station).toBeCloseTo(1484, 8);
    expect(result.pvc.elevation).toBeCloseTo(429.9, 8);
    expect(result.points.map((point) => point.curveElevation)).toEqual([
      expect.closeTo(429.571111111, 6),
      expect.closeTo(429.36, 6),
      expect.closeTo(429.391944444, 6),
    ]);
  });

  it("uses a negative quadratic correction for a crest curve", () => {
    const result = calculateVerticalCurve({
      radius: 2000,
      gradeInPercent: 4,
      gradeOutPercent: -2,
      pviStation: 1000,
      pviElevation: 100,
      stations: [940, 1000, 1060],
    });

    expect(result.curveType).toBe("crest");
    expect(result.externalDistance).toBeCloseTo(0.9, 8);
    expect(result.midpointCorrection).toBeCloseTo(-0.9, 8);
    expect(result.points[1].curveElevation).toBeCloseTo(99.1, 8);
    expect(result.points[2].curveElevation).toBeCloseTo(98.8, 8);
  });

  it("rejects target stations outside the vertical curve", () => {
    expect(() =>
      calculateVerticalCurve({
        radius: 1800,
        gradeInPercent: -2.5,
        gradeOutPercent: 1.5,
        pviStation: 1520,
        pviElevation: 429,
        stations: [1400],
      }),
    ).toThrow("目标桩号必须位于竖曲线起点和终点之间");
  });
});

describe("station notation", () => {
  it("parses common Chinese road station formats", () => {
    expect(parseStation("K25+460.00")).toBe(25460);
    expect(parseStation("1+520")).toBe(1520);
    expect(parseStation("1520")).toBe(1520);
  });

  it("formats a numeric station as Kx+xxx.xx", () => {
    expect(formatStation(1520)).toBe("K1+520.00");
    expect(formatStation(25460)).toBe("K25+460.00");
  });
});

describe("solveRadiusRange", () => {
  it("solves the radius interval and recommendation in example 3-11", () => {
    const result = solveRadiusRange({
      gradeInPercent: -2.5,
      gradeOutPercent: 1.5,
      pviElevation: 429,
      midpointElevationMin: 429.3,
      midpointElevationMax: 429.4,
    });

    expect(result.minimum).toBeCloseTo(1500, 8);
    expect(result.maximum).toBeCloseTo(2000, 8);
    expect(result.recommended).toBe(1800);
  });

  it("rejects a midpoint range on the wrong side of the PVI", () => {
    expect(() =>
      solveRadiusRange({
        gradeInPercent: 4,
        gradeOutPercent: -2,
        pviElevation: 100,
        midpointElevationMin: 100.2,
        midpointElevationMax: 100.4,
      }),
    ).toThrow("中点高程范围与凸形竖曲线方向冲突");
  });
});
