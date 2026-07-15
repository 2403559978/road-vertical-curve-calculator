import { describe, expect, it } from "vitest";

import {
  formatDecimal,
  formatStation,
  parseNumericInput,
  parseStation,
} from "./engineering-format";

describe("engineering formatting", () => {
  it("parses equivalent road station notations", () => {
    expect(parseStation("K1+168.58")).toBe(1168.58);
    expect(parseStation("1+168.58")).toBe(1168.58);
    expect(parseStation("1168.58")).toBe(1168.58);
  });

  it("formats stations with selectable precision", () => {
    expect(formatStation(1168.58)).toBe("K1+168.58");
    expect(formatStation(1168.58, 3)).toBe("K1+168.580");
  });

  it("rejects malformed or negative stations", () => {
    expect(() => parseStation("K1+1000")).toThrow("加号后的米数必须小于 1000");
    expect(() => parseStation("-1")).toThrow("桩号格式应为 K1+520.00 或 1520");
  });

  it("rounds textbook half values away from zero", () => {
    expect(formatDecimal(780.4425, 3)).toBe("780.443");
    expect(formatDecimal(-0.4425, 3)).toBe("-0.443");
  });

  it("parses finite form numbers and rejects blank values", () => {
    expect(parseNumericInput("半径", "250.5")).toBe(250.5);
    expect(() => parseNumericInput("半径", " ")).toThrow("半径必须是有效数字");
  });
});
