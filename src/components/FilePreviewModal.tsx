"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, FileCode2, X } from "lucide-react";
import { IndexedFile } from "@/types/repo";

interface FilePreviewModalProps {
  file: IndexedFile | null;
  highlightRange?: { start: number; end: number } | null;
  onClose: () => void;
}

export function FilePreviewModal({
  file,
  highlightRange,
  onClose,
}: FilePreviewModalProps) {
  const [copied, setCopied] = useState(false);
  const firstHighlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (file && highlightRange && firstHighlightRef.current) {
      firstHighlightRef.current.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    }
  }, [file, highlightRange]);

  if (!file) return null;

  const lines = file.content.split("\n");

  function handleCopy() {
    if (!file) return;
    navigator.clipboard.writeText(file.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-[12px]"
        style={{
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-hairline)",
          boxShadow: "0 16px 40px rgba(0, 0, 0, 0.14)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex h-11 shrink-0 items-center justify-between px-3.5"
          style={{
            backgroundColor: "var(--bg-shell)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <FileCode2
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--accent-focus)" }}
            />
            <span
              className="truncate font-mono text-[12px] font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              {file.path}
            </span>
            {highlightRange && (
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums"
                style={{
                  backgroundColor: "var(--accent-focus-bg)",
                  color: "var(--accent-focus)",
                }}
              >
                L{highlightRange.start}–L{highlightRange.end}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-[11px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
              style={{
                border: "1px solid var(--border-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
              style={{ color: "var(--text-muted)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Code Body */}
        <div className="flex-1 overflow-auto p-3 font-mono text-[12px] leading-[1.6]">
          {lines.map((line, idx) => {
            const lineNum = idx + 1;
            const isHighlighted =
              highlightRange &&
              lineNum >= highlightRange.start &&
              lineNum <= highlightRange.end;

            return (
              <div
                key={lineNum}
                ref={
                  highlightRange && lineNum === highlightRange.start
                    ? firstHighlightRef
                    : undefined
                }
                className="flex rounded px-2"
                style={{
                  backgroundColor: isHighlighted
                    ? "var(--accent-focus-bg)"
                    : "transparent",
                }}
              >
                <span
                  className="mr-4 w-8 shrink-0 select-none text-right tabular-nums"
                  style={{
                    color: isHighlighted
                      ? "var(--accent-focus)"
                      : "var(--text-muted)",
                  }}
                >
                  {lineNum}
                </span>
                <pre
                  className="whitespace-pre-wrap break-all"
                  style={{ color: "var(--text-primary)" }}
                >
                  {line || " "}
                </pre>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
