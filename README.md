# LinkedIn Post Analyzer

A beginner-friendly full-stack starter: **Next.js** (App Router) in `frontend/` and **FastAPI** in `backend/`. AI, authentication, and a database are intentionally left out for now so you can add them step by step.

## Prerequisites

- **Node.js** 18 or newer ([nodejs.org](https://nodejs.org/))
- **Python** 3.10 or newer ([python.org](https://www.python.org/downloads/))

## Project layout

```
frontend/     # Next.js + TypeScript + Tailwind
backend/      # FastAPI
userscript/   # Tampermonkey script for linkedin.com
```

## Install the frontend

```bash
cd frontend
npm install
```

## Install the backend

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

- **Windows (PowerShell):** `.\.venv\Scripts\Activate.ps1`
- **Windows (cmd):** `.\.venv\Scripts\activate.bat`
- **macOS / Linux:** `source .venv/bin/activate`

Then install dependencies:

```bash
pip install -r requirements.txt
```

## Run the frontend (separate terminal)

From the `frontend` folder:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Run the backend (separate terminal)

With the virtual environment activated, from the `backend` folder:

```bash
uvicorn app.main:app --reload --port 8000
```

- API root: [http://127.0.0.1:8000/](http://127.0.0.1:8000/) → short JSON with links (not the same as `/health`)
- Health check: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) → `{"status":"ok"}`
- Interactive docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

## LinkedIn (Tampermonkey)

Use the script on the real LinkedIn site while the backend is running. See **[userscript/README.md](userscript/README.md)** for install steps.

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Create a new script and paste `userscript/linkedin-analyzer.user.js`.
3. Open [linkedin.com/feed](https://www.linkedin.com/feed/) → click **Analyze post** on a card.

The backend allows `http://localhost:3000` (web app) and `https://www.linkedin.com` (userscript) during development.
