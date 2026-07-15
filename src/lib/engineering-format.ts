export function assertFinite(label: string, value: number) {
  if (!Number.isFinite(value)) {
    throw new Error(`${label}必须是有效数字`);
  }
}

export function parseNumericInput(label: string, value: string): number {
  if (value.trim() === "") {
    throw new Error(`${label}必须是有效数字`);
  }
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new Error(`${label}必须是有效数字`);
  }
  return number;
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

export function formatStation(station: number, fractionDigits = 2): string {
  assertFinite("桩号", station);
  if (station < 0) {
    throw new Error("桩号不能为负数");
  }
  if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 6) {
    throw new Error("桩号小数位数必须是 0–6 之间的整数");
  }

  const factor = 10 ** fractionDigits;
  const rounded = Math.round(station * factor) / factor;
  const kilometers = Math.floor(rounded / 1000);
  const meters = rounded - kilometers * 1000;
  const width = fractionDigits === 0 ? 3 : 4 + fractionDigits;
  return `K${kilometers}+${meters.toFixed(fractionDigits).padStart(width, "0")}`;
}
