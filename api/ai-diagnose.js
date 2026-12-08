import { fetchWithTimeout, json, rateLimited } from './_lib.js';

// Optional AI second opinion for Plant Doctor. Needs GEMINI_API_KEY.
// Without the key the app uses its built-in symptom and colour analysis only.
const MODEL = 'gemini-2.5-flash';
const LANG_NAME = { en: 'English', hi: 'Hindi (Devanagari script)', kn: 'Kannada (Kannada script)' };
const MAX_B64 = 2_800_000; // about 2 MB of image bytes

const str = (v, max = 300) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 8).map((x) => x.slice(0, 300)) : []);

export async function POST(request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json({ error: 'not_configured' }, 501);
  if (rateLimited(request, 8, 60_000)) return json({ error: 'rate_limited' }, 429);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const image = typeof body?.image === 'string' ? body.image : '';
  const lang = LANG_NAME[body?.lang] ? body.lang : 'en';
  if (!image || image.length > MAX_B64 || !/^[A-Za-z0-9+/=]+$/.test(image)) return json({ error: 'bad_image' }, 400);
  // JPEG magic bytes in base64 start with "/9j/".
  if (!image.startsWith('/9j/')) return json({ error: 'bad_image' }, 400);

  const crop = str(body?.crop, 60);
  const symptoms = list(body?.symptoms).join(', ');
  const notes = str(body?.notes, 500);

  const prompt = `You are an agricultural plant pathologist helping an Indian farmer.
Analyse the photo. The farmer says the crop is "${crop || 'unknown'}". Reported symptoms: ${symptoms || 'none'}. Notes: ${notes || 'none'}.
Rules:
- If the image is not a plant, set isPlant=false and leave other fields empty.
- If the image is blurry, dark or unclear, set imageQuality="poor".
- Never invent a disease. If you are not confident, set reliable=false and confidence below 0.5, and list possible causes in alternatives.
- Recommend only active ingredients for chemicals, never brand names, and remind to follow the label.
- Respond in ${LANG_NAME[lang]}. Keep scientificName in Latin. Use simple words a farmer understands.
Return JSON only with keys: isPlant (boolean), imageQuality ("good"|"poor"), plantName, diseaseName, scientificName, confidence (0 to 1), severity, symptoms (array), explanation, alternatives (array), immediateSteps (array), organicTreatment (array), chemicalTreatment (array), prevention (array), reliable (boolean).`;

  try {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ inline_data: { mime_type: 'image/jpeg', data: image } }, { text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
        }),
      },
      40000,
    );
    if (!res.ok) return json({ error: 'upstream' }, 502);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    let r;
    try {
      r = JSON.parse(text);
    } catch {
      return json({ error: 'invalid_ai_response' }, 502);
    }
    const confidence = Math.max(0, Math.min(1, Number(r.confidence) || 0));
    return json({
      isPlant: r.isPlant === true,
      imageQuality: r.imageQuality === 'poor' ? 'poor' : 'good',
      plantName: str(r.plantName, 80),
      diseaseName: str(r.diseaseName, 120),
      scientificName: str(r.scientificName, 120),
      confidence,
      severity: str(r.severity, 40),
      symptoms: list(r.symptoms),
      explanation: str(r.explanation, 1200),
      alternatives: list(r.alternatives),
      immediateSteps: list(r.immediateSteps),
      organicTreatment: list(r.organicTreatment),
      chemicalTreatment: list(r.chemicalTreatment),
      prevention: list(r.prevention),
      // Server-side guard: never mark low-confidence results as reliable.
      reliable: r.reliable === true && confidence >= 0.5 && r.isPlant === true,
    });
  } catch {
    return json({ error: 'upstream' }, 502);
  }
}
