// The survey text lives in survey.json (questions, levels, examples, report texts),
// so wording can be reviewed and changed without touching the code.
import SURVEY from "./survey.json";
// The exact question text and its 4 answers for each question, plus one scenario per principle.
import COMPACT from "./compact.json";

export const CONTENT = {
  principles: SURVEY.principles.map(p => ({
    ...p,
    scenario: COMPACT.scenarios[String(p.id)] || "",
    mois: p.mois.map(m => ({ ...m, ...(COMPACT.mois[m.id] || {}) })),
  })),
};

export const SURVEY_VERSION = SURVEY.version;
export const QUESTION = SURVEY.question;
export const LEVEL_NAMES = SURVEY.levelNames;

export const ALL_MOIS = CONTENT.principles.flatMap(p =>
  p.mois.map(m => ({ ...m, principleId: p.id, principleName: p.name }))
);

// Maturity level (1-4) for an average on the 1-4 scale: the nearest level.
// Rounded to one decimal first, so the level always matches the number shown.
export function levelOf(avg) {
  if (avg === null || avg === undefined) return null;
  const v = Math.round(avg * 10) / 10;
  if (v < 1.75) return 1;
  if (v < 2.5) return 2;
  if (v < 3.25) return 3;
  return 4;
}

// e.g. "2.3 · מתפתח"
export function levelLabel(avg) {
  const lv = levelOf(avg);
  return lv === null ? "—" : `${avg.toFixed(1)} · ${LEVEL_NAMES[lv - 1]}`;
}

// Personal / management text for a principle at the given average.
export function levelText(principle, avg, audience) {
  const lv = levelOf(avg);
  return lv === null ? null : principle.levels[lv - 1][audience];
}
