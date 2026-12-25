import { allResponses } from "@/lib/db";
import { ROLES } from "@/lib/questions";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  const s = Array.isArray(v) ? v.join("; ") : v == null ? "" : String(v);
  // Quote every cell; a leading = + - @ is prefixed so spreadsheets don't run it as a formula.
  return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
};

// GET /api/export?key=...  → one CSV with a column per question (role-prefixed).
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  if (!process.env.RESULTS_KEY || key !== process.env.RESULTS_KEY) {
    return new Response("Not authorised", { status: 401 });
  }
  const docs = await allResponses("asc");

  const cols = ROLES.flatMap((r) => r.questions.map((q) => ({ role: r.key, id: q.id })));
  const header = ["submitted_at", "role", "name", ...cols.map((c) => `${c.role}.${c.id}`)];
  const rows = docs.map((d) => [
    d.createdAt.toISOString(),
    d.role,
    d.respondentName ?? "",
    ...cols.map((c) => (c.role === d.role ? d.answers[c.id] : "")),
  ]);
  const csv = [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");

  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ecopulse-survey-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
