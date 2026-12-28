"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderOpen,
  Layers,
  Search,
} from "lucide-react";
import { FileTreeNode, RepoMeta } from "@/types/repo";

interface LeftFileRailProps {
  meta: RepoMeta;
  fileTree: FileTreeNode[];
  indexedPaths: Set<string>;
  onSelectFile: (path: string) => void;
}

function TreeItem({
  node,
  depth,
  indexedPaths,
  onSelectFile,
  filter,
}: {
  node: FileTreeNode;
  depth: number;
  indexedPaths: Set<string>;
  onSelectFile: (path: string) => void;
  filter: string;
}) {
  const [expanded, setExpanded] = useState(depth < 1);

  const matchesFilter = useMemo(() => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    if (node.path.toLowerCase().includes(q)) return true;
    if (node.children) {
      const hasMatch = (items: FileTreeNode[]): boolean =>
        items.some(
          (i) =>
            i.path.toLowerCase().includes(q) ||
            (i.children ? hasMatch(i.children) : false)
        );
      return hasMatch(node.children);
    }
    return false;
  }, [node, filter]);

  if (!matchesFilter) return null;

  const isOpen = filter ? true : expanded;

  if (node.type === "dir") {
    return (
      <div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-between rounded-[6px] px-2 py-1 text-left text-[12.5px] font-medium transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{
            paddingLeft: `${depth * 12 + 8}px`,
            color: "var(--text-primary)",
          }}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            {isOpen ? (
              <ChevronDown
                className="h-3 w-3 shrink-0"
                style={{ color: "var(--text-muted)" }}
              />
            ) : (
              <ChevronRight
                className="h-3 w-3 shrink-0"
                style={{ color: "var(--text-muted)" }}
              />
            )}
            {isOpen ? (
              <FolderOpen
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: "var(--text-secondary)" }}
              />
            ) : (
              <Folder
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: "var(--text-secondary)" }}
              />
            )}
            <span className="truncate">{node.name}</span>
          </span>
          {typeof node.fileCount === "number" && (
            <span
              className="ml-1.5 shrink-0 font-mono text-[10px] tabular-nums"
              style={{ color: "var(--text-muted)" }}
            >
              {node.fileCount}
            </span>
          )}
        </button>

        {isOpen && node.children && (
          <div>
            {node.children.map((child) => (
              <TreeItem
                key={child.path}
                node={child}
                depth={depth + 1}
                indexedPaths={indexedPaths}
                onSelectFile={onSelectFile}
                filter={filter}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isIndexed = indexedPaths.has(node.path);

  return (
    <button
      type="button"
      onClick={() => onSelectFile(node.path)}
      className="flex w-full items-center justify-between rounded-[6px] px-2 py-1 text-left text-[12.5px] transition-colors hover:bg-[var(--bg-surface-hover)]"
      style={{
        paddingLeft: `${depth * 12 + 22}px`,
        color: isIndexed ? "var(--text-secondary)" : "var(--text-muted)",
      }}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
        <span className="truncate font-mono text-[11.5px]">{node.name}</span>
      </span>
      {isIndexed && (
        <span
          title="Indexed for AI context"
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: "var(--accent-emerald)" }}
        />
      )}
    </button>
  );
}

export function LeftFileRail({
  meta,
  fileTree,
  indexedPaths,
  onSelectFile,
}: LeftFileRailProps) {
  const [filter, setFilter] = useState("");
  const ratio =
    meta.totalFiles > 0
      ? Math.min(100, Math.round((meta.indexedFiles / meta.totalFiles) * 100))
      : 100;

  return (
    <aside
      className="flex h-full w-[250px] shrink-0 flex-col"
      style={{
        backgroundColor: "var(--bg-shell)",
        borderRight: "1px solid var(--border-hairline)",
      }}
    >
      {/* Workspace Pill & Stack Tags */}
      <div
        className="p-3"
        style={{ borderBottom: "1px solid var(--border-hairline)" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Layers
              className="h-3.5 w-3.5"
              style={{ color: "var(--text-primary)" }}
            />
            <span
              className="text-[12px] font-semibold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              RepoLens
            </span>
          </div>
          <span
            className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider"
            style={{
              backgroundColor: "var(--bg-surface-muted)",
              border: "1px solid var(--border-hairline)",
              color: "var(--text-secondary)",
            }}
          >
            {meta.sourceType}
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1">
          {meta.stackTags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-md px-1.5 py-0.5 font-mono text-[10px]"
              style={{
                backgroundColor: "var(--bg-surface)",
                border: "1px solid var(--border-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Explorer Search */}
      <div className="px-2.5 pt-2.5 pb-1.5">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.06em]"
            style={{ color: "var(--text-muted)" }}
          >
            Explorer
          </span>
        </div>

        <div
          className="flex h-7 items-center gap-1.5 rounded-[6px] px-2"
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <Search
            className="h-3 w-3 shrink-0"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter files..."
            className="w-full bg-transparent text-[11.5px] outline-none placeholder:text-[var(--text-muted)]"
            style={{ color: "var(--text-primary)" }}
          />
        </div>
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-y-auto px-1.5 py-1">
        {fileTree.map((node) => (
          <TreeItem
            key={node.path}
            node={node}
            depth={0}
            indexedPaths={indexedPaths}
            onSelectFile={onSelectFile}
            filter={filter}
          />
        ))}
      </div>

      {/* Bottom-Pinned Indexing Status Bar */}
      <div
        className="p-3"
        style={{ borderTop: "1px solid var(--border-hairline)" }}
      >
        <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums">
          <span style={{ color: "var(--text-secondary)" }}>Context Index</span>
          <span style={{ color: "var(--text-muted)" }}>
            {meta.indexedFiles}/{meta.totalFiles} files
          </span>
        </div>
        <div
          className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: "var(--bg-surface-muted)" }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${Math.max(12, ratio)}%`,
              backgroundColor: "var(--accent-hotspot)",
            }}
          />
        </div>
      </div>
    </aside>
  );
}
