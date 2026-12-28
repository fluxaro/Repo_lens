# Engineering Implementation Plan: RepoLens v1 (90%+ Complete)

> **Objective:** Upgrade RepoLens from a raw workspace shell into a complete, self-explanatory product with a minimal, high-craft **Landing & URL Entry Page**, **zero-key fallback analysis for any public GitHub repo**, **real-time scan progress**, and **full end-to-end interactivity**.

---

## 1. Gap Analysis (What's Missing Right Now)
1. **No Landing / Entry Experience:** The app currently boots straight into the 3-pane workspace, leaving new users unsure what the tool does or where to paste a URL.
2. **Hard Dependency on `GEMINI_API_KEY` for Live Repos:** Pasting a real GitHub URL without an API key returns a `401` error instead of analyzing the repository.
3. **No Progress Feedback During Scanning:** Long GitHub + AI fetches show only a tiny spinner on the button instead of clear stage-by-stage progress.
4. **Missing Practical Export & Navigation Controls:** Users cannot easily return to the landing page, switch between curated examples, or export the generated Onboarding Guide as `ONBOARDING.md`.

---

## 2. Engineering Architecture Upgrades

### A. Minimal Landing & URL Entry Page (`src/components/LandingView.tsx`)
- **Hero URL Command Card:** Centered, hairline-bordered (`1px solid var(--border-hairline)`) input box accepting `https://github.com/owner/repo`, `owner/repo`, or `/local/path`, paired with a `#18181B` **Analyze Repository** CTA.
- **Quick-Try Pills:**
  - Instant Demo: `acme/edge-auth-gateway` (0ms load)
  - Live Public GitHub examples: `pmndrs/zustand`, `honojs/hono`, `expressjs/express`
- **How It Works (3-Step Minimal Strip):**
  1. **Ingest** — Fetches repo tree & prioritizes key entry points via GitHub REST API or local FS.
  2. **Map** — Builds an interactive module dependency graph on a 18px dot-grid canvas.
  3. **Onboard & Ask** — Generates a First-Day guide and answers questions with clickable `file:line` citations.
- **Scanning Progress Overlay:** Displays active stages (`Fetching repository tree...` → `Indexing source files...` → `Building architecture graph & guide...`).
- **Seamless Mode Switch:** Clicking **RepoLens** logo or **← New Repo** in `TopCommandBar` returns cleanly to the landing view.

### B. Zero-Key Heuristic Analyzer (`src/lib/heuristic-analyzer.ts`)
- Ensures **every public GitHub URL and local folder works out-of-the-box**, even without `GEMINI_API_KEY`:
  - **Module Grouping:** Groups indexed files by architectural directory (`src/routes`, `src/middleware`, `src/components`, `src/lib`, `app/api`, root config, etc.) into 5–8 clean React Flow nodes with non-overlapping layered coordinates.
  - **Static Import/Export Parsing:** Uses regex AST-lite scanning for `import ... from` and `export` statements to compute real `exportsCount`, `depsCount`, and directed dependency edges between modules.
  - **Auto-Generated Onboarding Guide:** Extracts project name, description, `package.json` / `pyproject.toml` scripts, detected stack, and entry-point files into a structured 4-section Markdown guide.
  - **Grounded Keyword Q&A:** Searches indexed files for matching symbols/terms and returns relevant snippets with exact `file:startLine-endLine` citations.
- **Seamless AI Upgrade:** When `GEMINI_API_KEY` is configured (in `.env.local` or via the UI **API Key** modal), `/api/analyze` and `/api/ask` automatically use **Gemini 2.5 Flash** for deeper semantic summaries, and label the active engine (`Gemini 2.5 Flash` vs `Static Heuristic`) in the UI.

### C. Workspace & Inspector Enhancements
- **Export `ONBOARDING.md`:** One-click copy/download of the full Onboarding Guide in `RightInspector.tsx`.
- **Smooth Line Scrolling in Code Modal:** `FilePreviewModal.tsx` auto-scrolls to `highlightRange.start` when opened from a `file:line` citation.
- **Mobile File Tree Drawer:** Allows toggling the file explorer on smaller viewports.

---

## 3. Execution & Verification Plan
1. Build `src/lib/heuristic-analyzer.ts` and integrate fallback into `/api/analyze` and `/api/ask`.
2. Create `src/components/LandingView.tsx` and wire `landing | workspace` state + progress UI in `src/app/page.tsx` and `TopCommandBar.tsx`.
3. Add `Export ONBOARDING.md` and auto-scroll in `RightInspector.tsx` and `FilePreviewModal.tsx`.
4. Run `npm run build` (TypeScript + production bundle check).
5. Test end-to-end against the running dev server (`POST /api/analyze` with a real public GitHub repo + `POST /api/ask` + browser visual check).
