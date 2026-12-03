import { ALL_MOIS, CONTENT } from "./content";

// An answer is { score: 1-4 | null, dontKnow: bool, text }.
// "אין לי מספיק מידע" answers are counted separately and left out of the averages.
export function computeScores(responses) {
  const perMoi = {};
  ALL_MOIS.forEach((m) => {
    const answers = responses.map((r) => r.answers[m.id]).filter(Boolean);
    const vals = answers.filter((a) => a.score).map((a) => a.score);
    perMoi[m.id] = {
      values: vals,
      avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
      divergent: vals.length > 1 && Math.max(...vals) - Math.min(...vals) > 1,
      dontKnow: answers.filter((a) => a.dontKnow).length,
    };
  });
  const perPrinciple = {};
  CONTENT.principles.forEach((p) => {
    const moiAvgs = p.mois.map((m) => perMoi[m.id].avg).filter((v) => v !== null);
    perPrinciple[p.id] = moiAvgs.length ? moiAvgs.reduce((a, b) => a + b, 0) / moiAvgs.length : null;
  });
  return { perMoi, perPrinciple };
}

export function overallAvg(perPrinciple) {
  const vals = Object.values(perPrinciple).filter((v) => v !== null && v !== undefined);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}
