import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { CONTENT, QUESTION, LEVEL_NAMES, levelLabel } from "../lib/content";
import { computeScores, overallAvg } from "../lib/scoring";
import TopBar from "../components/TopBar";
import RadarChart from "../components/RadarChart";
import PrincipleReport from "../components/PrincipleReport";

function Intro() {
  return (
    <div className="card intro">
      <h1>מצפן טייב לחינוך</h1>
      <p>
        מצפן טייב לחינוך הוא פלטפורמה אסטרטגית לרשויות מקומיות המבקשות לקדם חינוך איכותי המבוסס על
        נתונים, מותאם הקשר ובעל אימפקט ארוך טווח.
      </p>
      <p>
        המצפן נשען על בסיס ההבנה שלרשות המקומית יש תפקיד משמעותי בקידום איכות החינוך: היכולת לחבר בין
        מערכות, לזהות צרכים מקומיים, לייצר רצף חינוכי ולהוביל מדיניות המותאמת לצרכים הייחודיים של
        הקהילה ולמרחב בו הם חיים.
      </p>
      <p>
        המצפן, נועד לסייע לרשות המקומית לגבש מדיניות חינוך להובלת תהליך אסטרגי להובלת שינוי, המבוסס על
        גישות כלים ופרקיטקות המכוונות לקידום איכות החינוך בגישה מערכתית. גישה זו משלבת שותפים
        מהאקו-סיסטם הרשותי, הלומדים לפעול ביחד להגדיר את החזון המשותף, המטרות והיעדים, המתורגמים
        לפעולות כבסיס לתוכנית עבודה יישומית המלווה במדידה, מעקב וליווי ולמידה מתמשכת.
      </p>
      <p>הפלטפורמה משלבת בין:</p>
      <ul>
        <li>תהליך אסטרטגי סדור להובלת שינוי חינוכי ברשות</li>
        <li>מחקר וידע מקצועי עדכני מהארץ ומהעולם</li>
        <li>פרקטיקות מיטביות מרשויות מובילות</li>
        <li>כלים ליישום, תכנון, שיתוף ומדידה</li>
      </ul>
    </div>
  );
}

function IntroStep({ onNext, onBack }) {
  return (
    <div className="card">
      <h2>איך עובד השאלון הזה?</h2>
      <p className="muted">
        השאלון בנוי משישה עקרונות, ובכל עקרון שלוש שאלות. בכל שאלה בוחרים מבין ארבע רמות את התיאור
        הקרוב ביותר למה שקורה אצלכם ברשות היום.
      </p>
      <p className="muted">
        אין תשובה נכונה. המטרה היא תמונת מצב כנה של הרשות, לא ציון. אם אין לכם מספיק מידע על נושא
        מסוים, בחרו ״אין לי מספיק מידע כדי לענות״. אם יש לכם דוגמה מהשנה האחרונה, נשמח שתוסיפו אותה.
      </p>
      <p className="muted">
        בסוף כל עקרון תראו איך פעלו רשויות אחרות בארץ ובעולם. בסוף תקבלו סיכום אישי עם רמת הבשלות בכל
        עקרון ושאלות למחשבה.
      </p>
      <div className="row between">
        <button className="btn ghost" onClick={onBack}>חזרה</button>
        <button className="btn" onClick={onNext}>התחלת השאלון</button>
      </div>
    </div>
  );
}

export default function Home() {
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  // -3 select project, -2 intake, -1 intro, 0..N-1 questions, N personal report
  const [step, setStep] = useState(-3);
  const [projectId, setProjectId] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [answers, setAnswers] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [openExamples, setOpenExamples] = useState({});

  // Two principles per page = 3 pages.
  // Version 1 (default): the exact questions, each with 4 answers.
  // Version 2 (?v=2): the same, plus one scenario at the top of each principle.
  const router = useRouter();
  const withScenario = String(router.query.v || "") === "2";
  const perPage = 2;
  const pages = [];
  for (let i = 0; i < CONTENT.principles.length; i += perPage) {
    pages.push(CONTENT.principles.slice(i, i + perPage));
  }

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((data) => setProjects(data.projects || []))
      .catch(() => setProjects([]))
      .finally(() => setLoadingProjects(false));
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }, [step]);

  async function handleFinalSubmit() {
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: Number(projectId), name, role, answers }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "שגיאה בשליחת השאלון");
      }
      setStep(pages.length);
    } catch (e) {
      setSubmitError(e.message || "שגיאה בשליחת השאלון. נסו שוב.");
    } finally {
      setSubmitting(false);
    }
  }

  if (step === -3) {
    return (
      <div className="wrap">
        <TopBar />
        <Intro />
        <div className="card">
          <h2>בחירת הרשות המקומית שלכם</h2>
          {loadingProjects ? (
            <p className="muted">טוען...</p>
          ) : projects.length === 0 ? (
            <div className="empty">
              אין עדיין רשויות זמינות למילוי.
              <br />
              פנו לצוות הקרן כדי להוסיף את הרשות שלכם.
            </div>
          ) : (
            <div className="field">
              <label>בחרו את הרשות המקומית שלכם</label>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">בחרו רשות...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{p.round && p.round !== "T0" ? ` (${p.round})` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button className="btn" disabled={!projectId} onClick={() => setStep(-2)}>המשך</button>
        </div>
      </div>
    );
  }

  if (step === -2) {
    return (
      <div className="wrap">
        <TopBar />
        <div className="card">
          <h2>פרטי המשיב/ה</h2>
          <div className="field">
            <label>שם מלא</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="ישראל ישראלי" />
          </div>
          <div className="field">
            <label>תפקיד</label>
            <input type="text" value={role} onChange={(e) => setRole(e.target.value)} placeholder="מנהל/ת אגף חינוך" />
          </div>
          <div className="row between">
            <button className="btn ghost" onClick={() => setStep(-3)}>חזרה</button>
            <button className="btn" onClick={() => setStep(-1)}>המשך</button>
          </div>
        </div>
      </div>
    );
  }

  if (step === -1) {
    return (
      <div className="wrap">
        <TopBar />
        <IntroStep onBack={() => setStep(-2)} onNext={() => setStep(0)} />
      </div>
    );
  }

  if (step >= 0 && step < pages.length) {
    const pagePrinciples = pages[step];
    const pageMois = pagePrinciples.flatMap((p) => p.mois);
    const isAnswered = (id) => !!(answers[id] && (answers[id].score || answers[id].dontKnow));
    const allAnswered = pageMois.every((m) => isAnswered(m.id));
    const missing = pageMois.filter((m) => !isAnswered(m.id)).length;
    const isLast = step === pages.length - 1;
    const setAnswer = (id, patch) =>
      setAnswers((prev) => ({ ...prev, [id]: { score: null, dontKnow: false, text: "", ...(prev[id] || {}), ...patch } }));

    return (
      <div className="wrap">
        <TopBar />
        <div className="progress-outer">
          <div className="progress-inner" style={{ width: `${Math.round((step / pages.length) * 100)}%` }} />
        </div>
        <div className="tiny" style={{ marginBottom: 10 }}>
          עמוד {step + 1} מתוך {pages.length} · בכל שאלה בחרו את התיאור הקרוב ביותר למצב אצלכם היום
        </div>

        {pagePrinciples.map((pr) => {
          const prDone = pr.mois.every((m) => isAnswered(m.id));
          const practices = pr.mois.flatMap((m) => m.practices.map((p) => ({ ...p, moiTitle: m.title })));
          return (
            <div key={pr.id} className="principle-page">
              <div className="principle-box">
                <div className="principle-label">עקרון {pr.id} מתוך {CONTENT.principles.length}</div>
                <h3>{pr.name}</h3>
                <p>{pr.what}</p>
              </div>

              {withScenario && pr.scenario && (
                <div className="vignette scenario-box">
                  <span className="scenario-label">תרחיש</span>
                  {pr.scenario}
                  <div className="scenario-q">{QUESTION} ענו על שלוש השאלות הבאות.</div>
                </div>
              )}

              {pr.mois.map((m, qi) => {
                const current = answers[m.id] || {};
                const showExample = openExamples[m.id] || !!current.text;
                return (
                  <div className="card q-card" key={m.id}>
                    <h2 className="q-text">
                      <span className="q-num">שאלה {qi + 1}</span> {m.question || m.title}
                    </h2>
                    <div className="level-grid">
                      {(m.answers || m.options).map((txt, i) => {
                        const score = i + 1;
                        return (
                          <button
                            type="button"
                            key={i}
                            className={"level-card" + (current.score === score ? ` selected s${score}` : "")}
                            onClick={() => setAnswer(m.id, { score, dontKnow: false })}
                          >
                            <span className="lc-level">רמה {score} · {LEVEL_NAMES[i]}</span>
                            <span className="lc-text">{txt}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="q-extra">
                      <button
                        type="button"
                        className={"link-btn" + (current.dontKnow ? " on" : "")}
                        onClick={() => setAnswer(m.id, { score: null, dontKnow: true })}
                      >
                        {current.dontKnow ? "✓ " : ""}אין לי מספיק מידע כדי לענות
                      </button>
                      {!showExample && (
                        <button type="button" className="link-btn" onClick={() => setOpenExamples({ ...openExamples, [m.id]: true })}>
                          + הוספת דוגמה מהשנה האחרונה
                        </button>
                      )}
                    </div>
                    {showExample && (
                      <div className="field" style={{ marginTop: 10, marginBottom: 0 }}>
                        <label>דוגמה מהשנה האחרונה (רשות): מקרה, החלטה או תוכנית שממחישים את התשובה</label>
                        <textarea value={current.text || ""} onChange={(e) => setAnswer(m.id, { text: e.target.value })} />
                      </div>
                    )}
                  </div>
                );
              })}

              {prDone && practices.length > 0 && (
                <div className="learn-panel">
                  <h4>כך פעלו רשויות אחרות</h4>
                  {practices.map((p, i) => (
                    <div className="practice" key={i}>
                      <div className="city">{p.city} <span className="tiny">· {p.moiTitle}</span></div>
                      <p>{p.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {submitError && <div className="error-box">{submitError}</div>}
        <div className="card">
          <div className="steps-nav" style={{ marginTop: 0 }}>
            <button className="btn ghost" onClick={() => setStep(step === 0 ? -1 : step - 1)}>הקודם</button>
            <button
              className="btn"
              disabled={!allAnswered || submitting}
              onClick={() => (isLast ? handleFinalSubmit() : setStep(step + 1))}
            >
              {submitting ? "שולח..." : isLast ? "סיום ושליחה" : "לעמוד הבא"}
            </button>
          </div>
          {!allAnswered && (
            <div className="tiny" style={{ marginTop: 8, textAlign: "center" }}>
              נותרו {missing} שאלות בעמוד הזה
            </div>
          )}
        </div>
      </div>
    );
  }

  const { perMoi, perPrinciple } = computeScores([{ answers }]);
  const overall = overallAvg(perPrinciple);

  return (
    <div className="wrap">
      <TopBar />
      <div className="card no-print" style={{ textAlign: "center" }}>
        <h2>תודה!</h2>
        <p className="muted">
          תודה רבה על הזמן ועל השיתוף. התשובות שלך הן חלק מתמונת המצב של הרשות. כאן למטה הסיכום האישי
          שלך, ואפשר להדפיס אותו או לשמור כ-PDF.
        </p>
        <button className="btn secondary" onClick={() => window.print()}>הדפסה / שמירה כ-PDF</button>
      </div>

      <div className="card">
        <h2>הסיכום האישי שלך: רמת הבשלות לפי עקרון</h2>
        <div className="tiny" style={{ marginBottom: 8 }}>
          {name || "משיב/ה"}{role ? " · " + role : ""} · ממוצע כללי: {levelLabel(overall)}
        </div>
        <RadarChart perPrinciple={perPrinciple} />
        <p className="tiny" style={{ textAlign: "center" }}>
          הסולם: 1 ראשוני · 2 מתפתח · 3 מבוסס · 4 מוביל. זו תמונת המצב לפי התשובות שלך בלבד.
        </p>
      </div>

      <div className="card">
        <h2>מה עולה מהתשובות, ומה כדאי לחשוב עליו</h2>
        <PrincipleReport perPrinciple={perPrinciple} perMoi={perMoi} audience="personal" />
      </div>
    </div>
  );
}
