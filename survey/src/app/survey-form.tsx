"use client";

import { useState, useTransition } from "react";
import { ROLES, type Answers, type Question } from "@/lib/questions";
import { submitSurvey } from "./actions";

export default function SurveyForm() {
  const [roleKey, setRoleKey] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const role = ROLES.find((r) => r.key === roleKey);

  function setSingle(id: string, v: string) {
    setAnswers((a) => ({ ...a, [id]: v }));
  }
  function toggleMulti(id: string, v: string) {
    setAnswers((a) => {
      const cur = Array.isArray(a[id]) ? (a[id] as string[]) : [];
      return { ...a, [id]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!role) return;
    const missing = role.questions.find((q) => {
      const v = answers[q.id];
      return q.required && (v === undefined || v === "" || (Array.isArray(v) && v.length === 0));
    });
    if (missing) {
      setError(`Please answer: “${missing.label}”`);
      document.getElementById(`q-${missing.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await submitSurvey({ role: role.key, respondentName: name, answers, website: honeypot });
      if (res.ok) {
        setDone(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setError(res.error ?? "Something went wrong.");
    });
  }

  if (done) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-16 text-center">
        <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-green-100 text-green-700">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
        </div>
        <h1 className="font-display text-3xl font-bold">Thank you!</h1>
        <p className="mt-3 text-body">Your answers have been saved. They will help shape how EcoPulse works for Buea.</p>
        <button
          className="mt-8 rounded-xl border border-line bg-white px-5 py-3 font-semibold text-brand hover:bg-brand-soft"
          onClick={() => { setDone(false); setRoleKey(null); setAnswers({}); setName(""); setConsent(false); }}
        >
          Submit another response
        </button>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl px-5 py-8">
      <section className="rounded-2xl border border-line bg-white p-6 sm:p-8">
        <p className="text-sm font-semibold tracking-wider text-brand">QUESTIONNAIRE · ABOUT 5 MINUTES</p>
        <h1 className="mt-2 font-display text-3xl font-bold leading-tight sm:text-4xl">How is waste collected where you live?</h1>
        <p className="mt-4 text-body">
          I’m building <b className="text-ink">EcoPulse</b>, a system that lets residents report full bins, helps the council send
          the nearest collection crew, and lets people book a private pickup to their door. Your answers tell me what Buea
          actually needs.
        </p>
        <label className="mt-6 flex items-start gap-3 rounded-xl bg-brand-soft p-4">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span className="text-sm text-ink">
            I agree to take part. I understand my answers are anonymous, my name is optional, and the results are used only
            for this academic project.
          </span>
        </label>
      </section>

      {consent && (
        <section className="mt-6">
          <h2 className="font-display text-xl font-bold">Who are you?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {ROLES.map((r) => (
              <button
                type="button"
                key={r.key}
                onClick={() => { setRoleKey(r.key); setAnswers({}); setError(null); }}
                className={`rounded-2xl border-2 bg-white p-5 text-left transition ${roleKey === r.key ? "border-brand ring-4 ring-brand/10" : "border-line hover:border-brand/50"}`}
              >
                <p className="font-display text-lg font-bold">{r.label}</p>
                <p className="mt-1 text-sm text-body">{r.blurb}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {consent && role && (
        <section className="mt-8 space-y-4">
          <div className="rounded-2xl border border-line bg-white p-5">
            <label className="block text-sm font-semibold" htmlFor="name">Your name <span className="font-normal text-body">(optional)</span></label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
              className="mt-2 w-full rounded-xl border border-line px-4 py-3 outline-none focus:border-brand" placeholder="Leave blank to stay anonymous" />
          </div>

          {role.questions.map((q, i) => (
            <QuestionCard key={q.id} q={q} n={i + 1} value={answers[q.id]} onSingle={setSingle} onMulti={toggleMulti} />
          ))}

          <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)}
            className="hidden" aria-hidden="true" name="website" />

          {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}

          <button type="submit" disabled={pending}
            className="w-full rounded-xl bg-brand px-6 py-4 font-display text-lg font-bold text-white hover:bg-brand-dark disabled:opacity-60">
            {pending ? "Saving…" : "Submit my answers"}
          </button>
        </section>
      )}
    </form>
  );
}

function QuestionCard({ q, n, value, onSingle, onMulti }: {
  q: Question; n: number; value: string | string[] | undefined;
  onSingle: (id: string, v: string) => void; onMulti: (id: string, v: string) => void;
}) {
  return (
    <fieldset id={`q-${q.id}`} className="rounded-2xl border border-line bg-white p-5">
      <legend className="sr-only">{q.label}</legend>
      <p className="font-semibold">
        <span className="mr-2 text-brand">{n}.</span>{q.label}
        {q.required && <span className="ml-1 text-amber" aria-label="required">*</span>}
      </p>
      {q.hint && <p className="mt-1 text-sm text-body">{q.hint}</p>}
      {q.type === "text" ? (
        <textarea rows={3} maxLength={1500} value={(value as string) ?? ""} onChange={(e) => onSingle(q.id, e.target.value)}
          className="mt-3 w-full rounded-xl border border-line px-4 py-3 outline-none focus:border-brand" placeholder="Type your answer" />
      ) : (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {q.options!.map((opt) => {
            const checked = q.type === "single" ? value === opt : Array.isArray(value) && value.includes(opt);
            return (
              <label key={opt} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${checked ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"}`}>
                <input
                  type={q.type === "single" ? "radio" : "checkbox"}
                  name={q.id}
                  className="h-4 w-4 accent-brand"
                  checked={checked}
                  onChange={() => (q.type === "single" ? onSingle(q.id, opt) : onMulti(q.id, opt))}
                />
                {opt}
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
