import { allResponses } from "@/lib/db";
import { ROLES } from "@/lib/questions";

export const dynamic = "force-dynamic";
export const metadata = { title: "EcoPulse survey: results", robots: { index: false } };

export default async function Results({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  if (!process.env.RESULTS_KEY || key !== process.env.RESULTS_KEY) {
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Results are private</h1>
        <p className="mt-3 text-body">Open this page with the results key: <code>/results?key=…</code></p>
      </main>
    );
  }

  let docs: Awaited<ReturnType<typeof allResponses>>;
  try {
    docs = await allResponses("desc");
  } catch {
    return (
      <main className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Database not connected</h1>
        <p className="mt-3 text-body">Set DATABASE_URL (connect a Neon database to the Vercel project), then redeploy.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-wider text-brand">ECOPULSE QUESTIONNAIRE</p>
          <h1 className="font-display text-4xl font-bold">Results</h1>
          <p className="mt-1 text-body">{docs.length} response{docs.length === 1 ? "" : "s"} so far</p>
        </div>
        <a href={`/api/export?key=${encodeURIComponent(key)}`} className="rounded-xl bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark">
          Download CSV
        </a>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {ROLES.map((r) => (
          <div key={r.key} className="rounded-2xl border border-line bg-white p-5">
            <p className="text-sm text-body">{r.label}</p>
            <p className="font-display text-3xl font-bold text-brand">{docs.filter((d) => d.role === r.key).length}</p>
          </div>
        ))}
      </div>

      {ROLES.map((role) => {
        const rs = docs.filter((d) => d.role === role.key);
        if (!rs.length) return null;
        return (
          <section key={role.key} className="mt-12">
            <h2 className="font-display text-2xl font-bold">{role.label} <span className="text-body">· {rs.length}</span></h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {role.questions.map((q) => {
                if (q.type === "text") {
                  const texts = rs.map((d) => d.answers[q.id]).filter((v): v is string => typeof v === "string" && !!v);
                  return (
                    <div key={q.id} className="rounded-2xl border border-line bg-white p-5 md:col-span-2">
                      <p className="font-semibold">{q.label}</p>
                      {texts.length === 0 ? <p className="mt-2 text-sm text-body">No answers yet.</p> : (
                        <ul className="mt-3 space-y-2 text-sm">
                          {texts.slice(0, 30).map((t, i) => <li key={i} className="rounded-lg bg-paper p-3">{t}</li>)}
                        </ul>
                      )}
                    </div>
                  );
                }
                const counts = new Map(q.options!.map((o) => [o, 0]));
                let answered = 0;
                for (const d of rs) {
                  const v = d.answers[q.id];
                  const list = Array.isArray(v) ? v : v ? [v] : [];
                  if (list.length) answered++;
                  for (const o of list) counts.set(o, (counts.get(o) ?? 0) + 1);
                }
                return (
                  <div key={q.id} className="rounded-2xl border border-line bg-white p-5">
                    <p className="font-semibold">{q.label}</p>
                    <p className="text-xs text-body">{answered} answered{q.type === "multi" ? " · several choices allowed" : ""}</p>
                    <ul className="mt-3 space-y-2">
                      {[...counts].map(([opt, c]) => {
                        const pct = answered ? Math.round((c / answered) * 100) : 0;
                        return (
                          <li key={opt} className="text-sm">
                            <div className="flex justify-between gap-3"><span>{opt}</span><span className="tabular-nums text-body">{c} · {pct}%</span></div>
                            <div className="mt-1 h-2 rounded-full bg-paper"><div className="h-2 rounded-full bg-brand" style={{ width: `${pct}%` }} /></div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
