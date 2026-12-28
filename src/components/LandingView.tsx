"use client";

import React from "react";
import {
  ArrowRight,
  BookOpen,
  Clock,
  GitBranch,
  KeyRound,
  Layers,
  Loader2,
  MessageSquareCode,
  Moon,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";

export interface RecentRepoItem {
  label: string;
  input: string;
  stack?: string;
}

interface LandingViewProps {
  repoInput: string;
  onRepoInputChange: (val: string) => void;
  onAnalyze: (inputOverride?: string) => void;
  isAnalyzing: boolean;
  scanStage: number;
  errorMsg: string | null;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  hasCustomKey: boolean;
  onOpenKeyModal: () => void;
  recentRepos: RecentRepoItem[];
}

const EXAMPLES = [
  { label: "honojs/hono", tag: "TypeScript", value: "https://github.com/honojs/hono" },
  { label: "pmndrs/zustand", tag: "State", value: "https://github.com/pmndrs/zustand" },
  { label: "trpc/trpc", tag: "Monorepo", value: "https://github.com/trpc/trpc" },
];

const STAGES = [
  "Fetching repository tree & metadata...",
  "Indexing key source files & imports...",
  "Mapping architecture & onboarding guide...",
];

export function LandingView({
  repoInput,
  onRepoInputChange,
  onAnalyze,
  isAnalyzing,
  scanStage,
  errorMsg,
  theme,
  onToggleTheme,
  hasCustomKey,
  onOpenKeyModal,
  recentRepos,
}: LandingViewProps) {
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onAnalyze();
  }

  return (
    <div
      className="relative flex min-h-screen w-screen flex-col overflow-y-auto"
      style={{
        backgroundColor: "var(--bg-canvas)",
        backgroundImage: "radial-gradient(var(--dot-color) 1px, transparent 1px)",
        backgroundSize: "18px 18px",
      }}
    >
      {/* Top Minimal Nav */}
      <header
        className="flex h-[52px] shrink-0 items-center justify-between px-5"
        style={{
          backgroundColor: "var(--bg-shell)",
          borderBottom: "1px solid var(--border-hairline)",
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="flex h-6 w-6 items-center justify-center rounded-[6px]"
            style={{
              backgroundColor: "var(--cta-primary)",
              color: "var(--cta-primary-text)",
            }}
          >
            <Layers className="h-3.5 w-3.5" />
          </div>
          <span
            className="text-[13px] font-semibold tracking-[-0.01em]"
            style={{ color: "var(--text-primary)" }}
          >
            RepoLens
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenKeyModal}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[11.5px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
              color: hasCustomKey ? "var(--accent-emerald)" : "var(--text-secondary)",
            }}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{hasCustomKey ? "Gemini Key Set" : "API Key (Optional)"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle theme"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
              color: "var(--text-secondary)",
            }}
          >
            {theme === "light" ? (
              <Moon className="h-3.5 w-3.5" />
            ) : (
              <Sun className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Main Centered Hero */}
      <main className="mx-auto flex w-full max-w-[740px] flex-1 flex-col items-center justify-center px-5 py-12">
        <div
          className="mb-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          <Sparkles className="h-3 w-3" style={{ color: "var(--accent-hotspot)" }} />
          Autonomous Repo Onboarding &amp; Architecture Explorer
        </div>

        <h1
          className="text-center text-[32px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[40px]"
          style={{ color: "var(--text-primary)" }}
        >
          Understand any codebase in seconds.
        </h1>

        <p
          className="mt-3 max-w-[540px] text-center text-[14.5px] leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          Paste a public GitHub URL or local folder path. RepoLens maps its
          modules onto an interactive canvas, writes a First-Day guide, and
          answers questions with exact <code className="font-mono text-[12.5px]">file:line</code> citations.
        </p>

        {/* Hero URL Command Card */}
        <form
          onSubmit={handleSubmit}
          className="mt-7 w-full rounded-[12px] p-2"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.04)",
          }}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2.5 px-2.5 py-1.5">
              <Search
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                value={repoInput}
                onChange={(e) => onRepoInputChange(e.target.value)}
                placeholder="https://github.com/owner/repo  or  /path/to/local/repo"
                className="w-full bg-transparent font-mono text-[13px] outline-none placeholder:text-[var(--text-muted)]"
                style={{ color: "var(--text-primary)" }}
                autoFocus
              />
            </div>

            <button
              type="submit"
              disabled={isAnalyzing || !repoInput.trim()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[8px] px-4 text-[13px] font-medium transition-opacity disabled:opacity-50"
              style={{
                backgroundColor: "var(--cta-primary)",
                color: "var(--cta-primary-text)",
              }}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  Explore Repo
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Live Scan Progress */}
        {isAnalyzing && (
          <div
            className="mt-4 w-full rounded-[10px] px-4 py-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <div className="space-y-1.5">
              {STAGES.map((label, idx) => {
                const active = idx === scanStage;
                const done = idx < scanStage;
                return (
                  <div
                    key={label}
                    className="flex items-center gap-2 text-[12px]"
                    style={{
                      color: active
                        ? "var(--text-primary)"
                        : done
                          ? "var(--accent-emerald)"
                          : "var(--text-muted)",
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-focus)"
                          : done
                            ? "var(--accent-emerald)"
                            : "var(--border-strong)",
                      }}
                    />
                    <span className={active ? "font-medium" : ""}>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Error Message */}
        {errorMsg && (
          <div
            className="mt-4 w-full rounded-[10px] px-3.5 py-2.5 text-[12.5px]"
            style={{
              backgroundColor: "var(--accent-hotspot-bg)",
              border: "1px solid var(--accent-hotspot-border)",
              color: "var(--accent-hotspot)",
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Quick-Try Examples */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span
            className="text-[11.5px]"
            style={{ color: "var(--text-muted)" }}
          >
            Try a repository:
          </span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.value}
              type="button"
              disabled={isAnalyzing}
              onClick={() => {
                onRepoInputChange(ex.label);
                onAnalyze(ex.value);
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] transition-colors hover:border-[var(--accent-focus)]"
              style={{
                backgroundColor: "var(--bg-surface)",
                border: "1px solid var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            >
              <span className="font-mono">{ex.label}</span>
              <span
                className="rounded px-1 py-0.2 text-[9.5px] font-medium"
                style={{
                  backgroundColor: "var(--bg-surface-muted)",
                  color: "var(--text-muted)",
                }}
              >
                {ex.tag}
              </span>
            </button>
          ))}
        </div>

        {/* Recent Repositories */}
        {recentRepos.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span
              className="inline-flex items-center gap-1 text-[11px]"
              style={{ color: "var(--text-muted)" }}
            >
              <Clock className="h-3 w-3" />
              Recent:
            </span>
            {recentRepos.map((rec) => (
              <button
                key={rec.input}
                type="button"
                disabled={isAnalyzing}
                onClick={() => {
                  onRepoInputChange(rec.input);
                  onAnalyze(rec.input);
                }}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[11px] transition-colors hover:border-[var(--accent-focus)]"
                style={{
                  backgroundColor: "var(--bg-shell)",
                  border: "1px solid var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                {rec.label}
              </button>
            ))}
          </div>
        )}

        {/* 3-Step Minimal Feature Strip */}
        <div className="mt-10 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
          <div
            className="rounded-[10px] p-3.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <GitBranch
              className="h-4 w-4"
              style={{ color: "var(--accent-hotspot)" }}
            />
            <h3
              className="mt-2 text-[12.5px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              1. Smart Ingestion
            </h3>
            <p
              className="mt-1 text-[11.5px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Filters noise and prioritizes entry points, routes, and core modules automatically.
            </p>
          </div>

          <div
            className="rounded-[10px] p-3.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <Layers
              className="h-4 w-4"
              style={{ color: "var(--accent-focus)" }}
            />
            <h3
              className="mt-2 text-[12.5px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              2. Architecture Canvas
            </h3>
            <p
              className="mt-1 text-[11.5px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Interactive dot-grid module map with dependency edges and export telemetry.
            </p>
          </div>

          <div
            className="rounded-[10px] p-3.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <div className="flex items-center gap-1.5">
              <BookOpen
                className="h-4 w-4"
                style={{ color: "var(--accent-emerald)" }}
              />
              <MessageSquareCode
                className="h-4 w-4"
                style={{ color: "var(--text-secondary)" }}
              />
            </div>
            <h3
              className="mt-2 text-[12.5px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              3. Guide &amp; Cited Q&amp;A
            </h3>
            <p
              className="mt-1 text-[11.5px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              First-Day onboarding doc plus Q&amp;A with clickable <code className="font-mono">file:line</code> citations.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
