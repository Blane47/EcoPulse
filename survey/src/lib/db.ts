import { Pool } from "pg";

// Postgres (Neon on Vercel). DATABASE_URL is set automatically when a Neon database is
// connected to the Vercel project; POSTGRES_URL is accepted as a fallback.
const g = globalThis as unknown as { _surveyPool?: Pool; _surveyReady?: Promise<unknown> };

function pool() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  g._surveyPool ??= new Pool({ connectionString: url, max: 3, ssl: url.includes("localhost") ? false : { rejectUnauthorized: false } });
  // The table is created on first use, so a fresh database needs no migration step.
  g._surveyReady ??= g._surveyPool.query(`
    CREATE TABLE IF NOT EXISTS survey_responses (
      id              BIGSERIAL PRIMARY KEY,
      role            TEXT NOT NULL,
      respondent_name TEXT,
      answers         JSONB NOT NULL,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  return g._surveyPool;
}

export type SurveyDoc = {
  role: string;
  respondentName: string | null;
  answers: Record<string, string | string[]>;
  createdAt: Date;
};

export async function saveResponse(doc: Omit<SurveyDoc, "createdAt">) {
  const p = pool();
  await g._surveyReady;
  await p.query("INSERT INTO survey_responses (role, respondent_name, answers) VALUES ($1, $2, $3)", [
    doc.role,
    doc.respondentName,
    JSON.stringify(doc.answers),
  ]);
}

export async function allResponses(order: "asc" | "desc" = "desc"): Promise<SurveyDoc[]> {
  const p = pool();
  await g._surveyReady;
  const { rows } = await p.query(
    `SELECT role, respondent_name, answers, created_at FROM survey_responses ORDER BY created_at ${order === "asc" ? "ASC" : "DESC"}`,
  );
  return rows.map((r) => ({ role: r.role, respondentName: r.respondent_name, answers: r.answers, createdAt: new Date(r.created_at) }));
}
