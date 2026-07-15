# 道路竖曲线计算器

面向《道路勘测设计》课程的确定性工程计算网页。支持凸形、凹形竖曲线正算，中点高程约束反算半径，纵断面示意、完整公式过程、逐点高程表、打印和 Excel 计算书导出。

教材例 3-10、3-11 已作为黄金测试数据。计算核心使用统一公式：

```text
H(x) = H₀ + i₁x + (i₂ − i₁)x² / (2L)
```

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
pnpm lint
pnpm build
```

## GitHub Pages 公开发布

仓库包含 `.github/workflows/deploy-pages.yml`。代码推送到 GitHub 公开仓库的 `main` 分支后，GitHub Actions 会运行 `pnpm build:pages`，将 `out/` 中的静态网站发布到 GitHub Pages。

首次发布时，在仓库的 `Settings → Pages` 中将 `Source` 设为 `GitHub Actions`。之后每次推送到 `main` 都会自动更新公开网站。

## 主要目录

- `src/lib/vertical-curve.ts`：无界面依赖的确定性计算核心。
- `src/components/vertical-curve-workbench.tsx`：参数输入、结果与导出交互。
- `src/components/vertical-curve-chart.tsx`：纵断面 SVG 示意图。
- `src/lib/export-workbook.ts`：Excel 计算书生成。
- `docs/superpowers/`：产品设计与实施计划。

本工具用于课程学习、作业复核与方案预估，不替代正式工程设计与专业审查。
