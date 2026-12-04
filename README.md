# FoodVerse

FoodVerse is a small full-stack MVP for food insights, meal ideas, kitchen checklists, and cooking inspiration. The React interface talks to a FastAPI backend.

## What works

- Sample nutrition lookup with serving-size scaling.
- Flexible sample meal ideas with dietary and allergy filters.
- A simple ingredient-based cooking starting point.
- Self-reported freshness and kitchen-safety checklists.
- Optional AI photo analysis for food identification and visible freshness cues.

Nutrition figures are approximate. Freshness results are not food-safety tests, and the hygiene checklist is not an inspection or certification. The meal planner is illustrative and does not provide medical advice.

## Run locally

Requires Node.js 20+ and Python 3.10+.

1. Install frontend packages: `npm.cmd install`
2. Create the backend virtual environment and install its dependencies:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   ```

3. Start both the backend and frontend from the project root: `npm.cmd run dev`
4. Open the Vite URL shown in the terminal (usually `http://localhost:5173`). The API health check is at `http://127.0.0.1:8000/api/health`.

The development command starts both servers and stops them together if either one exits. Install the backend requirements before running it.

## Optional Gemini photo analysis

Photo analysis is off unless a Gemini API key is configured. Copy `backend/.env.example` to `backend/.env`, set `GEMINI_API_KEY`, and restart the development server. Keep the key in `backend/.env`; never put it in `.env.example`, frontend code, or a commit. If a real key was shared or added to the example file, revoke it and use a newly generated key. The model defaults to `gemini-3.8-flash`. Uploaded images are sent to Google's Gemini API only when the user requests photo analysis. The API key is associated with its Google project, so the project ID is not needed in this app's request.

Without a key, all sample lookups, meal ideas, recipes, and checklists remain available.
