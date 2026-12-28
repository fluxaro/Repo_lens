"use client";

import React from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  Box,
  Cpu,
  Database,
  Flame,
  Globe,
  Layers,
  Shield,
} from "lucide-react";
import { ArchNodeData, ModuleCategory } from "@/types/repo";

export interface ModuleNodeRenderData extends ArchNodeData {
  diffAdded?: number;
  diffModified?: number;
}

export type CustomModuleNode = Node<ModuleNodeRenderData, "moduleNode">;

const CATEGORY_META: Record<
  ModuleCategory,
  { icon: React.ComponentType<{ className?: string }>; tint: string }
> = {
  entry: { icon: Globe, tint: "text-orange-600 bg-orange-500/10 border-orange-500/20" },
  api: { icon: Layers, tint: "text-indigo-600 bg-indigo-500/10 border-indigo-500/20" },
  core: { icon: Shield, tint: "text-slate-700 bg-slate-500/10 border-slate-500/20" },
  ui: { icon: Box, tint: "text-blue-600 bg-blue-500/10 border-blue-500/20" },
  data: { icon: Database, tint: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20" },
  infra: { icon: Cpu, tint: "text-amber-600 bg-amber-500/10 border-amber-500/20" },
};

export function ModuleNode({ data, selected }: NodeProps<CustomModuleNode>) {
  const meta = CATEGORY_META[data.category] ?? CATEGORY_META.core;
  const Icon = meta.icon;
  const hasDiff = Boolean((data.diffAdded ?? 0) + (data.diffModified ?? 0) > 0);

  return (
    <div
      className="group relative w-[196px] rounded-[9px] transition-all duration-150"
      style={{
        backgroundColor: hasDiff
          ? "var(--accent-emerald-bg)"
          : data.isHotspot
            ? "var(--accent-hotspot-bg)"
            : "var(--bg-surface)",
        border: selected
          ? "1.5px solid var(--accent-focus)"
          : hasDiff
            ? "1.5px solid var(--accent-emerald)"
            : data.isHotspot
              ? "1px solid var(--accent-hotspot-border)"
              : "1px solid var(--border-hairline)",
        boxShadow: selected
          ? "0 0 0 3px var(--accent-focus-bg)"
          : "0 1px 2px rgba(0, 0, 0, 0.03)",
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-1.5 !w-1.5 !border !border-[var(--border-strong)] !bg-[var(--bg-surface)]"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-1.5 !w-1.5 !border !border-[var(--border-strong)] !bg-[var(--bg-surface)]"
      />

      {/* Top Body */}
      <div className="flex items-start gap-2 p-2.5">
        <div
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border ${meta.tint}`}
        >
          <Icon className="h-3 w-3 stroke-[1.75]" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <h4
              className="truncate text-[12px] font-semibold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              {data.title}
            </h4>
            {hasDiff ? (
              <span
                title="Changed in branch diff"
                className="inline-flex shrink-0 items-center rounded-full px-1.5 py-0.2 font-mono text-[9px] font-semibold"
                style={{
                  color: "var(--accent-emerald)",
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--accent-emerald)",
                }}
              >
                {data.diffAdded ? `+${data.diffAdded}` : ""}
                {data.diffAdded && data.diffModified ? " " : ""}
                {data.diffModified ? `~${data.diffModified}` : ""}
              </span>
            ) : (
              data.isHotspot && (
                <span
                  title="Critical entry / hotspot"
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full px-1 py-0.2 text-[9px] font-medium"
                  style={{
                    color: "var(--accent-hotspot)",
                    backgroundColor: "var(--bg-surface)",
                    border: "1px solid var(--accent-hotspot-border)",
                  }}
                >
                  <Flame className="h-2 w-2" />
                  core
                </span>
              )
            )}
          </div>
          <p
            className="mt-0.5 truncate text-[10.5px]"
            style={{ color: "var(--text-secondary)" }}
          >
            {data.subtitle}
          </p>
        </div>
      </div>

      {/* Hairline Footer Telemetry */}
      <div
        className="flex items-center justify-between px-2.5 py-1 font-mono text-[9.5px] tabular-nums"
        style={{
          borderTop: "1px solid var(--border-hairline)",
          color: "var(--text-muted)",
        }}
      >
        <span>
          {data.files.length} {data.files.length === 1 ? "file" : "files"}
        </span>
        <span>
          {data.exportsCount} exp · {data.depsCount} dep
        </span>
      </div>
    </div>
  );
}
