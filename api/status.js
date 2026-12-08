import { json } from './_lib.js';

// Tells the app which optional features have keys configured. Never returns the keys themselves.
export function GET() {
  return json({
    gemini: Boolean(process.env.GEMINI_API_KEY),
    mandi: Boolean(process.env.DATA_GOV_IN_API_KEY),
  });
}
