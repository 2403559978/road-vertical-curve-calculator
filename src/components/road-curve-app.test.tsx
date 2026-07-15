import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { RoadCurveApp } from "./road-curve-app";

describe("RoadCurveApp", () => {
  it("keeps vertical curve as the default and switches to horizontal curve", async () => {
    const user = userEvent.setup();
    render(<RoadCurveApp />);

    expect(
      screen.getByRole("heading", { name: "道路竖曲线计算器" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "竖曲线计算" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "平曲线计算" }));

    expect(
      screen.getByRole("heading", { name: "道路平曲线计算器" }),
    ).toBeInTheDocument();
    expect(screen.getByText("horizontal-curve-symmetric-v1.0.0")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "平曲线计算" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
