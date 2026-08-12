import { CONTENT } from "../lib/content";

export default function PrincipleScoreBars({ perMoi }) {
  return (
    <>
      {CONTENT.principles.map((pr) => (
        <div key={pr.id}>
          <h3 style={{ marginTop: 18 }}>{pr.name}</h3>
          {pr.mois.map((m) => {
            const d = perMoi[m.id];
            const pct = d.avg === null ? 0 : Math.round(((d.avg - 1) / 3) * 100);
            return (
              <div className="bar-row" key={m.id}>
                <div>{m.name} {d.divergent && <span className="divergence">חילוקי דעות</span>}</div>
                <div className="bar-outer"><div className="bar-inner" style={{ width: `${pct}%` }} /></div>
                <div>{d.avg === null ? "—" : pct + "%"}</div>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}
