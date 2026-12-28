"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { ArchitectureCanvas } from "@/components/ArchitectureCanvas";
import { FilePreviewModal } from "@/components/FilePreviewModal";
import { LandingView, RecentRepoItem } from "@/components/LandingView";
import { LeftFileRail } from "@/components/LeftFileRail";
import { QuickOpenModal } from "@/components/QuickOpenModal";
import { RightInspector } from "@/components/RightInspector";
import { TopCommandBar } from "@/components/TopCommandBar";
import {
  ArchNodeData,
  BranchDiffResult,
  Citation,
  IndexedFile,
  QAMessage,
  RepoAnalysis,
} from "@/types/repo";

const RECENT_STORAGE_KEY = "repolens_recent_repos_v1";
const API_KEY_STORAGE_KEY = "repolens_gemini_key_v1";
const GITHUB_TOKEN_STORAGE_KEY = "repolens_github_token_v1";

export default function HomePage() {
  const [viewMode, setViewMode] = useState<"landing" | "workspace">("landing");
  const [analysis, setAnalysis] = useState<RepoAnalysis | null>(null);
  const [repoInput, setRepoInput] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanStage, setScanStage] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const [selectedModule, setSelectedModule] = useState<ArchNodeData | null>(
    null
  );
  const [messages, setMessages] = useState<QAMessage[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  const [previewFile, setPreviewFile] = useState<IndexedFile | null>(null);
  const [highlightRange, setHighlightRange] = useState<{
    start: number;
    end: number;
  } | null>(null);

  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [quickOpenModalOpen, setQuickOpenModalOpen] = useState(false);
  const [customApiKey, setCustomApiKey] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [recentRepos, setRecentRepos] = useState<RecentRepoItem[]>([]);

  const [branchDiff, setBranchDiff] = useState<BranchDiffResult | null>(null);
  const [isComparing, setIsComparing] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(RECENT_STORAGE_KEY);
        if (raw) setRecentRepos(JSON.parse(raw) as RecentRepoItem[]);
        const savedKey = localStorage.getItem(API_KEY_STORAGE_KEY);
        if (savedKey) setCustomApiKey(savedKey);
        const savedGh = localStorage.getItem(GITHUB_TOKEN_STORAGE_KEY);
        if (savedGh) setGithubToken(savedGh);
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if (
        viewMode === "workspace" &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "p"
      ) {
        e.preventDefault();
        setQuickOpenModalOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [viewMode]);

  function handleSaveKeys(nextGeminiKey: string, nextGithubToken: string) {
    setCustomApiKey(nextGeminiKey);
    setGithubToken(nextGithubToken);
    try {
      if (nextGeminiKey) localStorage.setItem(API_KEY_STORAGE_KEY, nextGeminiKey);
      else localStorage.removeItem(API_KEY_STORAGE_KEY);

      if (nextGithubToken) localStorage.setItem(GITHUB_TOKEN_STORAGE_KEY, nextGithubToken);
      else localStorage.removeItem(GITHUB_TOKEN_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function saveRecentRepo(nextAnalysis: RepoAnalysis, originalQuery: string) {
    const label = `${nextAnalysis.meta.owner}/${nextAnalysis.meta.name}`;
    const item: RecentRepoItem = {
      label,
      input: originalQuery,
      stack: nextAnalysis.meta.stackTags[0],
    };
    setRecentRepos((prev) => {
      const filtered = prev.filter((r) => r.label !== label);
      const updated = [item, ...filtered].slice(0, 4);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }

  const indexedPaths = useMemo(
    () => new Set(Object.keys(analysis?.files ?? {})),
    [analysis?.files]
  );

  async function runAnalyze(targetInput?: string, targetBranch?: string) {
    const query = (targetInput ?? repoInput).trim();
    if (!query || isAnalyzing) return;

    setIsAnalyzing(true);
    setScanStage(0);
    setErrorMsg(null);
    setSelectedModule(null);
    setBranchDiff(null);

    const t1 = setTimeout(() => setScanStage(1), 700);
    const t2 = setTimeout(() => setScanStage(2), 1800);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoInput: query,
          branch: targetBranch,
          apiKey: customApiKey || undefined,
          githubToken: githubToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to analyze repository.");
      }
      const nextAnalysis = data as RepoAnalysis;
      setAnalysis(nextAnalysis);
      setRepoInput(`${nextAnalysis.meta.owner}/${nextAnalysis.meta.name}`);
      saveRecentRepo(nextAnalysis, query);
      setMessages([]);
      setViewMode("workspace");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to analyze repository."
      );
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setIsAnalyzing(false);
      setScanStage(0);
    }
  }

  async function handleCompareBranches(
    baseBranch: string,
    targetBranch: string
  ) {
    if (!analysis || isComparing) return;
    setIsComparing(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/diff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner: analysis.meta.owner,
          repo: analysis.meta.name,
          baseBranch,
          targetBranch,
          githubToken: githubToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to compare branches.");
      }
      setBranchDiff(data as BranchDiffResult);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to compare branches."
      );
    } finally {
      setIsComparing(false);
    }
  }

  function handleWorkspaceAnalyze(e: React.FormEvent) {
    e.preventDefault();
    runAnalyze();
  }

  async function handleAsk(question: string) {
    if (!analysis) return;
    const userMsg: QAMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: question,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsAsking(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          analysis,
          apiKey: customApiKey || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to get answer.");
      }
      const assistantMsg: QAMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data.content,
        citations: data.citations ?? [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to answer question."
      );
    } finally {
      setIsAsking(false);
    }
  }

  async function handleSelectFile(
    filePath: string,
    range?: { start: number; end: number }
  ) {
    if (!analysis) return;
    const cached = analysis.files[filePath];
    if (cached) {
      setPreviewFile(cached);
      setHighlightRange(range ?? null);
      return;
    }

    try {
      const res = await fetch("/api/file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: analysis.meta.sourceType,
          owner: analysis.meta.owner,
          repo: analysis.meta.name,
          branch: analysis.meta.branch,
          localRoot: analysis.meta.url,
          filePath,
          githubToken: githubToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Could not load ${filePath}`);
      }
      const loadedFile = data as IndexedFile;
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              files: { ...prev.files, [filePath]: loadedFile },
            }
          : prev
      );
      setPreviewFile(loadedFile);
      setHighlightRange(range ?? null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Failed to load ${filePath}.`
      );
    }
  }

  function handleClickCitation(citation: Citation) {
    if (!analysis) return;
    if (citation.moduleId) {
      const mod = analysis.nodes.find((n) => n.id === citation.moduleId);
      if (mod) setSelectedModule(mod);
    } else {
      const ownerMod = analysis.nodes.find((n) =>
        n.files.includes(citation.file)
      );
      if (ownerMod) setSelectedModule(ownerMod);
    }

    handleSelectFile(citation.file, {
      start: citation.startLine,
      end: citation.endLine,
    });
  }

  return (
    <>
      {viewMode === "landing" || !analysis ? (
        <LandingView
          repoInput={repoInput}
          onRepoInputChange={setRepoInput}
          onAnalyze={(override) => runAnalyze(override)}
          isAnalyzing={isAnalyzing}
          scanStage={scanStage}
          errorMsg={errorMsg}
          theme={theme}
          onToggleTheme={() =>
            setTheme((t) => (t === "light" ? "dark" : "light"))
          }
          hasCustomKey={Boolean(customApiKey || githubToken)}
          onOpenKeyModal={() => setKeyModalOpen(true)}
          recentRepos={recentRepos}
        />
      ) : (
        <div className="flex h-screen w-screen flex-col overflow-hidden">
          <TopCommandBar
            meta={analysis.meta}
            repoInput={repoInput}
            onRepoInputChange={setRepoInput}
            onAnalyze={handleWorkspaceAnalyze}
            isAnalyzing={isAnalyzing}
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen((v) => !v)}
            theme={theme}
            onToggleTheme={() =>
              setTheme((t) => (t === "light" ? "dark" : "light"))
            }
            hasCustomKey={Boolean(customApiKey || githubToken)}
            onOpenKeyModal={() => setKeyModalOpen(true)}
            onBackToLanding={() => {
              setErrorMsg(null);
              setViewMode("landing");
            }}
            onSelectBranch={(branch) => {
              const target =
                analysis.meta.url ||
                `${analysis.meta.owner}/${analysis.meta.name}`;
              runAnalyze(target, branch);
            }}
            onCompareBranches={handleCompareBranches}
            onClearDiff={() => setBranchDiff(null)}
            activeDiff={branchDiff}
            isComparing={isComparing}
            onOpenQuickOpen={() => setQuickOpenModalOpen(true)}
          />

          {errorMsg && (
            <div
              className="flex shrink-0 items-center justify-between gap-2 px-4 py-2 text-[12px]"
              style={{
                backgroundColor: "var(--accent-hotspot-bg)",
                borderBottom: "1px solid var(--accent-hotspot-border)",
                color: "var(--accent-hotspot)",
              }}
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errorMsg}
              </span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="rounded p-0.5 hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <main className="flex min-h-0 flex-1 flex-col md:flex-row">
            {sidebarOpen && (
              <div className="hidden h-full md:block">
                <LeftFileRail
                  meta={analysis.meta}
                  fileTree={analysis.fileTree}
                  indexedPaths={indexedPaths}
                  onSelectFile={(p) => handleSelectFile(p)}
                />
              </div>
            )}

            <div className="relative min-h-[320px] flex-1">
              <ArchitectureCanvas
                nodesData={analysis.nodes}
                edgesData={analysis.edges}
                selectedModuleId={selectedModule?.id ?? null}
                branchDiff={branchDiff}
                onSelectModule={setSelectedModule}
              />
            </div>

            <RightInspector
              guide={analysis.onboardingGuide}
              nodes={analysis.nodes}
              edges={analysis.edges}
              selectedModule={selectedModule}
              branchDiff={branchDiff}
              onSelectModule={setSelectedModule}
              suggestedQuestions={analysis.suggestedQuestions}
              messages={messages}
              isAsking={isAsking}
              onAsk={handleAsk}
              onClickCitation={handleClickCitation}
              onSelectFile={(p) => handleSelectFile(p)}
            />
          </main>

          <FilePreviewModal
            file={previewFile}
            highlightRange={highlightRange}
            onClose={() => {
              setPreviewFile(null);
              setHighlightRange(null);
            }}
          />

          {quickOpenModalOpen && (
            <QuickOpenModal
              fileTree={analysis.fileTree}
              files={analysis.files}
              onSelect={(filePath, line) => {
                handleSelectFile(
                  filePath,
                  line ? { start: line, end: line + 8 } : undefined
                );
              }}
              onClose={() => setQuickOpenModalOpen(false)}
            />
          )}
        </div>
      )}

      {keyModalOpen && (
        <ApiKeyModal
          currentGeminiKey={customApiKey}
          currentGithubToken={githubToken}
          onSaveKeys={handleSaveKeys}
          onClose={() => setKeyModalOpen(false)}
        />
      )}
    </>
  );
}
