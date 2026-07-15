import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { HorizontalCurveWorkbench } from "./horizontal-curve-workbench";

describe("HorizontalCurveWorkbench", () => {
  it("loads the supplied Excel example and shows principal stations", async () => {
    const user = userEvent.setup();
    render(<HorizontalCurveWorkbench />);

    await user.clear(screen.getByLabelText("圆曲线半径 R（m）"));
    await user.type(screen.getByLabelText("圆曲线半径 R（m）"), "300");
    await user.click(screen.getByRole("button", { name: "载入 Excel 例题" }));

    expect(screen.getByLabelText("圆曲线半径 R（m）")).toHaveValue(250);
    expect(screen.getByText("202.936 m")).toBeInTheDocument();
    expect(screen.getByText("K1+065.301")).toBeInTheDocument();
    expect(screen.getByText("K1+268.237")).toBeInTheDocument();
    expect(screen.getAllByText("通过").length).toBeGreaterThanOrEqual(4);
  });

  it("shows a Chinese error for invalid geometry", async () => {
    const user = userEvent.setup();
    render(<HorizontalCurveWorkbench />);

    await user.clear(screen.getByLabelText("转角（度）"));
    await user.type(screen.getByLabelText("转角（度）"), "1");
    await user.clear(screen.getByLabelText("转角（分）"));
    await user.type(screen.getByLabelText("转角（分）"), "0");
    await user.click(screen.getByRole("button", { name: "开始计算" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "当前转角不能形成有效圆曲线段",
    );
  });

  it("hides stale results as soon as an input changes", async () => {
    const user = userEvent.setup();
    render(<HorizontalCurveWorkbench />);

    expect(screen.getByText("202.936 m")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("圆曲线半径 R（m）"));

    expect(screen.queryByText("202.936 m")).not.toBeInTheDocument();
    expect(screen.getByText(/结果区不会展示无效或过期数值/)).toBeInTheDocument();
  });
});
