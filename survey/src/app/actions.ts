"use server";

import { saveResponse } from "@/lib/db";
import { roleByKey, type Answers } from "@/lib/questions";

// Public action — anyone with the link can answer. Everything is checked against
// the question set, so only known questions and known options are ever stored.
export async function submitSurvey(input: {
  role: string;
  respondentName?: string;
  answers: Answers;
  website?: string; // honeypot: real people never see or fill this field
}): Promise<{ ok: boolean; error?: string }> {
  if (input.website) return { ok: true };

  const role = roleByKey(String(input.role));
  if (!role) return { ok: false, error: "Please choose who you are." };

  const clean: Answers = {};
  for (const q of role.questions) {
    const raw = input.answers?.[q.id];
    if (q.type === "text") {
      const v = typeof raw === "string" ? raw.trim().slice(0, 1500) : "";
      if (v) clean[q.id] = v;
    } else if (q.type === "single") {
      if (typeof raw === "string" && q.options?.includes(raw)) clean[q.id] = raw;
    } else {
      const arr = Array.isArray(raw) ? raw.filter((v) => typeof v === "string" && q.options?.includes(v)) : [];
      if (arr.length) clean[q.id] = [...new Set(arr)];
    }
    if (q.required && clean[q.id] === undefined) {
      return { ok: false, error: `Please answer: “${q.label}”` };
    }
  }

  try {
    await saveResponse({ role: role.key, respondentName: input.respondentName?.trim().slice(0, 80) || null, answers: clean });
  } catch {
    return { ok: false, error: "We couldn’t save your answers. Please try again in a moment." };
  }
  return { ok: true };
}
