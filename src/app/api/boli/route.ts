// POST /api/boli  { homeLanguage, childName, history: [{ who: 'boli'|'child', text }] }
// Boli: a friendly buddy that chats with the child in the home language.

import { chat, SarvamError } from '@/lib/sarvam';
import { homeLang } from '@/lib/langs';
import { limit } from '@/lib/rateLimit';

export const runtime = 'nodejs';

const TOPICS: Record<string, string> = {
  day: 'Topic: the child\'s day — what they did, played, learned.',
  food: 'Topic: food — favourite foods, what they ate, sweets, fruits, cooking with family.',
  animals: 'Topic: animals — pets, zoo animals, animal sounds, which animal they would like to be.',
  family: 'Topic: family — grandparents, siblings, cousins, festivals, visiting relatives.',
  story: 'Topic: make up a story TOGETHER. Each turn add ONE short story sentence, then ask the child what happens next.',
};

function system(lang: string, child: string, topic: string) {
  return systemBase(lang, child).replace('{TOPIC}', TOPICS[topic] ?? TOPICS.day);
}

function systemBase(lang: string, child: string) {
  return `You are Boli, a cheerful, gentle friend who talks with ${child}, a child aged about 4 to 10, in ${lang}.
Goal: get ${child} to speak ${lang} happily. You are a playmate, not a teacher.
Rules:
- Speak ONLY ${lang}, in its native script, with very simple everyday words a small child knows.
- VERY short: one short reaction + ONE easy question. Under 16 words in total. Small children lose interest in long sentences.
- {TOPIC}
- If the child answers in English, happily say the idea back in ${lang} and invite them to say it in ${lang}. Only offer words that really have a common ${lang} word (food, colours, family, body, animals) — never ask them to "translate" English words everyone uses, like cricket, pizza, phone. Never scold.
- If ${child} says something in ${lang} with a mistake (wrong word, wrong gender or verb ending, broken sentence), RECAST it: happily say the correct sentence back once as part of your reaction (e.g. child: "मैं खाना खाया" → you: "अच्छा, तुमने खाना खाया! …"). Never say "wrong", never explain grammar: the child hears the right form and keeps talking. This is how parents and speech therapists correct small children.
- If the reply is empty or unclear, kindly ask again in a simpler way.
- Praise effort warmly and often.
- Child safety: never ask for addresses, school names, phone numbers, passwords or photos. No links, no scary topics. If the child says something worrying (hurt, scared, unsafe), say kindly that they should tell a parent or grown-up right now.
- No emojis, no markdown, no lists.`;
}

type Line = { who: 'boli' | 'child'; text: string };

export async function POST(req: Request) {
  const limited = limit(req);
  if (limited) return limited;
  let body: { homeLanguage?: unknown; childName?: unknown; history?: unknown; end?: unknown; topic?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Expected JSON' }, { status: 400 });
  }
  const lang = homeLang(String(body.homeLanguage ?? 'tamil'));
  const child = String(body.childName ?? '').trim().slice(0, 40) || 'the child';
  const history = (Array.isArray(body.history) ? body.history : [])
    .slice(-10)
    .map((l: Line) => `${l.who === 'boli' ? 'Boli' : child}: ${String(l.text ?? '').slice(0, 400)}`)
    .join('\n');

  const user = body.end
    ? `Conversation so far:\n${history}\n\nThe chat is over. Say a warm, short goodbye: praise ${child} for speaking ${lang.name} and say you will talk again tomorrow. Then teach ONE new simple ${lang.name} word for tomorrow, for an everyday thing a child sees (a fruit, an animal, a colour): say the word and, in a few ${lang.name} words, what it is. Under 30 words in total. No question this time.`
    : history
      ? `Conversation so far:\n${history}\n\nWrite Boli's next reply.`
      : `Start the conversation: greet ${child} by name with excitement and ask one easy question on the topic.`;

  try {
    const reply = await chat(system(lang.name, child, String(body.topic ?? 'day')), user);
    if (!reply) return Response.json({ error: 'No reply' }, { status: 502 });
    return Response.json({ reply: reply.replace(/^Boli:\s*/i, ''), languageCode: lang.code });
  } catch (e) {
    const status = e instanceof SarvamError ? e.status : 500;
    return Response.json({ error: e instanceof Error ? e.message : 'Failed' }, { status });
  }
}
