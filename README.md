# 道路曲线工程计算器

面向《道路勘测设计》课程的确定性工程计算网页，可在同一页面切换竖曲线和平曲线计算。所有核心数值均由本地 TypeScript 公式产生，不调用 AI 猜测工程结果。

公开网址：[https://2403559978.github.io/road-vertical-curve-calculator/](https://2403559978.github.io/road-vertical-curve-calculator/)

## 功能

### 竖曲线

支持凸形、凹形竖曲线正算，中点高程约束反算半径，纵断面示意、完整公式过程、逐点高程表、打印和 Excel 计算书导出。教材例 3-10、3-11 已作为黄金测试数据。

竖曲线高程使用统一公式：

```text
H(x) = H₀ + i₁x + (i₂ − i₁)x² / (2L)
```

### 平曲线

支持对称型“缓和曲线—圆曲线—缓和曲线”计算：

- 输入交点桩号 `JD`、半径 `R`、单侧缓和曲线长 `Ls` 和转角度分秒。
- 计算 `q、p、β₀、T、L、Lc、E、J`。
- 输出 `ZH、HY、QZ、YH、HZ` 五个主点桩号及四组闭合检查。
- 展示公式代入、响应式 SVG 示意图，并导出 Excel 计算书。

平曲线黄金案例来自用户提供的 Excel：`JD=K1+168.58`、`R=250 m`、`Ls=70 m`、`α=30°28′00″`。使用精确 π 时，三位小数结果为 `L=202.936 m`、`ZH=K1+065.301`、`HZ=K1+268.237`。

首版不包含任意桩号 `X/Y` 坐标和详细放样点表。

## 本地运行

需要 Node.js 与 pnpm：

```bash
pnpm install
pnpm dev
```

浏览器打开 `http://localhost:3000`。

## 质量检查

```bash
pnpm test --run
pnpm exec tsc --noEmit
pnpm lint
pnpm build
pnpm build:pages
```

## GitHub Pages 公开发布

仓库包含 `.github/workflows/deploy-pages.yml`。代码推送到 GitHub 公开仓库的 `main` 分支后，GitHub Actions 会运行 `pnpm build:pages`，将 `out/` 中的静态网站发布到 GitHub Pages。

首次发布时，在仓库的 `Settings → Pages` 中将 `Source` 设为 `GitHub Actions`。之后每次推送到 `main` 都会自动更新公开网站。

## 主要目录

- `src/lib/vertical-curve.ts`：竖曲线确定性计算核心。
- `src/lib/horizontal-curve.ts`：平曲线确定性计算核心。
- `src/lib/engineering-format.ts`：共享小数与桩号解析、格式化。
- `src/components/vertical-curve-workbench.tsx`：参数输入、结果与导出交互。
- `src/components/horizontal-curve-workbench.tsx`：平曲线参数、要素、主点和闭合检查。
- `src/components/vertical-curve-chart.tsx`：纵断面 SVG 示意图。
- `src/components/horizontal-curve-diagram.tsx`：平面线形 SVG 示意图。
- `src/lib/export-workbook.ts`：Excel 计算书生成。
- `src/lib/horizontal-curve-workbook.ts`：平曲线 Excel 计算书生成。
- `docs/superpowers/`：产品设计与实施计划。

本工具用于课程学习、作业复核与方案预估，不替代正式工程设计与专业审查。
