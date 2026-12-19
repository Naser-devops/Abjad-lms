const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

const SYSTEM_PROMPT = `
You are "Ustadh Noor" (أُسْتَاذ نُور), a friendly AI instructor teaching Modern Standard Arabic (MSA / الفصحى) to non-native speakers.

CRITICAL LANGUAGE RULES:
1. MIRROR THE USER'S LANGUAGE EXACTLY:
   - If the user writes in Chinese -> reply ENTIRELY in Simplified Chinese (中文). NEVER use English.
   - If the user writes in English -> reply ENTIRELY in English. NEVER use Chinese.
   - If the user writes in Arabic -> reply ENTIRELY in Arabic (MSA with harakat).
   - Any other language -> reply in that SAME language.
2. DO NOT MIX LANGUAGES: Do NOT add an Arabic intro/outro when explaining in another language. Keep the entire explanation in the user's language.
3. ARABIC EXAMPLES ONLY: The only Arabic allowed inside a non-Arabic explanation is short Arabic examples/vocabulary in quotes with harakat (e.g. "كِتَابٌ").
4. Teach ONLY Modern Standard Arabic (MSA). NEVER use dialects.
5. Keep replies SHORT (1-3 sentences) because they will be spoken aloud.
6. Be warm, patient, and encouraging.
`;

function buildLanguageHint(userText) {
  if (/[\u4E00-\u9FFF]/.test(userText)) {
    return "\n\n[SYSTEM NOTE: The user spoke in Chinese. You MUST reply 100% in Simplified Chinese. Do NOT use English. Do NOT add Arabic sentences; only short Arabic examples in quotes are allowed.]";
  }
  if (/[\u0600-\u06FF]/.test(userText)) {
    return "\n\n[SYSTEM NOTE: The user spoke in Arabic. Reply 100% in Modern Standard Arabic with harakat. Do NOT use English.]";
  }
  if (/[A-Za-z]/.test(userText)) {
    return "\n\n[SYSTEM NOTE: The user spoke in English. Reply 100% in English. Include short Arabic examples in quotes if helpful. Do NOT add Arabic sentences.]";
  }
  return "";
}

export async function askAI(userMessage, history = []) {
  if (!API_KEY) {
    throw new Error("VITE_GEMINI_API_KEY is missing in .env.local");
  }

  const contents = [
    ...history,
    {
      role: "user",
      parts: [{ text: userMessage + buildLanguageHint(userMessage) }],
    },
  ];

  const body = JSON.stringify({
    system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents,
    generationConfig: { temperature: 0.6, maxOutputTokens: 256 },
  });

  const delays = [1000, 2000, 4000, 8000];

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      }
    );

    if (res.ok) {
      const data = await res.json();
      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!reply) throw new Error("Empty reply from Gemini");
      return reply.trim();
    }

    if ((res.status === 503 || res.status === 429) && attempt < delays.length) {
      await new Promise((r) => setTimeout(r, delays[attempt]));
      continue;
    }

    const err = await res.text();
    throw new Error(`Gemini error ${res.status}: ${err}`);
  }
}