import JSZip from "jszip";
import { listProjects, listResponses, markBackedUp } from "../../../lib/db";
import { isAdminRequest } from "../../../lib/auth";
import { ALL_MOIS } from "../../../lib/content";

function csvEscape(value) {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function toCsv(responses) {
  const header = ["response_id", "respondent_name", "respondent_role", "created_at"];
  ALL_MOIS.forEach((m) => {
    header.push(`${m.id}_score`, `${m.id}_dont_know`, `${m.id}_example`);
  });
  const lines = [header.map(csvEscape).join(",")];
  responses.forEach((r) => {
    const row = [r.id, r.respondent_name, r.respondent_role, r.created_at];
    ALL_MOIS.forEach((m) => {
      const a = r.answers[m.id];
      row.push(a && a.score != null ? a.score : "", a && a.dontKnow ? 1 : "", a && a.text ? a.text : "");
    });
    lines.push(row.map(csvEscape).join(","));
  });
  return "﻿" + lines.join("\r\n");
}

function sanitize(name) {
  return String(name).replace(/[\\/:*?"<>|]/g, "_").trim() || "project";
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  if (!isAdminRequest(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const projects = await listProjects();
    const zip = new JSZip();

    for (const project of projects) {
      const responses = await listResponses(project.id);
      const folder = zip.folder(`${project.id}-${sanitize(project.name)}`);
      folder.file("responses.json", JSON.stringify(responses, null, 2));
      folder.file("responses.csv", toCsv(responses));
    }

    const buffer = await zip.generateAsync({ type: "nodebuffer" });
    await markBackedUp(projects.map((p) => p.id));

    const date = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="taib-compass-backup-${date}.zip"`);
    res.status(200).send(buffer);
  } catch (err) {
    res.status(500).json({ error: "Failed to build backup", detail: String(err) });
  }
}
