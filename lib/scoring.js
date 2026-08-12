import { ALL_MOIS, CONTENT } from "./content";

export function computeScores(responses) {
  const perMoi = {};
  ALL_MOIS.forEach((m) => {
    const vals = responses.map((r) => r.answers[m.id]).filter((v) => v && v.score).map((v) => v.score);
    perMoi[m.id] = {
      values: vals,
      avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
      divergent: vals.length > 1 && Math.max(...vals) - Math.min(...vals) > 1,
    };
  });
  const perPrinciple = {};
  CONTENT.principles.forEach((p) => {
    const moiAvgs = p.mois.map((m) => perMoi[m.id].avg).filter((v) => v !== null);
    perPrinciple[p.id] = moiAvgs.length ? moiAvgs.reduce((a, b) => a + b, 0) / moiAvgs.length : null;
  });
  return { perMoi, perPrinciple };
}

export function pctOf(avg) {
  return avg === null || avg === undefined ? null : Math.round(((avg - 1) / 3) * 100);
}
