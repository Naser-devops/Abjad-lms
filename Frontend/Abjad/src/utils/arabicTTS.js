export async function textToArabicAudioBlob(text) {
  if (!text || !text.trim()) throw new Error("Empty text");

  const voice = "ar-XA-Wavenet-B";
  const url = `https://api.streamelements.com/kappa/v2/speech?voice=${voice}&text=${encodeURIComponent(text)}`;

  // timeout حتى ما يعلق للأبد
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`TTS failed: ${res.status}`);
    const blob = await res.blob();
    if (!blob.size) throw new Error("Empty audio");
    return blob;
  } finally {
    clearTimeout(timer);
  }
}