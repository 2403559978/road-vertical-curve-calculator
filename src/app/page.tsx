import { VerticalCurveWorkbench } from "@/components/vertical-curve-workbench";
import { VERTICAL_CURVE_FORMULA_VERSION } from "@/lib/vertical-curve";

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <div className="header-mark" aria-hidden="true"><span>R</span><i /></div>
        <div>
          <p>道路勘测设计 · 纵断面计算</p>
          <h1>道路竖曲线计算器</h1>
          <span>确定性公式 · 单位校核 · 完整计算过程</span>
        </div>
        <div className="header-reference">
          <span>公式版本</span>
          <strong>VC {VERTICAL_CURVE_FORMULA_VERSION}</strong>
        </div>
      </header>
      <VerticalCurveWorkbench />
      <footer className="site-footer">
        <p>本工具用于课程学习、作业复核与方案预估，不替代正式工程设计与专业审查。</p>
        <span>依据《道路勘测设计》第三章例 3-10、3-11 校核</span>
      </footer>
    </main>
  );
}
