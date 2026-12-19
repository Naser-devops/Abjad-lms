// Text-to-Speech that returns an audio Blob, so the avatar can play it with avatar.speak(blob).
// Uses the same Gemini API key as aiBrain.js. Gemini TTS detects the language from the text,
// so Arabic, English, Chinese, French and Spanish all work with this one function.

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Check the exact TTS model name that your API key can use in Google AI Studio (Models list).
const TTS_MODEL = "gemini-3.1-flash-tts-preview";
const TTS_VOICE = "Charon"; // a male voice, to match Omar

// Gemini returns raw 16-bit mono PCM. Browsers cannot decode raw PCM,
// so we put a standard 44-byte WAV header in front of it.
function pcmToWavBlob(pcm, sampleRate) {
  const header = new DataView(new ArrayBuffer(44));
  const writeText = (offset, text) => {
    for (let i = 0; i < text.length; i++) header.setUint8(offset + i, text.charCodeAt(i));
  };

  writeText(0, "RIFF");
  header.setUint32(4, 36 + pcm.length, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  header.setUint32(16, 16, true); // size of this block
  header.setUint16(20, 1, true); // 1 = PCM
  header.setUint16(22, 1, true); // mono
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true); // bytes per second
  header.setUint16(32, 2, true); // bytes per sample
  header.setUint16(34, 16, true); // bits per sample
  writeText(36, "data");
  header.setUint32(40, pcm.length, true);

  return new Blob([header, pcm], { type: "audio/wav" });
}

export async function textToSpeechBlob(text) {
  if (!API_KEY) throw new Error("VITE_GEMINI_API_KEY is missing in .env.local");

  // Remove markdown symbols so they are not read aloud
  const clean = (text || "").replace(/[*_#`~>]/g, "").replace(/\s+/g, " ").trim();
  if (!clean) throw new Error("Nothing to speak");

  // Do not wait forever
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${TTS_MODEL}:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: clean }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } },
            },
          },
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`TTS error ${res.status}: ${await res.text()}`);
    }

    const data = await res.json();
    const inline = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (!inline?.data) throw new Error("TTS returned no audio");

    // mimeType looks like "audio/L16;codec=pcm;rate=24000"
    const rate = Number(/rate=(\d+)/.exec(inline.mimeType || "")?.[1]) || 24000;
    const pcm = Uint8Array.from(atob(inline.data), (c) => c.charCodeAt(0));
    return pcmToWavBlob(pcm, rate);
  } catch (err) {
    if (err.name === "AbortError") throw new Error("TTS timed out", { cause: err });
    throw err;
  } finally {
    clearTimeout(timer);
  }
}