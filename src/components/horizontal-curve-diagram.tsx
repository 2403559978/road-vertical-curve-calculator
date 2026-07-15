import { formatDecimal, formatStation } from "@/lib/engineering-format";
import type {
  HorizontalCurveInput,
  HorizontalCurveResult,
} from "@/lib/horizontal-curve";

interface HorizontalCurveDiagramProps {
  input: HorizontalCurveInput;
  result: HorizontalCurveResult;
}

const POINTS = [
  { code: "ZH", x: 118, y: 254, dx: -5, dy: 24 },
  { code: "HY", x: 220, y: 207, dx: -9, dy: 26 },
  { code: "QZ", x: 380, y: 172, dx: -11, dy: -16 },
  { code: "YH", x: 540, y: 207, dx: -9, dy: 26 },
  { code: "HZ", x: 642, y: 254, dx: -5, dy: 24 },
] as const;

export function HorizontalCurveDiagram({
  input,
  result,
}: HorizontalCurveDiagramProps) {
  return (
    <figure className="horizontal-diagram">
      <div className="section-heading compact-heading">
        <div>
          <span className="eyebrow">平面线形示意</span>
          <h2>缓和曲线—圆曲线—缓和曲线</h2>
        </div>
        <div className="diagram-metrics" aria-label="示意图参数">
          <span>R = {formatDecimal(input.radius, 0)} m</span>
          <span>Ls = {formatDecimal(input.transitionLength, 0)} m</span>
        </div>
      </div>
      <svg
        viewBox="0 0 760 330"
        role="img"
        aria-labelledby="horizontal-diagram-title horizontal-diagram-description"
      >
        <title id="horizontal-diagram-title">道路平曲线要素示意图</title>
        <desc id="horizontal-diagram-description">
          从 {formatStation(result.points[0].station, 3)} 到 {formatStation(result.points[4].station, 3)}，
          展示交点 JD、五个主点、两段缓和曲线和中央圆曲线。
        </desc>
        <path className="plan-tangent" d="M60 286 L380 48 L700 286" />
        <path className="plan-bisector" d="M380 48 L380 173" />
        <path className="plan-transition" d="M118 254 Q166 226 220 207" />
        <path className="plan-arc" d="M220 207 C304 175 456 175 540 207" />
        <path className="plan-transition" d="M540 207 Q594 226 642 254" />
        <path className="plan-angle" d="M344 75 Q380 98 416 75" />
        <text className="plan-angle-label" x="380" y="111" textAnchor="middle">
          α = {input.angleDegrees}°{input.angleMinutes}′{formatDecimal(input.angleSeconds, 0)}″
        </text>
        <g className="plan-jd">
          <circle cx="380" cy="48" r="5" />
          <text x="380" y="31" textAnchor="middle">JD</text>
        </g>
        {POINTS.map((point) => (
          <g className="plan-control" key={point.code}>
            <circle cx={point.x} cy={point.y} r={5} />
            <text x={point.x + point.dx} y={point.y + point.dy}>{point.code}</text>
          </g>
        ))}
        <text className="plan-segment" x="164" y="218" transform="rotate(-24 164 218)">Ls</text>
        <text className="plan-segment" x="380" y="188" textAnchor="middle">圆曲线 Lc</text>
        <text className="plan-segment" x="596" y="218" transform="rotate(24 596 218)">Ls</text>
        <text className="plan-radius" x="392" y="145">R</text>
      </svg>
      <figcaption>示意图用于核对要素关系，不按实际半径比例绘制，不能替代施工坐标放样。</figcaption>
    </figure>
  );
}
