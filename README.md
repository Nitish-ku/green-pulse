# GREEN PULSE

Grow Smarter. Harvest Better.

A multilingual (English, हिंदी, ಕನ್ನಡ) farming assistant for Indian farmers:

- **Smart Crop Advisor**: land, soil, previous crop, water and preferences go in. The top 5 ranked crops come out, each with a full cultivation guide, fertilizer schedule, irrigation plan, crop calendar and a cost and profit calculator (3 scenarios, ROI, break-even, charts, 5-crop comparison).
- **Plant Doctor**: upload or take a photo, tick the symptoms you see, and get the likely problem with treatment, a recovery plan and alternatives. If the match is weak, it says "Unable to identify the disease reliably" instead of guessing.
- **Weather**: live forecast, rain alerts and soil moisture for the farmer's own location. A location is never assumed.
- **Farming Guide**: soil, fertilizer, irrigation, organic farming, rotation, pests, disease, sustainability and government schemes, in all 3 languages.
- **My Dashboard**: saved plans, diagnoses and reports, stored on the device.

## Works with zero API keys

Everything runs without keys or paid services:

| Feature | Source | Key needed |
|---|---|---|
| Location lookup, weather, soil moisture, past-year climate | Open-Meteo | No |
| Crop photos | Wikipedia | No |
| Crop ranking, economics, fertilizer and irrigation plans | Built-in agronomy rules (`src/lib`, `src/data`) | No |
| Plant Doctor | Built-in photo checks (blur, light, plant presence, lesion colours) and symptom matching against 38 problems | No |
| Crop prices | MSP 2025-26 / 2026-27, sugarcane FRP; vegetables use labelled estimates. Farmers can type their local mandi price | No |
| Storage | Browser localStorage | No |

### Optional extras (only if you get keys later)

Add these in Vercel, Project Settings, Environment Variables, then redeploy. The app detects them by itself through `/api/status`:

- `DATA_GOV_IN_API_KEY`: live AGMARKNET mandi prices (free key from data.gov.in).
- `GEMINI_API_KEY`: an AI second opinion on Plant Doctor photos, answered in the farmer's language.

Without them, those panels show a short note and the rest of the app is unaffected.

## Deploy (GitHub to Vercel)

1. Push this folder to a GitHub repo.
2. In Vercel: Add New Project, import the repo. Framework is detected as Vite. Build command `npm run build`, output `dist` (already set in `vercel.json`).
3. Deploy. No environment variables are required.

`vercel.json` routes all page URLs to the app (so `/plan/...` links work on refresh) while leaving `/api/*` to the serverless routes.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check and production build
npm run i18n:check # every Hindi and Kannada string present, placeholders intact
npm run i18n:keys  # every key used in code exists in English
```

## Project layout

```
api/            optional serverless routes (status, mandi, ai-diagnose)
src/data/       crops, diseases, states, prices
src/lib/        advisor scoring, economics, weather, image analysis, diagnosis
src/i18n/       en / hi / kn dictionaries (type-checked to be complete)
src/pages/      Home, Advisor, Plan, Doctor, Guide, Dashboard, About
src/components/ shared UI, weather card, crop guide, economics, diagnosis view
```

## Honest limits

- Plant Doctor without a key does not "see" diseases the way a trained model does. It checks the photo and matches the symptoms the farmer confirms. That is why it reports confidence and refuses to name a disease when the evidence is weak.
- Yields, costs and vegetable prices are planning estimates, not promises. Local prices and costs vary, so farmers can override the price.
- Hindi and Kannada text should be reviewed by a native speaker before a wide launch.
- Pesticide advice names active ingredients only. Always follow the product label and local KVK or agriculture officer guidance. Kisan Call Centre: 1800-180-1551.
