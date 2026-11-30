// POST /api/ask  { question, languageCode, facts }
// Answers a parent's / grandparent's spoken question from the app's own numbers,
// in the language the question was asked in.

import { chat, SarvamError } from '@/lib/sarvam';
import { codeName } from '@/lib/langs';
import { limit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const SYSTEM = `You are Ghar Ki Boli, a warm helper for Indian families who want their child to keep speaking the family's home language.
Rules:
- Reply ONLY in {LANG}, written in its native script (English replies in plain English). Hindi and other Indian languages: simple everyday words.
- At most 25 words. One number from the facts, then one small practical suggestion.
- Use ONLY the numbers in the facts. If the facts do not answer the question, say you only know what was recorded, and suggest recording a sample.
- Numbers come from short recorded samples, not the whole day: say "in the recorded samples" (translated), never "today the child heard".
- Never diagnose, never mention speech disorders, never give medical advice.
- No markdown, no emojis, no lists.`;

export async function POST(req: Request) {
  const limited = limit(req);
  if (limited) return limited;
  let body: { question?: unknown; languageCode?: unknown; facts?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Expected JSON' }, { status: 400 });
  }
  const question = String(body.question ?? '').trim().slice(0, 500);
  if (!question) return Response.json({ error: 'Empty question' }, { status: 400 });
  const lang = codeName(typeof body.languageCode === 'string' ? body.languageCode : null);
  const facts = JSON.stringify(body.facts ?? {}).slice(0, 4000);

  try {
    const answer = await chat(
      SYSTEM.replace('{LANG}', lang),
      `Facts (JSON): ${facts}\n\nQuestion: ${question}`,
    );
    if (!answer) return Response.json({ error: 'No answer' }, { status: 502 });
    return Response.json({ answer });
  } catch (e) {
    const status = e instanceof SarvamError ? e.status : 500;
    return Response.json({ error: e instanceof Error ? e.message : 'Failed' }, { status });
  }
}
