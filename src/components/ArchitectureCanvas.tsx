"use client";

import React, { useEffect, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  MarkerType,
  ReactFlow,
  useEdgesState,
  useNodesState,
  useReactFlow,
  ReactFlowProvider,
  type Edge,
} from "@xyflow/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Maximize2,
  Minus,
  Plus,
} from "lucide-react";
import { ArchEdgeData, ArchNodeData, BranchDiffResult } from "@/types/repo";
import { CustomModuleNode, ModuleNode } from "./ModuleNode";

interface ArchitectureCanvasProps {
  nodesData: ArchNodeData[];
  edgesData: ArchEdgeData[];
  selectedModuleId: string | null;
  branchDiff?: BranchDiffResult | null;
  onSelectModule: (node: ArchNodeData | null) => void;
}

const nodeTypes = { moduleNode: ModuleNode };

function CanvasInner({
  nodesData,
  edgesData,
  selectedModuleId,
  branchDiff,
  onSelectModule,
}: ArchitectureCanvasProps) {
  const { fitView, setCenter, zoomIn, zoomOut, getViewport, setViewport } =
    useReactFlow();

  function panBy(dx: number, dy: number) {
    const vp = getViewport();
    setViewport(
      { x: vp.x + dx, y: vp.y + dy, zoom: vp.zoom },
      { duration: 180 }
    );
  }

  const initialNodes: CustomModuleNode[] = useMemo(
    () =>
      nodesData.map((n) => {
        let diffAdded = 0;
        let diffModified = 0;
        if (branchDiff) {
          for (const df of branchDiff.files) {
            if (n.files.includes(df.filename)) {
              if (df.status === "added") diffAdded++;
              else diffModified++;
            }
          }
        }
        return {
          id: n.id,
          type: "moduleNode",
          position: n.position,
          data: { ...n, diffAdded, diffModified },
          selected: n.id === selectedModuleId,
        };
      }),
    [nodesData, selectedModuleId, branchDiff]
  );

  const initialEdges: Edge[] = useMemo(
    () =>
      edgesData.map((e) => {
        const isHighlighted =
          selectedModuleId &&
          (e.source === selectedModuleId || e.target === selectedModuleId);
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
          type: "smoothstep",
          animated: Boolean(isHighlighted),
          style: {
            stroke: isHighlighted ? "var(--accent-focus)" : "var(--edge-color)",
            strokeWidth: isHighlighted ? 1.75 : 1.25,
          },
          labelStyle: {
            fill: isHighlighted ? "var(--accent-focus)" : "var(--text-muted)",
            fontSize: 10,
            fontFamily: "var(--font-geist-mono), monospace",
            fontWeight: 500,
          },
          labelBgStyle: {
            fill: "var(--bg-canvas)",
            fillOpacity: 0.9,
          },
          labelBgPadding: [4, 2] as [number, number],
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: isHighlighted ? "var(--accent-focus)" : "var(--edge-color)",
          },
        };
      }),
    [edgesData, selectedModuleId]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
  }, [initialNodes, setNodes]);

  useEffect(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  useEffect(() => {
    const t = setTimeout(() => {
      fitView({ padding: 0.28, maxZoom: 0.82, duration: 300 });
    }, 50);
    return () => clearTimeout(t);
  }, [nodesData, fitView]);

  useEffect(() => {
    if (!selectedModuleId) return;
    const match = nodesData.find((n) => n.id === selectedModuleId);
    if (match) {
      setCenter(match.position.x + 120, match.position.y + 45, {
        zoom: 1,
        duration: 350,
      });
    }
  }, [selectedModuleId, nodesData, setCenter]);

  return (
    <div
      className="relative h-full w-full"
      style={{ backgroundColor: "var(--bg-canvas)" }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelectModule(node.data)}
        onPaneClick={() => onSelectModule(null)}
        fitView
        fitViewOptions={{ padding: 0.28, maxZoom: 0.82 }}
        minZoom={0.25}
        maxZoom={1.8}
        panOnDrag
        zoomOnScroll
        zoomOnPinch
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={18}
          size={1.2}
          color="var(--dot-color)"
        />
      </ReactFlow>

      {/* Minimal Zoom + Pan Controls */}
      <div
        className="absolute bottom-3 left-3 flex items-center gap-1 rounded-[9px] p-1"
        style={{
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <button
          type="button"
          onClick={() => zoomIn({ duration: 180 })}
          title="Zoom in"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => zoomOut({ duration: 180 })}
          title="Zoom out"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => fitView({ padding: 0.25, maxZoom: 0.85, duration: 250 })}
          title="Fit view"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>

        <div
          className="mx-0.5 h-4 w-[1px]"
          style={{ backgroundColor: "var(--border-hairline)" }}
        />

        <button
          type="button"
          onClick={() => panBy(160, 0)}
          title="Move left"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => panBy(-160, 0)}
          title="Move right"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => panBy(0, 140)}
          title="Move up"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => panBy(0, -140)}
          title="Move down"
          className="flex h-7 w-7 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-surface-hover)]"
          style={{ color: "var(--text-secondary)" }}
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Subtle Floating Legend */}
      <div
        className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-3 rounded-lg px-2.5 py-1.5 text-[11px]"
        style={{
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-hairline)",
          color: "var(--text-muted)",
        }}
      >
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--accent-hotspot)" }}
          />
          Core / Entry
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--accent-focus)" }}
          />
          Selected Flow
        </span>
      </div>
    </div>
  );
}

export function ArchitectureCanvas(props: ArchitectureCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
