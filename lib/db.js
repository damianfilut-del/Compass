import { Pool } from "pg";
import fs from "fs";
import path from "path";

const usePostgres = !!process.env.POSTGRES_URL;
const VALID_ROUNDS = ["T0", "T1", "T2"];

let pool = null;
function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.POSTGRES_URL, ssl: { rejectUnauthorized: false } });
  }
  return pool;
}

const LOCAL_DB_PATH = path.join(process.cwd(), "data.local.json");

function readLocal() {
  const data = fs.existsSync(LOCAL_DB_PATH)
    ? JSON.parse(fs.readFileSync(LOCAL_DB_PATH, "utf-8"))
    : { projects: [], responses: [], nextProjectId: 1, nextResponseId: 1 };
  data.projects = data.projects.map((pr) => ({
    last_backup_at: null,
    round: "T0",
    parent_project_id: null,
    ...pr,
  }));
  return data;
}
function writeLocal(data) {
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2));
}

export async function initDb() {
  if (!usePostgres) return;
  const p = getPool();
  await p.query(`
    CREATE TABLE IF NOT EXISTS projects (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now()
    );
  `);
  await p.query(`
    CREATE TABLE IF NOT EXISTS responses (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES projects(id),
      respondent_name TEXT,
      respondent_role TEXT,
      answers JSONB NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now()
    );
  `);
  await p.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS last_backup_at TIMESTAMPTZ;`);
  await p.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS round TEXT NOT NULL DEFAULT 'T0';`);
  await p.query(`ALTER TABLE projects ADD COLUMN IF NOT EXISTS parent_project_id INTEGER REFERENCES projects(id);`);
}

export async function listProjects() {
  if (usePostgres) {
    await initDb();
    const p = getPool();
    const { rows } = await p.query(`
      SELECT pr.id, pr.name, pr.last_backup_at, pr.round, pr.parent_project_id,
        (SELECT COUNT(*) FROM responses r WHERE r.project_id = pr.id)::int AS response_count,
        (SELECT COUNT(*) FROM responses r WHERE r.project_id = pr.id
           AND r.created_at > COALESCE(pr.last_backup_at, 'epoch'::timestamptz))::int AS since_backup_count
      FROM projects pr ORDER BY pr.created_at ASC;
    `);
    return rows;
  }
  const data = readLocal();
  return data.projects.map((pr) => {
    const projectResponses = data.responses.filter((r) => r.project_id === pr.id);
    const sinceBackup = projectResponses.filter(
      (r) => !pr.last_backup_at || new Date(r.created_at || 0) > new Date(pr.last_backup_at)
    );
    return {
      id: pr.id,
      name: pr.name,
      last_backup_at: pr.last_backup_at,
      round: pr.round,
      parent_project_id: pr.parent_project_id,
      response_count: projectResponses.length,
      since_backup_count: sinceBackup.length,
    };
  });
}

export async function createProject(name, { round = "T0", parentProjectId = null } = {}) {
  if (!VALID_ROUNDS.includes(round)) throw new Error("סבב סקר לא תקין");
  if (usePostgres) {
    await initDb();
    const p = getPool();
    const { rows } = await p.query(
      `INSERT INTO projects (name, round, parent_project_id) VALUES ($1, $2, $3) RETURNING id, name, round, parent_project_id;`,
      [name, round, parentProjectId]
    );
    return rows[0];
  }
  const data = readLocal();
  const project = { id: data.nextProjectId++, name, round, parent_project_id: parentProjectId, last_backup_at: null };
  data.projects.push(project);
  writeLocal(data);
  return project;
}

export async function markBackedUp(projectIds) {
  if (!projectIds || projectIds.length === 0) return;
  if (usePostgres) {
    await initDb();
    const p = getPool();
    await p.query(`UPDATE projects SET last_backup_at = now() WHERE id = ANY($1);`, [projectIds]);
    return;
  }
  const data = readLocal();
  const now = new Date().toISOString();
  data.projects = data.projects.map((pr) =>
    projectIds.includes(pr.id) ? { ...pr, last_backup_at: now } : pr
  );
  writeLocal(data);
}

export async function submitResponse({ projectId, name, role, answers }) {
  if (usePostgres) {
    await initDb();
    const p = getPool();
    const { rows } = await p.query(
      `INSERT INTO responses (project_id, respondent_name, respondent_role, answers)
       VALUES ($1, $2, $3, $4) RETURNING id;`,
      [projectId, name, role, JSON.stringify(answers)]
    );
    return rows[0];
  }
  const data = readLocal();
  const response = {
    id: data.nextResponseId++,
    project_id: projectId,
    respondent_name: name,
    respondent_role: role,
    answers,
    created_at: new Date().toISOString(),
  };
  data.responses.push(response);
  writeLocal(data);
  return { id: response.id };
}

export async function listResponses(projectId) {
  if (usePostgres) {
    await initDb();
    const p = getPool();
    const { rows } = await p.query(
      `SELECT id, respondent_name, respondent_role, answers, created_at
       FROM responses WHERE project_id = $1 ORDER BY created_at ASC;`,
      [projectId]
    );
    return rows.map((r) => ({ ...r, answers: r.answers }));
  }
  const data = readLocal();
  return data.responses.filter((r) => r.project_id === projectId);
}

// Removes every survey answer (all authorities). Authorities themselves are kept.
export async function deleteAllResponses() {
  if (usePostgres) {
    await initDb();
    const p = getPool();
    const { rowCount } = await p.query(`DELETE FROM responses;`);
    return rowCount;
  }
  const data = readLocal();
  const count = data.responses.length;
  data.responses = [];
  writeLocal(data);
  return count;
}

export async function getProject(projectId) {
  if (usePostgres) {
    await initDb();
    const p = getPool();
    const { rows } = await p.query(
      `SELECT id, name, last_backup_at, round, parent_project_id FROM projects WHERE id = $1;`,
      [projectId]
    );
    return rows[0] || null;
  }
  const data = readLocal();
  return data.projects.find((pr) => pr.id === Number(projectId)) || null;
}
