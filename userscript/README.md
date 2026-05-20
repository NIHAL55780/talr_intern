# LinkedIn Tampermonkey script

Runs **on linkedin.com** while you are logged in. Each feed post gets an **Analyze post** button that calls your local FastAPI backend (same `/analyze` and `/send-email` as the web app).

## Prerequisites

1. [Tampermonkey](https://www.tampermonkey.net/) installed in Chrome (or Edge/Firefox).
2. Backend running from `backend/`:

   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

3. `backend/.env` configured (`GROQ_API_KEY`, and Gmail vars if you use **Send Email**).

## Install the script

1. Open Tampermonkey → **Create a new script**.
2. Delete the template and paste the full contents of [`linkedin-analyzer.user.js`](./linkedin-analyzer.user.js).
3. Save (Ctrl+S).
4. Ensure the script is **enabled**.

Or: Tampermonkey → **Utilities** → import from file if your version supports it.

## Use it

1. Go to [LinkedIn feed](https://www.linkedin.com/feed/) while logged in.
2. Look at the **bottom-right** of the screen — purple bar with two buttons (v0.3).
3. **Analyze post in view** — scroll so one post is in the middle of the screen, then click.
4. If that fails → **Paste post text** → copy the post from LinkedIn, paste, **Analyze**.
5. Results open in a panel on the right. Hiring posts → **Send email** or **Copy draft**.

Ignore `chrome-extension://invalid/` errors in the console — those come from LinkedIn, not this script.

## Change API URL

Default: `http://127.0.0.1:8000`

In Tampermonkey, open the script dashboard → this script → **Settings** tab, or run in the browser console on LinkedIn:

```js
GM_setValue("api_base", "https://your-deployed-api.example.com");
```

(Requires adding `@connect your-deployed-api.example.com` in the script header if not localhost.)

## Troubleshooting

| Problem | Fix |
|--------|-----|
| No **Analyze post** button | Refresh feed; open a post with visible text. LinkedIn DOM changes may require selector updates in the script. |
| Network / API error | Start backend; check [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health). |
| Empty post text | Open the full post (`.../posts/...`) and try again. |
| Send Email fails | Check `EMAIL_ADDRESS` and `EMAIL_APP_PASSWORD` in `backend/.env`. |

## Privacy

Post text is sent only to **your** API (localhost by default), not to third parties other than what your backend already does (Groq, Gmail).
