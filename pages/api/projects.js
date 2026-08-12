import { listProjects, createProject } from "../../lib/db";
import { isAdminRequest } from "../../lib/auth";

const VALID_ROUNDS = ["T0", "T1", "T2"];

export default async function handler(req, res) {
  if (req.method === "GET") {
    try {
      const projects = await listProjects();
      res.status(200).json({ projects });
    } catch (err) {
      res.status(500).json({ error: "Failed to load projects", detail: String(err) });
    }
    return;
  }

  if (req.method === "POST") {
    if (!isAdminRequest(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { name, round, parentProjectId } = req.body || {};
    if (!name || !String(name).trim()) {
      res.status(400).json({ error: "Project name is required" });
      return;
    }
    const roundValue = round || "T0";
    if (!VALID_ROUNDS.includes(roundValue)) {
      res.status(400).json({ error: "Invalid round" });
      return;
    }
    if (roundValue !== "T0" && !parentProjectId) {
      res.status(400).json({ error: "parentProjectId is required for T1/T2 rounds" });
      return;
    }
    try {
      const project = await createProject(String(name).trim(), {
        round: roundValue,
        parentProjectId: parentProjectId ? Number(parentProjectId) : null,
      });
      res.status(201).json({ project });
    } catch (err) {
      res.status(500).json({ error: "Failed to create project", detail: String(err) });
    }
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
}
