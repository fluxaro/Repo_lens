"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Trash2,
  X,
} from "lucide-react";

interface ApiKeyModalProps {
  currentKey: string;
  onSaveKey: (key: string) => void;
  onClose: () => void;
}

export function ApiKeyModal({
  currentKey,
  onSaveKey,
  onClose,
}: ApiKeyModalProps) {
  const [draft, setDraft] = useState(currentKey);
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleTestAndSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) {
      setStatus({ type: "error", message: "Please paste your Gemini API key." });
      return;
    }

    setIsTesting(true);
    setStatus(null);

    try {
      const res = await fetch("/api/validate-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: trimmed }),
      });
      const data = (await res.json()) as { valid?: boolean; error?: string };

      if (!res.ok || !data.valid) {
        setStatus({
          type: "error",
          message: data.error || "API key verification failed.",
        });
        return;
      }

      onSaveKey(trimmed);
      setStatus({
        type: "success",
        message: "Verified & saved locally in your browser.",
      });
      setTimeout(() => {
        onClose();
      }, 650);
    } catch {
      setStatus({
        type: "error",
        message: "Could not reach validation endpoint.",
      });
    } finally {
      setIsTesting(false);
    }
  }

  function handleClear() {
    onSaveKey("");
    setDraft("");
    setStatus(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <form
        onSubmit={handleTestAndSave}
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
              Configure Gemini API Key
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
          Your key is stored only in your browser&apos;s{" "}
          <code className="font-mono text-[11px]">localStorage</code> and used
          to run <code className="font-mono text-[11px]">gemini-2.5-flash</code>{" "}
          for semantic architecture mapping and Q&amp;A.
        </p>

        <div className="mt-3">
          <div
            className="flex h-9 items-center gap-2 rounded-[8px] px-2.5 focus-within:border-[var(--accent-focus)]"
            style={{
              backgroundColor: "var(--bg-shell)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <input
              type={showKey ? "text" : "password"}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setStatus(null);
              }}
              placeholder="AIzaSy..."
              className="flex-1 bg-transparent font-mono text-[12px] outline-none placeholder:text-[var(--text-muted)]"
              style={{ color: "var(--text-primary)" }}
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              title={showKey ? "Hide key" : "Show key"}
              className="rounded p-1 hover:bg-[var(--bg-surface-hover)]"
              style={{ color: "var(--text-muted)" }}
            >
              {showKey ? (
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

        <div className="mt-3 flex items-center justify-between gap-2">
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11.5px] font-medium hover:underline"
            style={{ color: "var(--accent-focus)" }}
          >
            Get a Gemini key
            <ExternalLink className="h-3 w-3" />
          </a>

          <div className="flex items-center gap-2">
            {currentKey && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex h-8 items-center gap-1 rounded-[8px] px-2.5 text-[12px] font-medium hover:bg-[var(--bg-surface-hover)]"
                style={{
                  border: "1px solid var(--border-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            )}
            <button
              type="submit"
              disabled={isTesting || !draft.trim()}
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
                "Verify & Save"
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
