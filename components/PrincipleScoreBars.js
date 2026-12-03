import { CONTENT, levelLabel } from "../lib/content";

// Maturity per אמצעי יישום (question), grouped by principle.
export default function PrincipleScoreBars({ perMoi, perPrinciple }) {
  return (
    <>
      {CONTENT.principles.map((pr) => (
        <div key={pr.id}>
          <h3 style={{ marginTop: 18 }}>
            {pr.id}. {pr.name}
            {perPrinciple && <span className="level-tag">{levelLabel(perPrinciple[pr.id])}</span>}
          </h3>
          {pr.mois.map((m) => {
            const d = perMoi[m.id];
            const pct = d.avg === null ? 0 : Math.round(((d.avg - 1) / 3) * 100);
            return (
              <div className="bar-row" key={m.id}>
                <div>
                  {m.title}
                  {d.divergent && <span className="divergence">חילוקי דעות</span>}
                  {d.dontKnow > 0 && <span className="dontknow-tag">{d.dontKnow} ללא מספיק מידע</span>}
                </div>
                <div className="bar-outer"><div className="bar-inner" style={{ width: `${pct}%` }} /></div>
                <div className="bar-val">{levelLabel(d.avg)}</div>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}
