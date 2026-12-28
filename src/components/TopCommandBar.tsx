"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  FileSearch,
  GitBranch,
  GitCommit,
  GitCompareArrows,
  KeyRound,
  Loader2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  X,
} from "lucide-react";
import { BranchDiffResult, RepoMeta } from "@/types/repo";

interface TopCommandBarProps {
  meta: RepoMeta;
  repoInput: string;
  onRepoInputChange: (v: string) => void;
  onAnalyze: (e: React.FormEvent) => void;
  isAnalyzing: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  hasCustomKey: boolean;
  onOpenKeyModal: () => void;
  onBackToLanding: () => void;
  onSelectBranch: (branch: string) => void;
  onCompareBranches: (baseBranch: string, targetBranch: string) => void;
  onClearDiff: () => void;
  activeDiff: BranchDiffResult | null;
  isComparing: boolean;
  onOpenQuickOpen: () => void;
}

export function TopCommandBar({
  meta,
  repoInput,
  onRepoInputChange,
  onAnalyze,
  isAnalyzing,
  sidebarOpen,
  onToggleSidebar,
  theme,
  onToggleTheme,
  hasCustomKey,
  onOpenKeyModal,
  onBackToLanding,
  onSelectBranch,
  onCompareBranches,
  onClearDiff,
  activeDiff,
  isComparing,
  onOpenQuickOpen,
}: TopCommandBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [branchFilter, setBranchFilter] = useState("");
  const [compareMenuOpen, setCompareMenuOpen] = useState(false);
  const [compareBase, setCompareBase] = useState("");
  const [compareTarget, setCompareTarget] = useState("");

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setBranchMenuOpen(false);
      }
      if (
        compareRef.current &&
        !compareRef.current.contains(e.target as Node)
      ) {
        setCompareMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const branches = meta.branches && meta.branches.length > 0 ? meta.branches : [meta.branch];
  const filteredBranches = branches.filter((b) =>
    b.toLowerCase().includes(branchFilter.toLowerCase())
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header
      className="flex h-[52px] shrink-0 items-center justify-between gap-3 px-3"
      style={{
        backgroundColor: "var(--bg-shell)",
        borderBottom: "1px solid var(--border-hairline)",
      }}
    >
      {/* Left: Back + Sidebar Toggle + Breadcrumb + Git Context Pills */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onBackToLanding}
          title="Back to Landing / New Repo"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[7px] px-2 text-[11.5px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{
            border: "1px solid var(--border-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          <ArrowLeft className="h-3 w-3" />
          <span className="hidden sm:inline">Home</span>
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{
            border: "1px solid var(--border-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-3.5 w-3.5" />
          ) : (
            <PanelLeftOpen className="h-3.5 w-3.5" />
          )}
        </button>

        <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <span
            className="truncate font-normal"
            style={{ color: "var(--text-muted)" }}
          >
            {meta.owner}
          </span>
          <span style={{ color: "var(--text-muted)" }}>/</span>
          <span
            className="truncate font-semibold tracking-[-0.01em]"
            style={{ color: "var(--text-primary)" }}
          >
            {meta.name}
          </span>
        </div>

        {/* Git Context Monospace Pills + Branch Switcher */}
        <div className="hidden items-center gap-1.5 lg:flex">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              disabled={isAnalyzing || meta.sourceType === "local"}
              onClick={() => {
                setBranchFilter("");
                setBranchMenuOpen((v) => !v);
              }}
              title={
                meta.sourceType === "local"
                  ? `Local branch (${branches.length} detected)`
                  : `Switch branch (${branches.length} available)`
              }
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)] disabled:cursor-default"
              style={{
                backgroundColor: "var(--bg-surface)",
                border: "1px solid var(--border-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <GitBranch className="h-3 w-3" />
              <span className="max-w-[110px] truncate">{meta.branch}</span>
              {branches.length > 1 && (
                <ChevronDown className="h-3 w-3 opacity-70" />
              )}
            </button>

            {branchMenuOpen && (
              <div
                className="absolute top-full left-0 z-40 mt-1.5 w-60 rounded-[10px] p-1.5"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-hairline)",
                  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.12)",
                }}
              >
                <div
                  className="mb-1 flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  <span>Branches ({branches.length})</span>
                </div>
                {branches.length > 6 && (
                  <input
                    type="text"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    placeholder="Filter branches..."
                    className="mb-1.5 h-7 w-full rounded-[6px] px-2 font-mono text-[11px] outline-none"
                    style={{
                      backgroundColor: "var(--bg-shell)",
                      border: "1px solid var(--border-hairline)",
                      color: "var(--text-primary)",
                    }}
                    autoFocus
                  />
                )}
                <div className="max-h-56 overflow-y-auto">
                  {filteredBranches.map((b) => {
                    const active = b === meta.branch;
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => {
                          setBranchMenuOpen(false);
                          if (!active) onSelectBranch(b);
                        }}
                        className="flex w-full items-center justify-between rounded-[6px] px-2 py-1.5 text-left font-mono text-[11.5px] transition-colors hover:bg-[var(--bg-surface-hover)]"
                        style={{
                          color: active
                            ? "var(--text-primary)"
                            : "var(--text-secondary)",
                          fontWeight: active ? 600 : 400,
                        }}
                      >
                        <span className="truncate">{b}</span>
                        {active && (
                          <Check
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: "var(--accent-focus)" }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <span
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums"
            style={{
              backgroundColor: "var(--bg-surface)",
              border: "1px solid var(--border-hairline)",
              color: "var(--text-muted)",
            }}
          >
            <GitCommit className="h-3 w-3" />
            {meta.commitSha}
          </span>

          {/* Branch Diff Compare Control */}
          {meta.sourceType === "github" && branches.length > 1 && (
            <div className="relative" ref={compareRef}>
              {activeDiff ? (
                <button
                  type="button"
                  onClick={onClearDiff}
                  title="Clear branch diff"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-medium"
                  style={{
                    backgroundColor: "var(--accent-emerald-bg)",
                    border: "1px solid var(--accent-emerald)",
                    color: "var(--accent-emerald)",
                  }}
                >
                  <GitCompareArrows className="h-3 w-3" />
                  {activeDiff.baseBranch}..{activeDiff.targetBranch}
                  <X className="h-3 w-3" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isComparing}
                  onClick={() => {
                    setCompareBase(meta.branch);
                    setCompareTarget(
                      branches.find((b) => b !== meta.branch) ?? meta.branch
                    );
                    setCompareMenuOpen((v) => !v);
                  }}
                  title="Compare branches"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    border: "1px solid var(--border-hairline)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {isComparing ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <GitCompareArrows className="h-3 w-3" />
                  )}
                  <span className="hidden xl:inline">Diff</span>
                </button>
              )}

              {compareMenuOpen && (
                <div
                  className="absolute top-full left-0 z-40 mt-1.5 w-64 rounded-[10px] p-3"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    border: "1px solid var(--border-hairline)",
                    boxShadow: "0 10px 30px rgba(0, 0, 0, 0.12)",
                  }}
                >
                  <div
                    className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Branch Architecture Diff
                  </div>
                  <label
                    className="block text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Base branch
                  </label>
                  <select
                    value={compareBase}
                    onChange={(e) => setCompareBase(e.target.value)}
                    className="mt-1 mb-2 h-7 w-full rounded-[6px] px-2 font-mono text-[11px] outline-none"
                    style={{
                      backgroundColor: "var(--bg-shell)",
                      border: "1px solid var(--border-hairline)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {branches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>

                  <label
                    className="block text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Compare target
                  </label>
                  <select
                    value={compareTarget}
                    onChange={(e) => setCompareTarget(e.target.value)}
                    className="mt-1 mb-3 h-7 w-full rounded-[6px] px-2 font-mono text-[11px] outline-none"
                    style={{
                      backgroundColor: "var(--bg-shell)",
                      border: "1px solid var(--border-hairline)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {branches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={!compareBase || !compareTarget || compareBase === compareTarget}
                    onClick={() => {
                      setCompareMenuOpen(false);
                      onCompareBranches(compareBase, compareTarget);
                    }}
                    className="h-7 w-full rounded-[6px] text-[11.5px] font-medium disabled:opacity-50"
                    style={{
                      backgroundColor: "var(--cta-primary)",
                      color: "var(--cta-primary-text)",
                    }}
                  >
                    Compare Branches
                  </button>
                </div>
              )}
            </div>
          )}
          {meta.engine && (
            <span
              className="hidden xl:inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[10px] uppercase"
              style={{
                backgroundColor:
                  meta.engine === "gemini"
                    ? "var(--accent-focus-bg)"
                    : "var(--bg-surface-muted)",
                color:
                  meta.engine === "gemini"
                    ? "var(--accent-focus)"
                    : "var(--text-muted)",
              }}
            >
              {meta.engine}
            </span>
          )}
        </div>
      </div>

      {/* Center: Command-bar Repo URL Input */}
      <form
        onSubmit={onAnalyze}
        className="flex max-w-[460px] flex-1 items-center gap-1.5"
      >
        <div
          className="flex h-8 flex-1 items-center gap-2 rounded-[8px] px-2.5 transition-colors focus-within:border-[var(--accent-focus)]"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <Search
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            ref={inputRef}
            type="text"
            value={repoInput}
            onChange={(e) => onRepoInputChange(e.target.value)}
            placeholder="github.com/owner/repo or /local/path"
            className="w-full bg-transparent font-mono text-[12px] outline-none placeholder:text-[var(--text-muted)]"
            style={{ color: "var(--text-primary)" }}
          />
          <kbd
            className="hidden shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium sm:inline-block"
            style={{
              backgroundColor: "var(--bg-surface-muted)",
              border: "1px solid var(--border-hairline)",
              color: "var(--text-muted)",
            }}
          >
            ⌘K
          </kbd>
        </div>

        <button
          type="submit"
          disabled={isAnalyzing}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-medium transition-opacity disabled:opacity-60"
          style={{
            backgroundColor: "var(--cta-primary)",
            color: "var(--cta-primary-text)",
          }}
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Scanning
            </>
          ) : (
            "Explore"
          )}
        </button>
      </form>

      {/* Right: Quick Open + API Key + Theme Toggle */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenQuickOpen}
          title="Quick Open File or Symbol (⌘P)"
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2 text-[11.5px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          <FileSearch className="h-3.5 w-3.5" />
          <kbd
            className="hidden rounded px-1 font-mono text-[10px] sm:inline-block"
            style={{
              backgroundColor: "var(--bg-surface-muted)",
              color: "var(--text-muted)",
            }}
          >
            ⌘P
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenKeyModal}
          title="Configure Gemini API Key"
          className="inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[11.5px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
            color: hasCustomKey ? "var(--accent-emerald)" : "var(--text-secondary)",
          }}
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {hasCustomKey ? "Key Set" : "API Key"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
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
  );
}
