export type ModuleCategory =
  | "entry"
  | "api"
  | "core"
  | "ui"
  | "data"
  | "infra";

export interface RepoMeta {
  owner: string;
  name: string;
  branch: string;
  branches?: string[];
  commitSha: string;
  description: string;
  stackTags: string[];
  totalFiles: number;
  indexedFiles: number;
  sourceType: "github" | "local";
  engine?: "gemini" | "heuristic";
  url?: string;
}

export interface FileTreeNode {
  path: string;
  name: string;
  type: "file" | "dir";
  size?: number;
  fileCount?: number;
  children?: FileTreeNode[];
}

export interface IndexedFile {
  path: string;
  content: string;
  language: string;
  lineCount: number;
}

export interface ArchNodeData extends Record<string, unknown> {
  id: string;
  title: string;
  subtitle: string;
  category: ModuleCategory;
  files: string[];
  exportsCount: number;
  depsCount: number;
  isHotspot?: boolean;
  summary: string;
  position: { x: number; y: number };
}

export interface ArchEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface OnboardingGuide {
  overview: string;
  entryPoints: string;
  dataFlow: string;
  localSetup: string;
}

export interface Citation {
  file: string;
  startLine: number;
  endLine: number;
  moduleId?: string;
}

export interface QAMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}

export interface RepoAnalysis {
  meta: RepoMeta;
  fileTree: FileTreeNode[];
  files: Record<string, IndexedFile>;
  nodes: ArchNodeData[];
  edges: ArchEdgeData[];
  onboardingGuide: OnboardingGuide;
  suggestedQuestions: string[];
}

export interface DiffFileEntry {
  filename: string;
  status: "added" | "modified" | "removed" | "renamed" | string;
  additions: number;
  deletions: number;
}

export interface BranchDiffResult {
  baseBranch: string;
  targetBranch: string;
  aheadBy: number;
  behindBy: number;
  totalCommits: number;
  files: DiffFileEntry[];
}
