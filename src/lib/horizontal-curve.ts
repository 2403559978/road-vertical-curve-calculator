import { assertFinite } from "./engineering-format";

export const HORIZONTAL_CURVE_VERSION = "1.0.0" as const;
export const HORIZONTAL_CURVE_FORMULA_VERSION =
  `horizontal-curve-symmetric-v${HORIZONTAL_CURVE_VERSION}` as const;
export const HORIZONTAL_CURVE_CLOSURE_TOLERANCE = 1e-9;

export interface HorizontalCurveInput {
  intersectionStation: number;
  radius: number;
  transitionLength: number;
  angleDegrees: number;
  angleMinutes: number;
  angleSeconds: number;
}

export type HorizontalPointCode = "ZH" | "HY" | "QZ" | "YH" | "HZ";

export interface HorizontalCurveControlPoint {
  code: HorizontalPointCode;
  name: string;
  station: number;
}

export interface HorizontalCurveClosure {
  label: string;
  error: number;
}

export interface HorizontalCurveResult {
  deflectionRadians: number;
  transitionAngleRadians: number;
  transitionAngleDegrees: number;
  tangentCorrection: number;
  shift: number;
  tangentLength: number;
  circularLength: number;
  totalLength: number;
  externalDistance: number;
  tangentDifference: number;
  points: HorizontalCurveControlPoint[];
  closures: HorizontalCurveClosure[];
  formulaVersion: typeof HORIZONTAL_CURVE_FORMULA_VERSION;
}

export const HORIZONTAL_CURVE_EXAMPLE: HorizontalCurveInput = {
  intersectionStation: 1168.58,
  radius: 250,
  transitionLength: 70,
  angleDegrees: 30,
  angleMinutes: 28,
  angleSeconds: 0,
};

function assertIntegerRange(label: string, value: number, minimum: number, maximum: number) {
  assertFinite(label, value);
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${label}必须是 ${minimum}–${maximum} 之间的整数`);
  }
}

export function calculateHorizontalCurve(
  input: HorizontalCurveInput,
): HorizontalCurveResult {
  assertFinite("交点桩号", input.intersectionStation);
  if (input.intersectionStation < 0) {
    throw new Error("交点桩号不能为负数");
  }

  assertFinite("圆曲线半径", input.radius);
  if (input.radius <= 0) {
    throw new Error("圆曲线半径必须大于 0");
  }

  assertFinite("缓和曲线长度", input.transitionLength);
  if (input.transitionLength <= 0) {
    throw new Error("缓和曲线长度必须大于 0");
  }

  assertIntegerRange("转角度", input.angleDegrees, 0, 180);
  assertIntegerRange("转角分", input.angleMinutes, 0, 59);
  assertFinite("转角秒", input.angleSeconds);
  if (input.angleSeconds < 0 || input.angleSeconds >= 60) {
    throw new Error("转角秒必须大于等于 0 且小于 60");
  }

  const totalDegrees =
    input.angleDegrees + input.angleMinutes / 60 + input.angleSeconds / 3600;
  if (totalDegrees <= 0 || totalDegrees >= 180) {
    throw new Error("总转角必须大于 0° 且小于 180°");
  }

  const deflectionRadians = (totalDegrees * Math.PI) / 180;
  const transitionAngleRadians = input.transitionLength / (2 * input.radius);
  const transitionAngleDegrees = (transitionAngleRadians * 180) / Math.PI;
  const circularAngle = deflectionRadians - 2 * transitionAngleRadians;
  if (circularAngle <= 0) {
    throw new Error("当前转角不能形成有效圆曲线段，请增大转角或减小缓和曲线长度");
  }

  const transitionLengthCubed = input.transitionLength ** 3;
  const tangentCorrection =
    input.transitionLength / 2 - transitionLengthCubed / (240 * input.radius ** 2);
  const shift =
    input.transitionLength ** 2 / (24 * input.radius) -
    input.transitionLength ** 4 / (2688 * input.radius ** 3);
  const tangentLength =
    (input.radius + shift) * Math.tan(deflectionRadians / 2) + tangentCorrection;
  const circularLength = circularAngle * input.radius;
  const totalLength = circularLength + 2 * input.transitionLength;
  const externalDistance =
    (input.radius + shift) / Math.cos(deflectionRadians / 2) - input.radius;
  const tangentDifference = 2 * tangentLength - totalLength;

  const zh = input.intersectionStation - tangentLength;
  if (zh < 0) {
    throw new Error("交点桩号必须不小于切线长，否则 ZH 桩号为负");
  }
  const hy = zh + input.transitionLength;
  const qz = zh + totalLength / 2;
  const yh = hy + circularLength;
  const hz = yh + input.transitionLength;

  const points: HorizontalCurveControlPoint[] = [
    { code: "ZH", name: "直缓点", station: zh },
    { code: "HY", name: "缓圆点", station: hy },
    { code: "QZ", name: "曲中点", station: qz },
    { code: "YH", name: "圆缓点", station: yh },
    { code: "HZ", name: "缓直点", station: hz },
  ];
  const closures: HorizontalCurveClosure[] = [
    { label: "QZ = HZ − L/2", error: qz - (hz - totalLength / 2) },
    {
      label: "JD = QZ + J/2",
      error: input.intersectionStation - (qz + tangentDifference / 2),
    },
    { label: "YH = HY + Lc", error: yh - (hy + circularLength) },
    { label: "HZ − ZH = L", error: hz - zh - totalLength },
  ];

  return {
    deflectionRadians,
    transitionAngleRadians,
    transitionAngleDegrees,
    tangentCorrection,
    shift,
    tangentLength,
    circularLength,
    totalLength,
    externalDistance,
    tangentDifference,
    points,
    closures,
    formulaVersion: HORIZONTAL_CURVE_FORMULA_VERSION,
  };
}
