import {
  calculateVerticalCurve,
  formatStation,
  type VerticalCurveInput,
  type VerticalCurveResult,
} from "@/lib/vertical-curve";

interface VerticalCurveChartProps {
  result: VerticalCurveResult;
  input: VerticalCurveInput;
}

const WIDTH = 760;
const HEIGHT = 292;
const MARGIN = { top: 28, right: 32, bottom: 48, left: 66 };

export function VerticalCurveChart({
  result,
  input,
}: VerticalCurveChartProps) {
  const interval = result.length / 36;
  const stations = Array.from({ length: 37 }, (_, index) =>
    index === 36 ? result.evc.station : result.pvc.station + interval * index,
  );
  stations.push(result.pvi.station);
  const uniqueStations = [...new Set(stations.map((station) => station.toFixed(8)))]
    .map(Number)
    .sort((a, b) => a - b);

  const sampled = calculateVerticalCurve({
    ...input,
    stations: uniqueStations,
  });

  const tangentValues = [
    result.pvc.elevation,
    result.pvi.elevation,
    result.evc.elevation,
  ];
  const elevations = [
    ...sampled.points.map((point) => point.curveElevation),
    ...tangentValues,
  ];
  const rawMin = Math.min(...elevations);
  const rawMax = Math.max(...elevations);
  const padding = Math.max((rawMax - rawMin) * 0.14, 0.15);
  const yMin = rawMin - padding;
  const yMax = rawMax + padding;
  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (station: number) =>
    MARGIN.left +
    ((station - result.pvc.station) / (result.evc.station - result.pvc.station)) *
      plotWidth;
  const y = (elevation: number) =>
    MARGIN.top + ((yMax - elevation) / (yMax - yMin)) * plotHeight;
  const curvePath = sampled.points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"}${x(point.station).toFixed(2)} ${y(point.curveElevation).toFixed(2)}`,
    )
    .join(" ");
  const yTicks = Array.from({ length: 5 }, (_, index) =>
    yMin + ((yMax - yMin) * index) / 4,
  );

  return (
    <figure className="profile-chart">
      <div className="section-heading compact-heading">
        <div>
          <span className="eyebrow">纵断面示意</span>
          <h2>竖曲线与坡度切线</h2>
        </div>
        <div className="chart-legend" aria-label="图例">
          <span><i className="legend-curve" />竖曲线</span>
          <span><i className="legend-tangent" />坡度切线</span>
          <span><i className="legend-pvi" />变坡点</span>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-labelledby="profile-chart-title profile-chart-description"
      >
        <title id="profile-chart-title">道路竖曲线纵断面图</title>
        <desc id="profile-chart-description">
          从 {formatStation(result.pvc.station)} 到 {formatStation(result.evc.station)}，
          显示竖曲线、前后坡切线以及变坡点。
        </desc>
        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              className="chart-grid"
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
            />
            <text className="chart-tick" x={MARGIN.left - 10} y={y(tick) + 4} textAnchor="end">
              {tick.toFixed(2)}
            </text>
          </g>
        ))}
        <line
          className="chart-axis"
          x1={MARGIN.left}
          x2={WIDTH - MARGIN.right}
          y1={HEIGHT - MARGIN.bottom}
          y2={HEIGHT - MARGIN.bottom}
        />
        <path
          className="tangent-line"
          d={`M${x(result.pvc.station)} ${y(result.pvc.elevation)} L${x(result.pvi.station)} ${y(result.pvi.elevation)} L${x(result.evc.station)} ${y(result.evc.elevation)}`}
        />
        <path className="curve-line" d={curvePath} />
        {[
          { key: "PVC", point: result.pvc, className: "control-point" },
          { key: "PVI", point: result.pvi, className: "pvi-point" },
          { key: "EVC", point: result.evc, className: "control-point" },
        ].map(({ key, point, className }) => (
          <g key={key}>
            <circle className={className} cx={x(point.station)} cy={y(point.elevation)} r={key === "PVI" ? 5.5 : 4.5} />
            <text className="chart-label" x={x(point.station)} y={key === "PVI" ? y(point.elevation) - 13 : HEIGHT - 22} textAnchor="middle">
              {key}
            </text>
            {key !== "PVI" && (
              <text className="chart-station" x={x(point.station)} y={HEIGHT - 7} textAnchor="middle">
                {formatStation(point.station)}
              </text>
            )}
          </g>
        ))}
        <text className="chart-axis-title" transform={`translate(18 ${HEIGHT / 2}) rotate(-90)`} textAnchor="middle">
          设计高程（m）
        </text>
      </svg>
      <figcaption>图形按纵向自动放大以便核对，不能用于判断实际坡度外观比例。</figcaption>
    </figure>
  );
}
