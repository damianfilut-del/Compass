import { CONTENT } from "../lib/content";

export default function RadarChart({ perPrinciple }) {
  const cx = 140, cy = 140, R = 105;
  const n = CONTENT.principles.length;
  const pts = CONTENT.principles.map((p, i) => {
    const val = perPrinciple[p.id];
    const pct = val === null ? 0 : (val - 1) / 3;
    const angle = -Math.PI / 2 + i * ((2 * Math.PI) / n);
    const r = R * pct;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      labelX: cx + (R + 34) * Math.cos(angle),
      labelY: cy + (R + 34) * Math.sin(angle),
      name: p.name,
      val,
    };
  });
  const ringPts = (frac) =>
    CONTENT.principles
      .map((p, i) => {
        const angle = -Math.PI / 2 + i * ((2 * Math.PI) / n);
        return `${cx + R * frac * Math.cos(angle)},${cy + R * frac * Math.sin(angle)}`;
      })
      .join(" ");
  const dataPoly = pts.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <svg viewBox="0 0 280 320" width="100%" height="300" style={{ maxWidth: 340, display: "block", margin: "0 auto" }}>
      {[0.33, 0.66, 1].map((f) => (
        <polygon key={f} points={ringPts(f)} fill="none" stroke="#e4e1d8" strokeWidth="1" />
      ))}
      {CONTENT.principles.map((p, i) => {
        const angle = -Math.PI / 2 + i * ((2 * Math.PI) / n);
        return (
          <line
            key={p.id}
            x1={cx} y1={cy}
            x2={cx + R * Math.cos(angle)} y2={cy + R * Math.sin(angle)}
            stroke="#e4e1d8" strokeWidth="1"
          />
        );
      })}
      <polygon points={dataPoly} fill="#185FA5" fillOpacity="0.18" stroke="#185FA5" strokeWidth="2" />
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#185FA5" />
      ))}
      {pts.map((p, i) => (
        <g key={i}>
          <text x={p.labelX} y={p.labelY} fontSize="11" textAnchor="middle" fill="#5f5e5a">
            {p.name.length > 16 ? p.name.slice(0, 15) + "…" : p.name}
          </text>
          <text x={p.labelX} y={p.labelY + 13} fontSize="11" textAnchor="middle" fill="#185FA5" fontWeight="600">
            {p.val === null ? "—" : Math.round(((p.val - 1) / 3) * 100) + "%"}
          </text>
        </g>
      ))}
    </svg>
  );
}
