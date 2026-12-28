"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  FileCode2,
  Loader2,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import {
  ArchEdgeData,
  ArchNodeData,
  BranchDiffResult,
  Citation,
  OnboardingGuide,
  QAMessage,
} from "@/types/repo";

interface RightInspectorProps {
  guide: OnboardingGuide;
  nodes: ArchNodeData[];
  edges: ArchEdgeData[];
  selectedModule: ArchNodeData | null;
  branchDiff?: BranchDiffResult | null;
  onSelectModule: (node: ArchNodeData | null) => void;
  suggestedQuestions: string[];
  messages: QAMessage[];
  isAsking: boolean;
  onAsk: (question: string) => void;
  onClickCitation: (citation: Citation) => void;
  onSelectFile: (path: string) => void;
}

export function RightInspector({
  guide,
  nodes,
  edges,
  selectedModule,
  branchDiff,
  onSelectModule,
  suggestedQuestions,
  messages,
  isAsking,
  onAsk,
  onClickCitation,
  onSelectFile,
}: RightInspectorProps) {
  const [activeTab, setActiveTab] = useState<"guide" | "qa">("guide");
  const [question, setQuestion] = useState("");
  const [copiedGuide, setCopiedGuide] = useState(false);

  function handleCopyGuide() {
    const md = [
      guide.overview,
      guide.entryPoints,
      guide.dataFlow,
      guide.localSetup,
    ].join("\n\n---\n\n");
    navigator.clipboard.writeText(md);
    setCopiedGuide(true);
    setTimeout(() => setCopiedGuide(false), 1500);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || isAsking) return;
    onAsk(question.trim());
    setQuestion("");
  }

  return (
    <aside
      className="flex h-full w-full flex-col md:w-[400px] md:shrink-0"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderLeft: "1px solid var(--border-hairline)",
      }}
    >
      {/* 2px Underline Tabs */}
      <div
        className="flex h-[42px] shrink-0 items-center justify-between px-4"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div className="flex h-full items-center gap-5">
        <button
          type="button"
          onClick={() => setActiveTab("guide")}
          className="relative flex h-full items-center gap-1.5 text-[12.5px] font-medium transition-colors"
          style={{
            color:
              activeTab === "guide"
                ? "var(--text-primary)"
                : "var(--text-muted)",
          }}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Onboarding Guide
          {activeTab === "guide" && (
            <span
              className="absolute right-0 bottom-0 left-0 h-[2px] rounded-t"
              style={{ backgroundColor: "var(--text-primary)" }}
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("qa")}
          className="relative flex h-full items-center gap-1.5 text-[12.5px] font-medium transition-colors"
          style={{
            color:
              activeTab === "qa" ? "var(--text-primary)" : "var(--text-muted)",
          }}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Cited Q&amp;A
          {messages.length > 0 && (
            <span
              className="rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums"
              style={{
                backgroundColor: "var(--bg-surface-muted)",
                color: "var(--text-secondary)",
              }}
            >
              {messages.filter((m) => m.role === "assistant").length}
            </span>
          )}
          {activeTab === "qa" && (
            <span
              className="absolute right-0 bottom-0 left-0 h-[2px] rounded-t"
              style={{ backgroundColor: "var(--text-primary)" }}
            />
          )}
        </button>
        </div>

        {activeTab === "guide" && (
          <button
            type="button"
            onClick={handleCopyGuide}
            title="Copy Onboarding Guide as Markdown"
            className="inline-flex h-6 items-center gap-1 rounded-[6px] px-2 text-[11px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
            style={{
              border: "1px solid var(--border-hairline)",
              color: "var(--text-secondary)",
            }}
          >
            {copiedGuide ? (
              <>
                <Check className="h-3 w-3" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Export .md
              </>
            )}
          </button>
        )}
      </div>

      {/* Branch Diff Summary Banner */}
      {branchDiff && (
        <div
          className="shrink-0 px-4 py-2.5"
          style={{
            backgroundColor: "var(--accent-emerald-bg)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex items-center justify-between text-[11.5px] font-semibold" style={{ color: "var(--accent-emerald)" }}>
            <span>
              Diff: {branchDiff.baseBranch} → {branchDiff.targetBranch}
            </span>
            <span className="font-mono text-[10.5px] tabular-nums">
              {branchDiff.files.length} changed · {branchDiff.totalCommits} commits
            </span>
          </div>
          <div className="mt-1.5 flex max-h-20 flex-wrap gap-1 overflow-y-auto">
            {branchDiff.files.slice(0, 12).map((df) => (
              <button
                key={df.filename}
                type="button"
                onClick={() => onSelectFile(df.filename)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] hover:underline"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              >
                <span style={{ color: "var(--accent-emerald)" }}>
                  {df.status === "added" ? "+" : "~"}
                </span>
                {df.filename}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Selected Module Summary Banner (if a node on canvas is clicked) */}
      {selectedModule && (
        <div
          className="shrink-0 px-4 py-3"
          style={{
            backgroundColor: "var(--bg-shell)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[12.5px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              {selectedModule.title}
            </span>
            <span
              className="rounded px-1.5 py-0.5 font-mono text-[10px] uppercase"
              style={{
                backgroundColor: "var(--accent-focus-bg)",
                color: "var(--accent-focus)",
              }}
            >
              {selectedModule.category}
            </span>
          </div>
          <p
            className="mt-1 text-[12px] leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            {selectedModule.summary}
          </p>

          {/* Connected Modules */}
          {(() => {
            const outgoing = edges
              .filter((e) => e.source === selectedModule.id)
              .map((e) => nodes.find((n) => n.id === e.target))
              .filter((n): n is ArchNodeData => Boolean(n));
            const incoming = edges
              .filter((e) => e.target === selectedModule.id)
              .map((e) => nodes.find((n) => n.id === e.source))
              .filter((n): n is ArchNodeData => Boolean(n));
            if (outgoing.length === 0 && incoming.length === 0) return null;
            return (
              <div className="mt-2 space-y-1 text-[11px]">
                {outgoing.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span style={{ color: "var(--text-muted)" }}>Depends on:</span>
                    {outgoing.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onSelectModule(n)}
                        className="rounded px-1.5 py-0.5 font-medium hover:underline"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          border: "1px solid var(--border-hairline)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {n.title}
                      </button>
                    ))}
                  </div>
                )}
                {incoming.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span style={{ color: "var(--text-muted)" }}>Used by:</span>
                    {incoming.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onSelectModule(n)}
                        className="rounded px-1.5 py-0.5 font-medium hover:underline"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          border: "1px solid var(--border-hairline)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {n.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
            {selectedModule.files.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onSelectFile(f)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10.5px] transition-colors hover:border-[var(--accent-focus)]"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              >
                <FileCode2 className="h-3 w-3 opacity-70" />
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === "guide" ? (
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <div className="guide-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {guide.overview}
            </ReactMarkdown>
            <div
              className="my-3"
              style={{ borderTop: "1px solid var(--border-hairline)" }}
            />
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {guide.entryPoints}
            </ReactMarkdown>
            <div
              className="my-3"
              style={{ borderTop: "1px solid var(--border-hairline)" }}
            />
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {guide.dataFlow}
            </ReactMarkdown>
            <div
              className="my-3"
              style={{ borderTop: "1px solid var(--border-hairline)" }}
            />
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {guide.localSetup}
            </ReactMarkdown>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
            {messages.length === 0 ? (
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-1.5 text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>
                  <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent-focus)" }} />
                  Ask anything about this codebase
                </div>
                <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  Answers are grounded in indexed files with clickable{" "}
                  <code className="font-mono text-[11px]">file:line</code>{" "}
                  citations that highlight modules on the canvas.
                </p>
                <div className="space-y-1.5 pt-1">
                  {suggestedQuestions.map((sq) => (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => onAsk(sq)}
                      className="block w-full rounded-[8px] px-3 py-2 text-left text-[12px] transition-colors hover:bg-[var(--bg-surface-hover)]"
                      style={{
                        backgroundColor: "var(--bg-shell)",
                        border: "1px solid var(--border-hairline)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="space-y-2">
                  {msg.role === "user" ? (
                    <div
                      className="ml-6 rounded-[9px] px-3 py-2 text-[12.5px] font-medium"
                      style={{
                        backgroundColor: "var(--bg-surface-muted)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {msg.content}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="guide-prose">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {msg.citations.map((cit, i) => (
                            <button
                              key={`${cit.file}-${cit.startLine}-${i}`}
                              type="button"
                              onClick={() => onClickCitation(cit)}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10.5px] font-medium tabular-nums transition-colors hover:border-[var(--accent-focus)]"
                              style={{
                                backgroundColor: "var(--accent-focus-bg)",
                                border: "1px solid transparent",
                                color: "var(--accent-focus)",
                              }}
                            >
                              <FileCode2 className="h-3 w-3" />
                              {cit.file}:{cit.startLine}-{cit.endLine}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {isAsking && (
              <div
                className="flex items-center gap-2 text-[12px]"
                style={{ color: "var(--text-muted)" }}
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Tracing codebase citations...
              </div>
            )}
          </div>

          {/* Anchored Prompt Input */}
          <form
            onSubmit={handleSubmit}
            className="shrink-0 p-3"
            style={{ borderTop: "1px solid var(--border-hairline)" }}
          >
            <div
              className="flex items-center gap-2 rounded-[9px] px-2.5 py-1.5 focus-within:border-[var(--accent-focus)]"
              style={{
                backgroundColor: "var(--bg-shell)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask where logic lives..."
                className="flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-[var(--text-muted)]"
                style={{ color: "var(--text-primary)" }}
              />
              <button
                type="submit"
                disabled={isAsking || !question.trim()}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] transition-opacity disabled:opacity-40"
                style={{
                  backgroundColor: "var(--cta-primary)",
                  color: "var(--cta-primary-text)",
                }}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </aside>
  );
}
