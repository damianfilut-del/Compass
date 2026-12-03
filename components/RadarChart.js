import { CONTENT } from "../lib/content";

// Spider graph of maturity per principle on the 1-4 scale (centre = 1, edge = 4).
export default function RadarChart({ perPrinciple }) {
  const cx = 150, cy = 140, R = 100;
  const n = CONTENT.principles.length;
  const angleOf = (i) => -Math.PI / 2 + i * ((2 * Math.PI) / n);
  const pts = CONTENT.principles.map((p, i) => {
    const val = perPrinciple[p.id];
    const frac = val === null || val === undefined ? 0 : (val - 1) / 3;
    const angle = angleOf(i);
    return {
      x: cx + R * frac * Math.cos(angle),
      y: cy + R * frac * Math.sin(angle),
      labelX: cx + (R + 30) * Math.cos(angle),
      labelY: cy + (R + 30) * Math.sin(angle),
      name: p.short || p.name,
      val,
    };
  });
  const ringPts = (frac) =>
    CONTENT.principles
      .map((p, i) => `${cx + R * frac * Math.cos(angleOf(i))},${cy + R * frac * Math.sin(angleOf(i))}`)
      .join(" ");
  const dataPoly = pts.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg viewBox="0 0 300 300" width="100%" height="300" style={{ maxWidth: 360, display: "block", margin: "0 auto" }}>
      {[1 / 3, 2 / 3, 1].map((f) => (
        <polygon key={f} points={ringPts(f)} fill="none" stroke="#e4e1d8" strokeWidth="1" />
      ))}
      {CONTENT.principles.map((p, i) => (
        <line
          key={p.id}
          x1={cx} y1={cy}
          x2={cx + R * Math.cos(angleOf(i))} y2={cy + R * Math.sin(angleOf(i))}
          stroke="#e4e1d8" strokeWidth="1"
        />
      ))}
      <polygon points={dataPoly} fill="#185FA5" fillOpacity="0.18" stroke="#185FA5" strokeWidth="2" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#185FA5" />
      ))}
      {pts.map((p, i) => (
        <g key={i}>
          <text x={p.labelX} y={p.labelY} fontSize="11" textAnchor="middle" fill="#5f5e5a">{p.name}</text>
          <text x={p.labelX} y={p.labelY + 13} fontSize="11" textAnchor="middle" fill="#185FA5" fontWeight="600">
            {p.val === null || p.val === undefined ? "—" : p.val.toFixed(1)}
          </text>
        </g>
      ))}
    </svg>
  );
}
