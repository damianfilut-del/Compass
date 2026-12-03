import { useEffect, useState } from "react";
import { CONTENT, ALL_MOIS, levelLabel } from "../../lib/content";
import { isAdminRequest } from "../../lib/auth";
import { computeScores, overallAvg } from "../../lib/scoring";
import TopBar from "../../components/TopBar";
import RadarChart from "../../components/RadarChart";
import PrincipleScoreBars from "../../components/PrincipleScoreBars";
import {
  isFolderBackupSupported, getBackupFolder, chooseBackupFolder, ensureWritable, writeToFolder,
} from "../../lib/backupFolder";

const COMPARE_COLORS = [
  "#185FA5", "#0F6E56", "#854F0B", "#993C1D",
  "#A32D2D", "#0C447C", "#6B21A8", "#B45309",
];

function roundSuffix(round) {
  return round && round !== "T0" ? ` (${round})` : "";
}

function RoundTag({ round }) {
  if (!round || round === "T0") return null;
  return <span className="round-tag">{round}</span>;
}

export async function getServerSideProps({ req }) {
  if (!isAdminRequest(req)) {
    return { redirect: { destination: "/admin/login", permanent: false } };
  }
  return { props: {} };
}

function ComparisonRadar({ series }) {
  const cx = 140, cy = 140, R = 105;
  const principles = CONTENT.principles;
  const n = principles.length;
  const axis = (i) => -Math.PI / 2 + i * ((2 * Math.PI) / n);
  const ringPts = (frac) =>
    principles
      .map((p, i) => `${cx + R * frac * Math.cos(axis(i))},${cy + R * frac * Math.sin(axis(i))}`)
      .join(" ");
  const polyFor = (perPrinciple) =>
    principles
      .map((p, i) => {
        const val = perPrinciple[p.id];
        const pct = val === null || val === undefined ? 0 : (val - 1) / 3;
        const r = R * pct;
        return `${cx + r * Math.cos(axis(i))},${cy + r * Math.sin(axis(i))}`;
      })
      .join(" ");

  return (
    <svg viewBox="0 0 280 300" width="100%" height="300" style={{ maxWidth: 360, display: "block", margin: "0 auto" }}>
      {[0.33, 0.66, 1].map((f) => (
        <polygon key={f} points={ringPts(f)} fill="none" stroke="#e4e1d8" strokeWidth="1" />
      ))}
      {principles.map((p, i) => (
        <line
          key={p.id}
          x1={cx} y1={cy}
          x2={cx + R * Math.cos(axis(i))} y2={cy + R * Math.sin(axis(i))}
          stroke="#e4e1d8" strokeWidth="1"
        />
      ))}
      {principles.map((p, i) => (
        <text
          key={p.id}
          x={cx + (R + 16) * Math.cos(axis(i))}
          y={cy + (R + 16) * Math.sin(axis(i)) + 3}
          fontSize="11" textAnchor="middle" fill="#8a887f" fontWeight="600"
        >
          {i + 1}
        </text>
      ))}
      {series.map((s, si) => (
        <polygon key={si} points={polyFor(s.perPrinciple)} fill={s.color} fillOpacity="0.10" stroke={s.color} strokeWidth="2" />
      ))}
    </svg>
  );
}

export default function AdminDashboard() {
  const [projects, setProjects] = useState([]);
  const [newName, setNewName] = useState("");
  const [selected, setSelected] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [allResponses, setAllResponses] = useState({});
  const [compareIds, setCompareIds] = useState([]);
  const [backingUp, setBackingUp] = useState(false);
  const [folderSupported, setFolderSupported] = useState(false);
  const [backupDir, setBackupDir] = useState(null);
  const [backupNote, setBackupNote] = useState("");

  useEffect(() => {
    setFolderSupported(isFolderBackupSupported());
    getBackupFolder().then(setBackupDir);
  }, []);

  async function handleChooseFolder() {
    try {
      setBackupDir(await chooseBackupFolder());
      setBackupNote("");
    } catch (e) {
      if (e.name !== "AbortError") setError("לא ניתן לחבר את התיקייה");
    }
  }

  function loadProjects() {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((data) => setProjects(data.projects || []))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadProjects(); }, []);

  useEffect(() => {
    if (selected == null) return;
    fetch(`/api/responses?projectId=${selected}`)
      .then((r) => r.json())
      .then((data) => setResponses(data.responses || []));
  }, [selected]);

  // Load responses for every authority (for the comparison section).
  useEffect(() => {
    if (projects.length === 0) return;
    let cancelled = false;
    Promise.all(
      projects.map((p) =>
        fetch(`/api/responses?projectId=${p.id}`)
          .then((r) => (r.ok ? r.json() : { responses: [] }))
          .then((d) => [p.id, d.responses || []])
          .catch(() => [p.id, []])
      )
    ).then((entries) => {
      if (!cancelled) setAllResponses(Object.fromEntries(entries));
    });
    return () => { cancelled = true; };
  }, [projects]);

  // Default the comparison to all authorities that have at least one response.
  useEffect(() => {
    setCompareIds(projects.filter((p) => p.response_count > 0).map((p) => p.id));
  }, [projects]);

  function toggleCompare(id) {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleAddProject(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError("");
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim() }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "שגיאה בהוספת רשות");
      return;
    }
    setNewName("");
    loadProjects();
  }

  function roundsForCity(rootId) {
    return projects.filter((p) => p.id === rootId || p.parent_project_id === rootId).map((p) => p.round);
  }

  function nextAvailableRound(rootId) {
    const used = roundsForCity(rootId);
    if (!used.includes("T1")) return "T1";
    if (!used.includes("T2")) return "T2";
    return null;
  }

  async function handleAddRound(project) {
    const rootId = project.parent_project_id || project.id;
    const round = nextAvailableRound(rootId);
    if (!round) return;
    setError("");
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: project.name, round, parentProjectId: rootId }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "שגיאה בהוספת סבב סקר");
      return;
    }
    loadProjects();
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  async function handleBackup() {
    setBackingUp(true);
    setBackupNote("");
    try {
      // Ask for folder access first, while we are still inside the click.
      const dir = backupDir && (await ensureWritable(backupDir).catch(() => false)) ? backupDir : null;
      const res = await fetch("/api/admin/backup");
      if (!res.ok) throw new Error("שגיאה בהורדת הגיבוי");
      const blob = await res.blob();
      const stamp = new Date().toISOString().slice(0, 16).replace("T", "_").replace(":", "-");
      const filename = `taib-compass-backup-${stamp}.zip`;
      if (dir) {
        await writeToFolder(dir, filename, blob);
        setBackupNote(`הגיבוי נשמר בתיקייה "${dir.name}": ${filename}`);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      loadProjects();
    } catch (e) {
      setError(e.message || "שגיאה בהורדת הגיבוי");
    } finally {
      setBackingUp(false);
    }
  }

  async function handleResetResponses() {
    const typed = window.prompt(
      "פעולה זו מוחקת לצמיתות את כל התשובות של כל הרשויות (הרשויות עצמן נשארות). מומלץ לגבות קודם.\nכדי לאשר, הקלידו: מחיקה"
    );
    if (typed !== "מחיקה") return;
    setError("");
    const res = await fetch("/api/admin/reset-responses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: "מחיקה" }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || "שגיאה במחיקת התשובות");
      return;
    }
    setBackupNote(`נמחקו ${body.deleted} תשובות.`);
    setSelected(null);
    setResponses([]);
    loadProjects();
  }

  const selectedProject = projects.find((p) => p.id === selected);
  const sc = selected != null ? computeScores(responses) : null;

  const compareSeries = compareIds.map((pid, idx) => {
    const proj = projects.find((p) => p.id === pid);
    const resp = allResponses[pid] || [];
    const { perPrinciple } = computeScores(resp);
    return {
      id: pid,
      name: proj ? proj.name + roundSuffix(proj.round) : "",
      color: COMPARE_COLORS[idx % COMPARE_COLORS.length],
      perPrinciple,
      overall: overallAvg(perPrinciple),
      count: resp.length,
    };
  });

  const notes = responses.flatMap((r) =>
    Object.entries(r.answers)
      .filter(([, a]) => a.text && a.text.trim())
      .map(([mid, a]) => ({ mid, text: a.text, who: r.respondent_name + (r.respondent_role ? " · " + r.respondent_role : "") }))
  );

  const MS_30_DAYS = 30 * 24 * 60 * 60 * 1000;
  const needsBackup = projects.filter((p) => {
    if (p.response_count === 0) return false;
    if (p.since_backup_count >= 15) return true;
    if (!p.last_backup_at) return true;
    return Date.now() - new Date(p.last_backup_at).getTime() > MS_30_DAYS;
  });

  return (
    <div className="wrap">
      <TopBar subtitle="לוח בקרה למנהל">
        <button className="btn ghost" onClick={handleLogout}>התנתקות</button>
      </TopBar>

      {needsBackup.length > 0 && (
        <div className="banner no-print">
          <div>
            כדאי לגבות את הנתונים: {needsBackup.map((p) => p.name).join(", ")} — עברו יותר מ-30 יום או
            נאספו 15+ תשובות מהגיבוי האחרון.
          </div>
          <button className="btn secondary" onClick={handleBackup} disabled={backingUp}>
            {backingUp ? "מגבה..." : "גיבוי עכשיו"}
          </button>
        </div>
      )}

      <div className="card">
        <div className="row between">
          <h2>הוספת רשות מקומית</h2>
          {projects.some((p) => p.response_count > 0) && (
            <button className="btn ghost no-print" onClick={handleBackup} disabled={backingUp}>
              {backingUp ? "מגבה..." : "גיבוי נתונים (ZIP)"}
            </button>
          )}
        </div>
        <form className="row" onSubmit={handleAddProject}>
          <input
            type="text"
            placeholder="לדוגמה: שדרות"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            style={{ flex: 1, minWidth: 180 }}
          />
          <button className="btn" type="submit">הוספת רשות</button>
        </form>
        {folderSupported && (
          <div className="row tiny no-print" style={{ marginTop: 8 }}>
            {backupDir ? (
              <>
                <span>תיקיית גיבוי: <b>{backupDir.name}</b></span>
                <button className="btn ghost" onClick={handleChooseFolder}>החלפת תיקייה</button>
              </>
            ) : (
              <>
                <span>הגיבוי יורד לתיקיית ההורדות.</span>
                <button className="btn ghost" onClick={handleChooseFolder}>חיבור תיקיית גיבוי</button>
              </>
            )}
          </div>
        )}
        {backupNote && <div className="tiny" style={{ marginTop: 6 }}>{backupNote}</div>}
        {projects.some((p) => p.response_count > 0) && (
          <div className="row no-print" style={{ marginTop: 8 }}>
            <button className="btn danger" onClick={handleResetResponses}>מחיקת כל התשובות</button>
          </div>
        )}
        {error && <div className="error-box" style={{ marginTop: 10 }}>{error}</div>}
        <div className="proj-list">
          {loading ? (
            <div className="tiny">טוען...</div>
          ) : projects.length === 0 ? (
            <div className="tiny">עדיין לא נוספו רשויות.</div>
          ) : (
            projects.map((p) => {
              const rootId = p.parent_project_id || p.id;
              const next = nextAvailableRound(rootId);
              return (
                <div className="proj-item" key={p.id}>
                  <div>
                    <div className="proj-name">{p.name}<RoundTag round={p.round} /></div>
                    <div className="tiny">{p.response_count} משיבים</div>
                  </div>
                  <div className="row">
                    {next && (
                      <button className="btn ghost no-print" onClick={() => handleAddRound(p)}>
                        + סקר המשך ({next})
                      </button>
                    )}
                    <button className="btn secondary" onClick={() => setSelected(p.id)}>דוח בסיס</button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {projects.length > 0 && (
        <div className="card">
          <h2>השוואה בין רשויות</h2>
          <p className="tiny" style={{ marginBottom: 12 }}>
            בחרו אילו רשויות להשוות. לכל עקרון מוצגת רמת הבשלות הממוצעת (1 ראשוני · 2 מתפתח · 3 מבוסס · 4 מוביל).
            תשובות ״אין לי מספיק מידע״ לא נכללות בממוצע.
          </p>
          <div className="cmp-select">
            {projects.map((p) => (
              <label key={p.id}>
                <input
                  type="checkbox"
                  checked={compareIds.includes(p.id)}
                  onChange={() => toggleCompare(p.id)}
                />
                {p.name}{roundSuffix(p.round)} <span className="tiny">({p.response_count})</span>
              </label>
            ))}
          </div>

          {compareSeries.length === 0 ? (
            <div className="empty">בחרו רשות אחת או יותר כדי להציג השוואה.</div>
          ) : (
            <>
              <div className="cmp-legend">
                {compareSeries.map((s) => (
                  <div className="item" key={s.id}>
                    <span className="swatch" style={{ background: s.color }} />
                    {s.name}
                  </div>
                ))}
              </div>
              <ComparisonRadar series={compareSeries} />
              <div className="table-scroll" style={{ marginTop: 16 }}>
                <table className="cmp-table">
                  <thead>
                    <tr>
                      <th>עקרון</th>
                      {compareSeries.map((s) => (
                        <th key={s.id} style={{ color: s.color }}>{s.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CONTENT.principles.map((p, i) => (
                      <tr key={p.id}>
                        <td>{i + 1}. {p.name}</td>
                        {compareSeries.map((s) => (
                          <td key={s.id}>{levelLabel(s.perPrinciple[p.id])}</td>
                        ))}
                      </tr>
                    ))}
                    <tr className="cmp-total">
                      <td>ממוצע כללי</td>
                      {compareSeries.map((s) => (
                        <td key={s.id}>{levelLabel(s.overall)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td>מספר משיבים</td>
                      {compareSeries.map((s) => (
                        <td key={s.id}>{s.count}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {selected != null && selectedProject && (
        <div className="card">
          <div className="row between" style={{ alignItems: "flex-start" }}>
            <h2>דוח בסיס: {selectedProject.name}{roundSuffix(selectedProject.round)}</h2>
            {responses.length > 0 && (
              <a
                className="btn secondary"
                href={`/admin/report/${selected}`}
                target="_blank"
                rel="noreferrer"
              >
                תקציר מנהלים
              </a>
            )}
          </div>
          {responses.length === 0 ? (
            <div className="empty">אין עדיין תשובות לרשות זו.</div>
          ) : (
            <>
              <div className="tiny" style={{ marginBottom: 8 }}>מבוסס על {responses.length} משיבים</div>
              <RadarChart perPrinciple={sc.perPrinciple} />
              <div className="tiny" style={{ textAlign: "center" }}>ממוצע כללי: {levelLabel(overallAvg(sc.perPrinciple))}</div>
              <PrincipleScoreBars perMoi={sc.perMoi} perPrinciple={sc.perPrinciple} />
              <h3 style={{ marginTop: 20 }}>דוגמאות מהשנה האחרונה</h3>
              {notes.length === 0 ? (
                <div className="tiny">לא נוספו דוגמאות עדיין.</div>
              ) : (
                notes.map((n, i) => {
                  const moi = ALL_MOIS.find((m) => m.id === n.mid);
                  return (
                    <div className="quote" key={i}>
                      {n.text}
                      <div className="who">{moi ? moi.title : ""} · {n.who}</div>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
