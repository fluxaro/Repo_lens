# Implementation Plan: Repo Onboarding & Architecture Explorer

> **Project Directory:** `/home/fluxaro/.gemini/antigravity/scratch/repo-explorer`  
> **Goal:** A minimal, portfolio-grade AI developer tool that ingests a GitHub repository (or local folder), maps its architecture onto an interactive dot-grid canvas, generates a "First Day" onboarding guide, and answers questions with clickable `file:line` citations.

---

## 1. Tech Stack

- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Interactive Architecture Canvas:** `@xyflow/react` (React Flow) — enables custom node cards, orthogonal `1px` connector lines, `16px–20px` dot-grid background, pan/zoom, and click-to-highlight from citations
- **Icons & Markdown:** `lucide-react` (crisp `1.5px` stroke icons) + `react-markdown` + `remark-gfm`
- **AI Engine:** `@google/genai` (`gemini-2.5-flash`) with structured JSON schema outputs for graph extraction + grounded Q&A, plus a built-in **Demo Mode** (pre-indexed sample repo) so portfolio visitors can explore immediately without an API key
- **Repo Ingestion:** GitHub REST API (recursive tree + raw file fetch for public repos) and Node `fs` reader for local paths, with smart ignore rules (`node_modules`, `.git`, lockfiles, binaries)

---

## 2. Minimal Design System (Synthesized from Pinterest Leads)

### Aesthetic Principles
- **Flat, Border-First Separation:** Zero heavy drop shadows. Hierarchy comes from subtle surface-step shifts and `1px` hairline borders (`rgba(0,0,0,0.07)` in light mode, `rgba(255,255,255,0.08)` in dark mode). Drop shadows are reserved strictly for floating tooltips and popovers.
- **90% Monochrome + Restraint Accents:** Crisp neutral surfaces with `#18181B` primary CTAs and a single focused technical accent (`#4F46E5` Indigo for active edges/citations, `#EA580C` Terracotta for entry-point/hotspot frames).

### Color Tokens

| Token | Light Mode (Default) | Dark Mode (Toggle) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-shell` | `#FAFAFA` | `#0C0C0E` | Left sidebar & top bar |
| `--bg-canvas` | `#F9FAFB` | `#111113` | Dot-grid diagram canvas |
| `--bg-surface` | `#FFFFFF` | `#161618` | Node cards, guide, Q&A panel |
| `--border-hairline` | `#E5E7EB` | `rgba(255,255,255,0.08)` | Dividers, card & input borders |
| `--text-primary` | `#111827` | `#F4F4F5` | Headings, active nav, node titles |
| `--text-secondary` | `#4B5563` | `#A1A1AA` | Body prose, subtitles |
| `--text-muted` | `#9CA3AF` | `#71717A` | Section caps, line numbers, counts |
| `--cta-primary` | `#18181B` | `#FAFAFA` | Primary action button (`Explore`) |
| `--accent-focus` | `#4F46E5` | `#6366F1` | Active edges, selected citation pills |
| `--accent-hotspot` | `#EA580C` | `#F97316` | Entrypoint/hotspot group tint (`#FFF5F2` bg) |

### Typography
- **UI & Guide Prose:** `Inter` / `Geist Sans` (`-0.02em` tracking on `20px–24px` headings; `14px` / `1.6` line-height for prose).
- **Code, Paths, Citations & Telemetry:** `JetBrains Mono` / `Geist Mono` with `tabular-nums` (`11px–12.5px`).

### Layout Architecture
1. **Top Command Bar (`52px`):**
   - Left: Repo breadcrumb (`owner / repo`) + compact monospace git pills (`main`, `e5f6a7b`).
   - Center/Right: Command-bar URL input with embedded `⌘K` keycap badge + solid `#18181B` `Explore` button + Light/Dark toggle.
2. **Collapsible Left Rail (`250px`):**
   - Top nav (`Overview`, `Architecture`, `Files`) + expandable **Repo File Tree** with inline filter and muted file-count badges.
   - Bottom-pinned compact indexing status bar (`Indexed 142/142 files`).
3. **Center Dot-Grid Canvas:**
   - `18px` micro-dot-grid background (`#D1D5DB` dots).
   - Structured module node cards: `28px` tinted icon badge, bold title, 1-line role subtitle, and a hairline-separated footer strip (`12 exports · 5 deps`).
   - Soft-tinted region frames (`#FFF5F2` + `1px` dashed `#FDBA74`) around entry points or hotspots.
4. **Right Inspector Panel (`400px`, hairline left border):**
   - Crisp `2px` underline tabs: **`Onboarding Guide` | `Ask Q&A`**.
   - Clickable `file:line` citation pills (`src/auth/verify.ts:42-68`) that highlight the matching node on the canvas and open a clean code preview drawer.

---

## 3. Implementation Phases

### Phase 1: Project Scaffold & Design Tokens
- Initialize Next.js (App Router, TypeScript, Tailwind CSS) in `/home/fluxaro/.gemini/antigravity/scratch/repo-explorer`.
- Install `@xyflow/react`, `lucide-react`, `react-markdown`, `remark-gfm`, `@google/genai`.
- Configure `Geist` / `Inter` + `JetBrains Mono` fonts and CSS variables for Light/Dark themes in `globals.css`.

### Phase 2: Minimal Workspace Shell & Dot-Grid Canvas
- Build the 3-pane layout: `TopCommandBar` (with `⌘K` shortcut focus), collapsible `LeftFileRail`, `ArchitectureCanvas` (`@xyflow/react` with custom `ModuleNode` cards & `DotGridBackground`), and `RightInspector`.
- Wire up **Demo Mode** with a pre-indexed sample repository so the full UI is immediately interactive.

### Phase 3: Repo Ingestion & AI Analysis Pipeline
- Create `src/lib/ingest.ts` to fetch public GitHub repos via GitHub REST API (or read local directories) with smart filtering and token-budget prioritization.
- Create `POST /api/analyze` using Gemini (`gemini-2.5-flash`) with a strict JSON schema to generate the architecture graph (nodes, edges, module summaries) and the "First Day" onboarding guide.

### Phase 4: Cited Q&A & Interactive Canvas Linking
- Create `POST /api/ask` to answer codebase questions grounded in indexed files, returning markdown with structured `file:line` citations.
- Make citation pills interactive: clicking a citation highlights the owning module node on the React Flow canvas, pans to it, and previews the referenced file snippet.

### Phase 5: Polish & Portfolio Readiness
- Add loading skeletons, error states (rate limits, private repos, missing API key fallback), Light/Dark mode persistence, and a clean `README.md` with setup instructions.
