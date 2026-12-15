# Siya

A small wellbeing companion web app: write a private journal, track your mood over time, read a motivational quote, and look up possible conditions from symptoms.

**Live demo:** https://siya-two.vercel.app

## Problem / who it's for

Journaling and mood tracking apps often require an account and store your writing on someone else's server. Siya is for people who want a lightweight, no-signup place to reflect on how they feel, with entries kept on their own device. The symptom checker is an extra, educational tool built on a classic machine learning model.

## Features

- **Journal** - create, edit and delete entries, each with a title, content and a mood. Implemented.
- **Mood tracker** - bar chart of your logged moods, built with Recharts. Implemented.
- **Quotes** - random motivational quote, fetched from the public `api.quotable.io` service. Implemented.
- **Symptom-based disease identifier** (`/app-ide`) - pick symptoms (with related-symptom suggestions), get a predicted condition and precautions from the Flask API. Implemented.
- **Backup** (`/account`) - export your local data to a JSON file and import it again. Implemented.
- **Recommendations, calories, app section** (`/app-reco`, `/app-calo`, `/app-app`) - planned. These routes currently show an "under construction" page.

## Tech stack

- Frontend: React 18, Vite, React Router, SCSS, Recharts, react-icons, react-transition-group
- Backend: Flask, flask-cors, scikit-learn (`DecisionTreeClassifier`), pandas, NumPy, joblib
- Hosting: frontend on Vercel, API on Render

## Architecture

```mermaid
flowchart LR
    U[User] --> SPA[React SPA<br/>Vite]
    SPA -- localStorage --> LS[(Journal entries<br/>in the browser)]
    SPA -- HTTP/JSON --> API[Flask API<br/>flask/server.py]
    API --> ML[Decision tree model<br/>model_save.pkl + CSV datasets]
```

The journal and mood data never leave the browser. Only the selected symptoms are sent to the Flask API, which exposes `/predict`, `/get_prec`, `/get_all_syms` and `/get_related_syms`.

## Project structure

```
src/
  App.jsx            route table
  views/             pages (Journal, MoodTracker, Quotes, AppDiseaseId, Account, ...)
  contexts/          AuthContext.jsx (local journal storage, export/import), MiscContext.jsx
  components/        shared components; BackUrl.js holds the API URL
  styles/            SCSS
flask/
  server.py          Flask app and endpoints
  ml.py              data loading, training, prediction
  retrain.py         regenerates model_save.pkl
  datasets/          symptom CSVs used for training and lookups
requirements.txt     Python dependencies (repo root)
```

## Local setup

### Frontend

Requires Node.js and npm.

```bash
npm install
npm run dev      # development server
npm run build    # production build to dist/
```

By default the app calls the hosted API (see below), so the symptom checker works without running Flask locally.

### Flask API

`requirements.txt` notes Python 3.11.

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cd flask
python server.py               # listens on 0.0.0.0, port from $PORT or 5000
```

Run it from inside `flask/`, since `server.py` imports `ml` directly. If you change scikit-learn or NumPy versions, regenerate the model pickle with `python flask/retrain.py`.

To use your local API, set `backend_url` in `src/components/BackUrl.js` to `http://localhost:5000`.

## Environment / config

There are no `.env` files. The only setting is the API base URL in `src/components/BackUrl.js`, currently the Render deployment. The API's port can be set with the `PORT` environment variable. Note that a free-tier Render instance may take a while to wake up on the first request.

## Privacy

Journal entries and your display name are stored in your browser's `localStorage` and are not uploaded anywhere. Clearing site data removes them, so use the export option on the Account page to keep a backup. Login was removed; the app is local-only. The symptom checker sends the symptoms you select to the API; the quotes page requests a quote from a third-party service.

## Medical disclaimer

The symptom checker is for educational purposes only. It is a simple decision tree trained on a public dataset and is not a diagnostic tool or medical advice. Always consult a qualified health professional about medical concerns.

## Screenshots

<!-- TODO: add screenshots (home, journal, mood tracker, symptom checker) under docs/ or public/ and link them here. -->

## Known limitations

- `npm run lint` currently fails: ESLint 9 requires `eslint.config.js`, but the repo still uses `.eslintrc.cjs`. `npm run build` succeeds.
- No automated tests.
- Several sections are placeholders (see Features).
- Journal data is per browser and per device; there is no sync.
- The API URL is hard-coded rather than read from an environment variable.
- The API can be slow on first request (hosted on Render), and the Flask server has no input validation beyond basic error handling.
- The prediction model is a single decision tree on a public dataset, so its output is not reliable.

## Roadmap

- Fix the ESLint 9 flat config so lint passes
- Move the API URL to a Vite environment variable (`VITE_*`)
- Build the recommendations and calorie tracking sections
- Add tests for the journal storage logic and the Flask endpoints
- Add screenshots
