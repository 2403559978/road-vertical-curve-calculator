import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { VerticalCurveWorkbench } from "./vertical-curve-workbench";

describe("VerticalCurveWorkbench", () => {
  it("loads and calculates textbook example 3-11", async () => {
    const user = userEvent.setup();
    render(<VerticalCurveWorkbench />);

    await user.click(screen.getByRole("button", { name: "载入例 3-11" }));

    expect(screen.getByLabelText("竖曲线半径 R（m）")).toHaveValue(1800);
    expect(screen.getAllByText("K1+484.00").length).toBeGreaterThan(0);
    expect(screen.getByText("429.571")).toBeInTheDocument();
  });

  it("switches to radius solving mode and recommends 1800 m", async () => {
    const user = userEvent.setup();
    render(<VerticalCurveWorkbench />);

    await user.click(screen.getByRole("button", { name: "反算半径" }));

    expect(screen.getByText("1500.00–2000.00 m")).toBeInTheDocument();
    expect(screen.getByText("推荐 1800 m")).toBeInTheDocument();
  });

  it("rejects a blank grade before inverse calculation", async () => {
    const user = userEvent.setup();
    render(<VerticalCurveWorkbench />);

    await user.clear(screen.getByLabelText("前坡 i₁（%）"));
    await user.click(screen.getByRole("button", { name: "反算半径" }));

    expect(screen.getByRole("alert")).toHaveTextContent("前坡必须是有效数字");
  });
});
