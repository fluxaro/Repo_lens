# RepoLens — Autonomous Repo Onboarding & Architecture Explorer

RepoLens turns any public GitHub repository or local codebase into an interactive architecture map, a structured **First-Day Onboarding Guide**, and a **Cited Q&A** workspace—designed with a minimal, border-first developer interface.

---

## Features

- **Minimal Landing & URL Entry:** Paste any `https://github.com/owner/repo`, `owner/repo`, or `/local/path`, or pick from recent repositories saved in `localStorage`.
- **Interactive Dot-Grid Architecture Canvas:** Powered by `@xyflow/react` with compact module cards, `exports · deps` telemetry, animated dependency edges, zoom/fit controls, and directional pan buttons.
- **First-Day Onboarding Guide + Markdown Export:** Automatically summarizes architecture overview, key entry points, module breakdown, and local setup commands—with one-click **Export .md**.
- **Cited Q&A (`file:line`):** Ask codebase questions and click any citation pill to pan the canvas to the owning module and open the source file scrolled to the exact highlighted line range.
- **On-Demand File Explorer:** Browse the repository tree with inline filtering and open any file on demand from GitHub or local disk.
- **Works With or Without an API Key:**
  - **Zero-Key Static Analyzer:** Built-in heuristic engine groups modules, resolves workspace/relative imports, and answers symbol queries out of the box.
  - **Gemini 2.5 Flash Upgrade:** Add your own `GEMINI_API_KEY` (via `.env.local` or the in-app **API Key** modal with live verification) for semantic architecture synthesis and deeper Q&A.
- **Light & Dark Themes:** Persistent theme toggle with `1px` hairline borders and `Geist` + `Geist Mono` typography.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, CSS custom properties (Light & Dark) |
| Canvas | `@xyflow/react` (React Flow) |
| AI Engine | `@google/genai` (`gemini-2.5-flash`) + Static Heuristic Fallback |
| Markdown & Icons | `react-markdown`, `remark-gfm`, `lucide-react` |

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional Environment Variables

Copy `.env.example` to `.env.local` if you want server-side defaults:

```bash
cp .env.example .env.local
```

- `GEMINI_API_KEY` — Enables Gemini 2.5 Flash for semantic architecture mapping & Q&A. *(Users can also add and verify their own key directly in the UI.)*
- `GITHUB_TOKEN` — Increases GitHub REST API rate limits when scanning public repositories.

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts       # Repo ingestion + Gemini / heuristic analysis
│   │   ├── ask/route.ts           # Grounded Q&A with file:line citations
│   │   ├── file/route.ts          # On-demand file fetching (GitHub / local)
│   │   └── validate-key/route.ts  # Live Gemini API key verification
│   ├── globals.css                # Minimal Light/Dark design tokens
│   ├── layout.tsx                 # Geist Sans & Mono fonts
│   └── page.tsx                   # Landing <-> Workspace state & orchestration
├── components/
│   ├── LandingView.tsx            # Hero URL entry, examples & recent repos
│   ├── TopCommandBar.tsx          # Breadcrumb, git pills, ⌘K input, theme & key
│   ├── LeftFileRail.tsx           # Filterable file tree & index status bar
│   ├── ArchitectureCanvas.tsx     # Dot-grid React Flow canvas & pan/zoom bar
│   ├── ModuleNode.tsx             # Compact module card with telemetry footer
│   ├── RightInspector.tsx         # Onboarding Guide & Cited Q&A tabs
│   ├── FilePreviewModal.tsx       # Syntax-clean viewer with line highlights
│   └── ApiKeyModal.tsx            # BYOK modal with verify & localStorage save
├── lib/
│   ├── ingest.ts                  # GitHub REST & local FS repo ingestion
│   ├── heuristic-analyzer.ts      # Zero-key module, edge & Q&A analyzer
│   └── gemini.ts                  # Gemini 2.5 Flash structured schema prompts
└── types/
    └── repo.ts                    # Shared TypeScript interfaces
```

---

## Scripts

- `npm run dev` — Start the development server
- `npm run build` — Typecheck and build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
