# Fix: nothing shows on LinkedIn

Your backend is OK if you see `GET /health 200`. The script is **not** running until you see **`POST /analyze`** after clicking Analyze.

## A. Tampermonkey (purple buttons on LinkedIn)

### 1. Install script from file (most reliable)

1. Open Tampermonkey → **Dashboard**.
2. Click **Utilities** tab.
3. Under **Import**, choose **Choose file**.
4. Pick: `c:\talr_ai_1.2\userscript\linkedin-analyzer.user.js`
5. Confirm import → script must show **v0.3.1**.

### 2. Or paste manually

1. Dashboard → **LinkedIn Post Analyzer (Talr)** (or create new).
2. Delete everything. Paste full file from repo. Save (**Ctrl+S**).
3. First line of editor must include `@version 0.3.1`.

### 3. Enable on LinkedIn

1. Dashboard → script row → toggle **On**.
2. Click script name → **Settings** → **Enabled** checked.
3. **Include** should match `https://www.linkedin.com/*`.

### 4. Test

1. Open **https://www.linkedin.com/feed/**
2. **Ctrl+Shift+R** (hard refresh).
3. You must see:
   - **Green box top-left:** `TALR ACTIVE`
   - **Bottom-right:** purple **Analyze post in view** and **Paste post text**

4. F12 → Console → type: `document.getElementById('talr-badge')`  
   - If `null` → script not running (repeat import).
   - If an element → script works; use **Paste post text**.

### 5. Tampermonkey still off?

- Chrome → `chrome://extensions` → Tampermonkey **On**.
- Turn off other LinkedIn userscripts temporarily.
- Try Incognito window with only Tampermonkey allowed.

---

## B. Bookmarklet (no Tampermonkey UI needed)

1. Backend running on port 8000.
2. Create a bookmark. Name: `Talr Analyze`.
3. URL: copy the **entire** one-line from `bookmarklet-analyze.txt`.
4. On LinkedIn feed, copy a post → click bookmark → paste → OK.
5. Alert shows results. Backend should log `POST /analyze`.

---

## C. Web app (always works)

1. Backend + `cd frontend` → `npm run dev`
2. Open http://localhost:3000
3. Paste post → Analyze Post
