import { useEffect, useState } from "react";
import { ALL_MOIS, CONTENT, QUESTION, LEVEL_NAMES, levelLabel } from "../lib/content";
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
        השאלון בנוי משישה עקרונות, ובכל עקרון שלוש שאלות. כל שאלה מתארת מצב קצר מהחיים ברשות, ואתם
        בוחרים מבין ארבע רמות את מה שהיה קורה אצלכם במצב כזה, היום.
      </p>
      <p className="muted">
        אין תשובה נכונה. המטרה היא תמונת מצב כנה של הרשות, לא ציון. אם אין לכם מספיק מידע על נושא
        מסוים, בחרו ״אין לי מספיק מידע כדי לענות״. אם יש לכם דוגמה מהשנה האחרונה, נשמח שתוסיפו אותה.
      </p>
      <p className="muted">
        אחרי כל תשובה תראו איך פעלו רשויות אחרות בארץ ובעולם. בסוף תקבלו סיכום אישי עם רמת הבשלות בכל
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
      setStep(ALL_MOIS.length);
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

  if (step >= 0 && step < ALL_MOIS.length) {
    const m = ALL_MOIS[step];
    const pr = CONTENT.principles.find((p) => p.id === m.principleId);
    const current = answers[m.id] || {};
    const answered = !!current.score || !!current.dontKnow;
    const isLast = step === ALL_MOIS.length - 1;
    const setAnswer = (patch) => setAnswers({ ...answers, [m.id]: { score: null, dontKnow: false, text: "", ...current, ...patch } });

    return (
      <div className="wrap">
        <TopBar />
        <div className="progress-outer">
          <div className="progress-inner" style={{ width: `${Math.round((step / ALL_MOIS.length) * 100)}%` }} />
        </div>
        <div className="tiny" style={{ marginBottom: 10 }}>
          שאלה {step + 1} מתוך {ALL_MOIS.length}
        </div>
        <div className="principle-box">
          <div className="principle-label">עקרון {pr.id} מתוך {CONTENT.principles.length}</div>
          <h3>{pr.name}</h3>
          <p>{pr.what}</p>
        </div>
        <div className="card">
          <h2 className="q-title">{m.title}</h2>
          <div className="vignette">{m.vignette}</div>
          <p style={{ fontWeight: 600, margin: "6px 0 12px" }}>{QUESTION}</p>
          {m.options.map((opt, i) => {
            const score = i + 1;
            return (
              <div
                key={i}
                className={"option-card" + (current.score === score ? " selected" : "")}
                onClick={() => setAnswer({ score, dontKnow: false })}
              >
                <span className="option-level">רמה {score} · {LEVEL_NAMES[i]}</span>
                {opt}
              </div>
            );
          })}
          <div
            className={"option-card dontknow" + (current.dontKnow ? " selected" : "")}
            onClick={() => setAnswer({ score: null, dontKnow: true })}
          >
            אין לי מספיק מידע כדי לענות
          </div>

          <div className="field" style={{ marginTop: 14 }}>
            <label>דוגמה מהשנה האחרונה (רשות): מקרה, החלטה או תוכנית שממחישים את התשובה</label>
            <textarea value={current.text || ""} onChange={(e) => setAnswer({ text: e.target.value })} />
          </div>

          {answered && m.practices.length > 0 && (
            <div className="learn-panel">
              <h4>כך פעלו רשויות אחרות</h4>
              {m.practices.map((p, i) => (
                <div className="practice" key={i}>
                  <div className="city">{p.city}</div>
                  <p>{p.text}</p>
                </div>
              ))}
            </div>
          )}

          {submitError && <div className="error-box">{submitError}</div>}
          <div className="steps-nav">
            <button className="btn ghost" onClick={() => setStep(step === 0 ? -1 : step - 1)}>הקודם</button>
            <button
              className="btn"
              disabled={!answered || submitting}
              onClick={() => (isLast ? handleFinalSubmit() : setStep(step + 1))}
            >
              {submitting ? "שולח..." : isLast ? "סיום ושליחה" : "לשאלה הבאה"}
            </button>
          </div>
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
