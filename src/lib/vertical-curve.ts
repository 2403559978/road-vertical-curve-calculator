export type CurveType = "sag" | "crest";
export const VERTICAL_CURVE_FORMULA_VERSION = "1.0.0" as const;

export interface VerticalCurveInput {
  radius: number;
  gradeInPercent: number;
  gradeOutPercent: number;
  pviStation: number;
  pviElevation: number;
  stations: number[];
}

export interface CurveControlPoint {
  station: number;
  elevation: number;
}

export interface CurvePoint {
  station: number;
  distanceFromPvc: number;
  tangentElevation: number;
  correction: number;
  curveElevation: number;
}

export interface VerticalCurveResult {
  curveType: CurveType;
  deltaGradePercent: number;
  length: number;
  tangent: number;
  externalDistance: number;
  midpointCorrection: number;
  pvc: CurveControlPoint;
  pvi: CurveControlPoint;
  evc: CurveControlPoint;
  points: CurvePoint[];
  formulaVersion: typeof VERTICAL_CURVE_FORMULA_VERSION;
}

export interface RadiusConstraintInput {
  gradeInPercent: number;
  gradeOutPercent: number;
  pviElevation: number;
  midpointElevationMin: number;
  midpointElevationMax: number;
}

export interface RadiusRangeResult {
  curveType: CurveType;
  minimum: number;
  maximum: number;
  recommended: number;
}

function assertFinite(label: string, value: number) {
  if (!Number.isFinite(value)) {
    throw new Error(`${label}必须是有效数字`);
  }
}

export function formatDecimal(value: number, fractionDigits: number): string {
  assertFinite("数值", value);
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 10) {
    throw new Error("小数位数必须是 0–10 之间的整数");
  }

  const magnitude = Math.abs(value);
  const factor = 10 ** fractionDigits;
  const nudge = Number.EPSILON * Math.max(1, magnitude);
  const rounded = Math.sign(value) * Math.round((magnitude + nudge) * factor) / factor;
  return rounded.toFixed(fractionDigits);
}

export function parseStation(text: string): number {
  const normalized = text.trim().toUpperCase().replaceAll(" ", "");
  const stationMatch = normalized.match(/^K?(\d+)\+(\d+(?:\.\d+)?)$/);

  if (stationMatch) {
    const kilometers = Number(stationMatch[1]);
    const meters = Number(stationMatch[2]);
    if (meters >= 1000) {
      throw new Error("加号后的米数必须小于 1000");
    }
    return kilometers * 1000 + meters;
  }

  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new Error("桩号格式应为 K1+520.00 或 1520");
  }
  return numeric;
}

export function formatStation(station: number): string {
  assertFinite("桩号", station);
  if (station < 0) {
    throw new Error("桩号不能为负数");
  }

  const rounded = Math.round(station * 100) / 100;
  const kilometers = Math.floor(rounded / 1000);
  const meters = rounded - kilometers * 1000;
  return `K${kilometers}+${meters.toFixed(2).padStart(6, "0")}`;
}

export function solveRadiusRange(
  input: RadiusConstraintInput,
): RadiusRangeResult {
  assertFinite("前坡", input.gradeInPercent);
  assertFinite("后坡", input.gradeOutPercent);
  assertFinite("变坡点高程", input.pviElevation);
  assertFinite("中点最低高程", input.midpointElevationMin);
  assertFinite("中点最高高程", input.midpointElevationMax);

  if (input.midpointElevationMin > input.midpointElevationMax) {
    throw new Error("中点最低高程不能高于最高高程");
  }

  const deltaGrade =
    (input.gradeOutPercent - input.gradeInPercent) / 100;
  if (Math.abs(deltaGrade) < Number.EPSILON) {
    throw new Error("前坡与后坡不能相同");
  }

  const curveType: CurveType = deltaGrade > 0 ? "sag" : "crest";
  const direction = Math.sign(deltaGrade);
  const directedOffsets = [
    direction * (input.midpointElevationMin - input.pviElevation),
    direction * (input.midpointElevationMax - input.pviElevation),
  ];

  if (directedOffsets.some((offset) => offset <= 0)) {
    throw new Error(
      `中点高程范围与${curveType === "sag" ? "凹形" : "凸形"}竖曲线方向冲突`,
    );
  }

  const offsetMinimum = Math.min(...directedOffsets);
  const offsetMaximum = Math.max(...directedOffsets);
  const gradeSquare = Math.abs(deltaGrade) ** 2;
  const minimum = (8 * offsetMinimum) / gradeSquare;
  const maximum = (8 * offsetMaximum) / gradeSquare;
  const middle = (minimum + maximum) / 2;
  const roundedMiddle = Math.round((middle + 1e-9) / 100) * 100;
  const recommended = Math.min(maximum, Math.max(minimum, roundedMiddle));

  return { curveType, minimum, maximum, recommended };
}

export function calculateVerticalCurve(
  input: VerticalCurveInput,
): VerticalCurveResult {
  assertFinite("竖曲线半径", input.radius);
  assertFinite("前坡", input.gradeInPercent);
  assertFinite("后坡", input.gradeOutPercent);
  assertFinite("变坡点桩号", input.pviStation);
  assertFinite("变坡点高程", input.pviElevation);

  if (input.radius <= 0) {
    throw new Error("竖曲线半径必须大于 0");
  }

  const gradeIn = input.gradeInPercent / 100;
  const gradeOut = input.gradeOutPercent / 100;
  const deltaGrade = gradeOut - gradeIn;

  if (Math.abs(deltaGrade) < Number.EPSILON) {
    throw new Error("前坡与后坡不能相同");
  }

  const length = input.radius * Math.abs(deltaGrade);
  const tangent = length / 2;
  const pvcStation = input.pviStation - tangent;
  const evcStation = input.pviStation + tangent;
  const pvcElevation = input.pviElevation - gradeIn * tangent;
  const evcElevation = input.pviElevation + gradeOut * tangent;
  const externalDistance = (tangent ** 2) / (2 * input.radius);
  const midpointCorrection = Math.sign(deltaGrade) * externalDistance;

  const points = input.stations.map((station) => {
    assertFinite("目标桩号", station);
    if (station < pvcStation - 1e-8 || station > evcStation + 1e-8) {
      throw new Error("目标桩号必须位于竖曲线起点和终点之间");
    }

    const distanceFromPvc = station - pvcStation;
    const curveElevation =
      pvcElevation +
      gradeIn * distanceFromPvc +
      (deltaGrade * distanceFromPvc ** 2) / (2 * length);
    const tangentElevation =
      station <= input.pviStation
        ? pvcElevation + gradeIn * distanceFromPvc
        : input.pviElevation + gradeOut * (station - input.pviStation);

    return {
      station,
      distanceFromPvc,
      tangentElevation,
      correction: curveElevation - tangentElevation,
      curveElevation,
    };
  });

  return {
    curveType: deltaGrade > 0 ? "sag" : "crest",
    deltaGradePercent: input.gradeOutPercent - input.gradeInPercent,
    length,
    tangent,
    externalDistance,
    midpointCorrection,
    pvc: { station: pvcStation, elevation: pvcElevation },
    pvi: { station: input.pviStation, elevation: input.pviElevation },
    evc: { station: evcStation, elevation: evcElevation },
    points,
    formulaVersion: VERTICAL_CURVE_FORMULA_VERSION,
  };
}
