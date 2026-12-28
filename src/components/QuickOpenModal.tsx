"use client";

import React, { useMemo, useState } from "react";
import { Code2, FileCode2, Search, X } from "lucide-react";
import { FileTreeNode, IndexedFile } from "@/types/repo";

interface QuickOpenItem {
  id: string;
  kind: "file" | "symbol";
  label: string;
  sublabel: string;
  filePath: string;
  line?: number;
}

interface QuickOpenModalProps {
  fileTree: FileTreeNode[];
  files: Record<string, IndexedFile>;
  onSelect: (filePath: string, line?: number) => void;
  onClose: () => void;
}

function flattenTree(nodes: FileTreeNode[]): string[] {
  const out: string[] = [];
  for (const n of nodes) {
    if (n.type === "file") out.push(n.path);
    else if (n.children) out.push(...flattenTree(n.children));
  }
  return out;
}

export function QuickOpenModal({
  fileTree,
  files,
  onSelect,
  onClose,
}: QuickOpenModalProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const allItems = useMemo<QuickOpenItem[]>(() => {
    const items: QuickOpenItem[] = [];
    const paths = flattenTree(fileTree);

    for (const p of paths) {
      const parts = p.split("/");
      items.push({
        id: `file:${p}`,
        kind: "file",
        label: parts[parts.length - 1],
        sublabel: p,
        filePath: p,
      });
    }

    for (const file of Object.values(files)) {
      const lines = file.content.split("\n");
      lines.forEach((line, idx) => {
        const tsMatch = line.match(
          /^\s*export\s+(?:async\s+)?(?:function|const|let|class|type|interface)\s+([a-zA-Z0-9_]+)/
        );
        const pyMatch = line.match(/^(?:def|class)\s+([a-zA-Z0-9_]+)/);
        const symbol = tsMatch?.[1] || pyMatch?.[1];
        if (symbol) {
          items.push({
            id: `sym:${file.path}:${idx + 1}:${symbol}`,
            kind: "symbol",
            label: symbol,
            sublabel: `${file.path}:${idx + 1}`,
            filePath: file.path,
            line: idx + 1,
          });
        }
      });
    }

    return items;
  }, [fileTree, files]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 24);
    return allItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.sublabel.toLowerCase().includes(q)
      )
      .slice(0, 28);
  }, [allItems, query]);

  const safeIndex = Math.min(activeIndex, Math.max(0, filtered.length - 1));

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && filtered[safeIndex]) {
      e.preventDefault();
      const chosen = filtered[safeIndex];
      onSelect(chosen.filePath, chosen.line);
      onClose();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-[14vh] backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[12px]"
        style={{
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-hairline)",
          boxShadow: "0 18px 48px rgba(0,0,0,0.16)",
        }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div
          className="flex h-11 items-center gap-2.5 px-3.5"
          style={{ borderBottom: "1px solid var(--border-hairline)" }}
        >
          <Search
            className="h-4 w-4 shrink-0"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to file or exported symbol..."
            className="flex-1 bg-transparent font-mono text-[12.5px] outline-none placeholder:text-[var(--text-muted)]"
            style={{ color: "var(--text-primary)" }}
            autoFocus
          />
          <kbd
            className="rounded px-1.5 py-0.5 font-mono text-[10px]"
            style={{
              backgroundColor: "var(--bg-surface-muted)",
              border: "1px solid var(--border-hairline)",
              color: "var(--text-muted)",
            }}
          >
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 hover:bg-[var(--bg-surface-hover)]"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[340px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div
              className="py-8 text-center text-[12px]"
              style={{ color: "var(--text-muted)" }}
            >
              No matching files or symbols found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelect(item.filePath, item.line);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[7px] px-2.5 py-1.5 text-left"
                  style={{
                    backgroundColor: isSelected
                      ? "var(--bg-surface-hover)"
                      : "transparent",
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {item.kind === "symbol" ? (
                      <Code2
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: "var(--accent-focus)" }}
                      />
                    ) : (
                      <FileCode2
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: "var(--text-muted)" }}
                      />
                    )}
                    <span
                      className="truncate font-mono text-[12px] font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {item.label}
                    </span>
                  </div>
                  <span
                    className="truncate font-mono text-[11px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.sublabel}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
