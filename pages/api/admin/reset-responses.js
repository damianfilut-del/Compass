import { deleteAllResponses } from "../../../lib/db";
import { isAdminRequest } from "../../../lib/auth";

// Admin only: permanently deletes all answers (used when the questionnaire changes).
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  if (!isAdminRequest(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if ((req.body || {}).confirm !== "מחיקה") {
    res.status(400).json({ error: "Missing confirmation" });
    return;
  }
  try {
    const deleted = await deleteAllResponses();
    res.status(200).json({ deleted });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete responses", detail: String(err) });
  }
}
