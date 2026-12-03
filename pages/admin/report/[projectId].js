import { isAdminRequest } from "../../../lib/auth";
import { getProject, listResponses } from "../../../lib/db";
import { computeScores, overallAvg } from "../../../lib/scoring";
import { levelLabel } from "../../../lib/content";
import TopBar from "../../../components/TopBar";
import RadarChart from "../../../components/RadarChart";
import PrincipleScoreBars from "../../../components/PrincipleScoreBars";
import PrincipleReport from "../../../components/PrincipleReport";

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
          תקציר זה מיועד להנהלה: תמונת המצב של הרשות היום, רמת הבשלות בכל עקרון ובכל אמצעי יישום,
          המלצות ושאלות לדיון. ניתן להדפיס או לשמור כ-PDF.
        </p>
        <button className="btn secondary" onClick={() => window.print()}>הדפסה / שמירה כ-PDF</button>
      </div>

      <div className="card">
        <h2>תקציר מנהלים: {project.name}{project.round && project.round !== "T0" ? ` (${project.round})` : ""}</h2>
        <div className="tiny" style={{ marginBottom: 8 }}>
          מבוסס על {responseCount} משיבים · ממוצע כללי: {levelLabel(overallAvg(perPrinciple))}
        </div>
        <RadarChart perPrinciple={perPrinciple} />
        <p className="tiny" style={{ textAlign: "center" }}>
          הסולם: 1 ראשוני · 2 מתפתח · 3 מבוסס · 4 מוביל. תשובות ״אין לי מספיק מידע״ לא נכללות בממוצע.
        </p>
      </div>

      <div className="card">
        <h2>ממצאים והמלצות לפי עקרון</h2>
        <PrincipleReport perPrinciple={perPrinciple} perMoi={perMoi} audience="management" />
      </div>

      <div className="card">
        <h2>פירוט לפי אמצעי יישום</h2>
        <p className="tiny">״חילוקי דעות״: המשיבים בחרו רמות שרחוקות זו מזו ביותר מרמה אחת, וכדאי לברר למה.</p>
        <PrincipleScoreBars perMoi={perMoi} perPrinciple={perPrinciple} />
      </div>
    </div>
  );
}
