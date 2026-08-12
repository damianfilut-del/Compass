import { isAdminRequest } from "../../../lib/auth";
import { getProject, listResponses } from "../../../lib/db";
import { computeScores, pctOf } from "../../../lib/scoring";
import { RECOMMENDATIONS, levelFor } from "../../../lib/recommendations";
import { CONTENT } from "../../../lib/content";
import TopBar from "../../../components/TopBar";
import RadarChart from "../../../components/RadarChart";
import PrincipleScoreBars from "../../../components/PrincipleScoreBars";

export async function getServerSideProps({ req, params }) {
  if (!isAdminRequest(req)) {
    return { redirect: { destination: "/admin/login", permanent: false } };
  }
  const projectId = Number(params.projectId);
  const project = await getProject(projectId);
  if (!project) {
    return { notFound: true };
  }
  const responses = await listResponses(projectId);
  const { perMoi, perPrinciple } = computeScores(responses);
  return {
    props: {
      project,
      responseCount: responses.length,
      perMoi,
      perPrinciple,
    },
  };
}

export default function ExecutiveSummary({ project, responseCount, perMoi, perPrinciple }) {
  return (
    <div className="wrap">
      <TopBar subtitle="תקציר מנהלים" />

      <div className="card no-print" style={{ textAlign: "center" }}>
        <p className="muted">
          תקציר זה מיועד להנהלה בכירה — ממצאים מרכזיים, מפת עקרונות והמלצות. ניתן להדפיס או לשמור כ-PDF.
        </p>
        <button className="btn secondary" onClick={() => window.print()}>הדפסה / שמירה כ-PDF</button>
      </div>

      <div className="card">
        <h2>תקציר מנהלים: {project.name}{project.round && project.round !== "T0" ? ` (${project.round})` : ""}</h2>
        <div className="tiny" style={{ marginBottom: 8 }}>מבוסס על {responseCount} משיבים</div>
        <RadarChart perPrinciple={perPrinciple} />
      </div>

      <div className="card">
        <h2>המלצות עיקריות להנהלה</h2>
        {CONTENT.principles.map((p) => {
          const level = levelFor(perPrinciple[p.id]);
          const pct = pctOf(perPrinciple[p.id]);
          const rec = level ? RECOMMENDATIONS[p.id][level].management : null;
          return (
            <div className="rec-card" key={p.id}>
              <h4>{p.name} {pct !== null && <span className="tiny">({pct}%)</span>}</h4>
              <div>{rec || "אין מספיק נתונים לחישוב המלצה עבור עקרון זה."}</div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2>פירוט לפי מנגנון</h2>
        <PrincipleScoreBars perMoi={perMoi} />
      </div>
    </div>
  );
}
