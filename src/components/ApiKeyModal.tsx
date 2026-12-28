"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Loader2,
  Trash2,
  X,
} from "lucide-react";

interface ApiKeyModalProps {
  currentGeminiKey: string;
  currentGithubToken: string;
  onSaveKeys: (geminiKey: string, githubToken: string) => void;
  onClose: () => void;
}

export function ApiKeyModal({
  currentGeminiKey,
  currentGithubToken,
  onSaveKeys,
  onClose,
}: ApiKeyModalProps) {
  const [geminiDraft, setGeminiDraft] = useState(currentGeminiKey);
  const [githubDraft, setGithubDraft] = useState(currentGithubToken);
  const [showGemini, setShowGemini] = useState(false);
  const [showGithub, setShowGithub] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const gKey = geminiDraft.trim();
    const ghToken = githubDraft.trim();

    if (gKey && gKey !== currentGeminiKey) {
      setIsTesting(true);
      setStatus(null);
      try {
        const res = await fetch("/api/validate-key", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: gKey }),
        });
        const data = (await res.json()) as { valid?: boolean; error?: string };
        if (!res.ok || !data.valid) {
          setStatus({
            type: "error",
            message: data.error || "Gemini API key verification failed.",
          });
          setIsTesting(false);
          return;
        }
      } catch {
        setStatus({
          type: "error",
          message: "Could not reach validation endpoint.",
        });
        setIsTesting(false);
        return;
      }
      setIsTesting(false);
    }

    onSaveKeys(gKey, ghToken);
    setStatus({
      type: "success",
      message: "Credentials saved locally in your browser.",
    });
    setTimeout(() => {
      onClose();
    }, 550);
  }

  function handleClearAll() {
    onSaveKeys("", "");
    setGeminiDraft("");
    setGithubDraft("");
    setStatus(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-md rounded-[12px] p-4"
        style={{
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-hairline)",
          boxShadow: "0 16px 40px rgba(0,0,0,0.14)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound
              className="h-4 w-4"
              style={{ color: "var(--accent-focus)" }}
            />
            <h3
              className="text-[13.5px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              API Keys &amp; Private Access
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 hover:bg-[var(--bg-surface-hover)]"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p
          className="mt-2 text-[12px] leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          Stored locally in your browser&apos;s{" "}
          <code className="font-mono text-[11px]">localStorage</code>. Both are
          optional.
        </p>

        {/* Gemini API Key */}
        <div className="mt-3.5">
          <div className="mb-1 flex items-center justify-between">
            <label
              className="text-[11.5px] font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              Gemini API Key{" "}
              <span style={{ color: "var(--text-muted)" }}>
                (AI architecture &amp; Q&amp;A)
              </span>
            </label>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
              style={{ color: "var(--accent-focus)" }}
            >
              Get key
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
          <div
            className="flex h-9 items-center gap-2 rounded-[8px] px-2.5 focus-within:border-[var(--accent-focus)]"
            style={{
              backgroundColor: "var(--bg-shell)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <input
              type={showGemini ? "text" : "password"}
              value={geminiDraft}
              onChange={(e) => {
                setGeminiDraft(e.target.value);
                setStatus(null);
              }}
              placeholder="AIzaSy..."
              className="flex-1 bg-transparent font-mono text-[12px] outline-none placeholder:text-[var(--text-muted)]"
              style={{ color: "var(--text-primary)" }}
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowGemini((v) => !v)}
              className="rounded p-1 hover:bg-[var(--bg-surface-hover)]"
              style={{ color: "var(--text-muted)" }}
            >
              {showGemini ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* GitHub PAT */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <label
              className="inline-flex items-center gap-1 text-[11.5px] font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              <GitBranch className="h-3 w-3" />
              GitHub Token (PAT){" "}
              <span style={{ color: "var(--text-muted)" }}>
                (Private repos)
              </span>
            </label>
            <a
              href="https://github.com/settings/tokens"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
              style={{ color: "var(--accent-focus)" }}
            >
              Create token
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
          <div
            className="flex h-9 items-center gap-2 rounded-[8px] px-2.5 focus-within:border-[var(--accent-focus)]"
            style={{
              backgroundColor: "var(--bg-shell)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <input
              type={showGithub ? "text" : "password"}
              value={githubDraft}
              onChange={(e) => {
                setGithubDraft(e.target.value);
                setStatus(null);
              }}
              placeholder="ghp_... or github_pat_..."
              className="flex-1 bg-transparent font-mono text-[12px] outline-none placeholder:text-[var(--text-muted)]"
              style={{ color: "var(--text-primary)" }}
            />
            <button
              type="button"
              onClick={() => setShowGithub((v) => !v)}
              className="rounded p-1 hover:bg-[var(--bg-surface-hover)]"
              style={{ color: "var(--text-muted)" }}
            >
              {showGithub ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {status && (
          <div
            className="mt-2.5 flex items-center gap-1.5 rounded-[8px] px-2.5 py-2 text-[11.5px]"
            style={{
              backgroundColor:
                status.type === "success"
                  ? "var(--accent-emerald-bg)"
                  : "var(--accent-hotspot-bg)",
              color:
                status.type === "success"
                  ? "var(--accent-emerald)"
                  : "var(--accent-hotspot)",
            }}
          >
            {status.type === "success" && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        <div className="mt-4 flex items-center justify-end gap-2">
          {(currentGeminiKey || currentGithubToken) && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex h-8 items-center gap-1 rounded-[8px] px-2.5 text-[12px] font-medium hover:bg-[var(--bg-surface-hover)]"
              style={{
                border: "1px solid var(--border-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <Trash2 className="h-3 w-3" />
              Clear All
            </button>
          )}
          <button
            type="submit"
            disabled={isTesting}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-medium transition-opacity disabled:opacity-50"
            style={{
              backgroundColor: "var(--cta-primary)",
              color: "var(--cta-primary-text)",
            }}
          >
            {isTesting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Verifying...
              </>
            ) : (
              "Save Credentials"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
