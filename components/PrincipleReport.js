import { CONTENT, levelLabel, levelText } from "../lib/content";

// Per principle: maturity level, a short text for the audience ("personal" or "management"),
// the level of each אמצעי יישום, and questions to think about.
export default function PrincipleReport({ perPrinciple, perMoi, audience }) {
  return (
    <>
      {CONTENT.principles.map((p) => {
        const text = levelText(p, perPrinciple[p.id], audience);
        return (
          <div className="principle-block" key={p.id}>
            <h3>
              {p.id}. {p.name}
              <span className="level-tag">{levelLabel(perPrinciple[p.id])}</span>
            </h3>
            <div style={{ fontSize: 14 }}>
              {text || "לא נבחרה רמה באף אחד מאמצעי היישום של עקרון זה, ולכן לא חושבה רמת בשלות."}
            </div>
            <ul className="moi-levels">
              {p.mois.map((m) => (
                <li key={m.id}>
                  <span>{m.title}</span>
                  <span className="bar-val">
                    {perMoi[m.id].avg !== null
                      ? levelLabel(perMoi[m.id].avg)
                      : perMoi[m.id].dontKnow > 0 ? "אין מספיק מידע" : "—"}
                  </span>
                </li>
              ))}
            </ul>
            <div className="reflect">
              <h5>שאלות למחשבה</h5>
              <ul>
                {p.reflect.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
          </div>
        );
      })}
    </>
  );
}
