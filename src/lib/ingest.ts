import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { FileTreeNode, IndexedFile, RepoMeta } from "@/types/repo";

const execFileAsync = promisify(execFile);

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".github",
  ".vscode",
  ".idea",
  ".husky",
  ".changeset",
  ".next",
  "dist",
  "build",
  "out",
  "coverage",
  ".turbo",
  ".vercel",
  "__pycache__",
  ".venv",
  "venv",
  "target",
  "benchmarks",
  "perf-measures",
]);

const IGNORED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "Cargo.lock",
  "poetry.lock",
]);

const ALLOWED_EXTS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".rb",
  ".php",
  ".cs",
  ".sql",
  ".prisma",
  ".graphql",
  ".json",
  ".yaml",
  ".yml",
  ".toml",
  ".md",
  ".css",
  ".html",
  ".sh",
  ".env.example",
]);

const PRIORITY_NAMES = [
  "readme.md",
  "package.json",
  "pyproject.toml",
  "cargo.toml",
  "go.mod",
  "wrangler.toml",
  "next.config",
  "tsconfig.json",
  "index.ts",
  "index.js",
  "main.ts",
  "main.py",
  "app.ts",
  "app.py",
  "server.ts",
  "route.ts",
  "schema.prisma",
];

function detectLanguage(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    ".ts": "typescript",
    ".tsx": "tsx",
    ".js": "javascript",
    ".jsx": "jsx",
    ".py": "python",
    ".go": "go",
    ".rs": "rust",
    ".json": "json",
    ".md": "markdown",
    ".toml": "toml",
    ".yaml": "yaml",
    ".yml": "yaml",
    ".css": "css",
    ".sql": "sql",
  };
  return map[ext] ?? "text";
}

function isIndexableFile(filePath: string): boolean {
  const parts = filePath.split("/");
  if (parts.some((p) => IGNORED_DIRS.has(p))) return false;
  const base = path.basename(filePath);
  if (IGNORED_FILES.has(base)) return false;
  if (base.startsWith(".") && base !== ".env.example") return false;
  const ext = path.extname(base).toLowerCase();
  return ALLOWED_EXTS.has(ext) || base.toLowerCase() === "dockerfile";
}

function scoreFilePriority(filePath: string): number {
  const lower = filePath.toLowerCase();
  let score = 0;
  for (let i = 0; i < PRIORITY_NAMES.length; i++) {
    if (lower.includes(PRIORITY_NAMES[i])) score += 30 - i;
  }
  if (lower.startsWith("apps/") || lower.startsWith("src/") || lower.startsWith("app/")) score += 15;
  if (lower.endsWith("package.json")) score += 18;
  if (lower.includes("api/") || lower.includes("routes/") || lower.includes("auth")) score += 10;
  if (lower.includes("test") || lower.includes("spec")) score -= 12;
  score -= filePath.split("/").length * 1.5;
  return score;
}

function selectDiverseFiles<T extends { path: string }>(blobs: T[], limit: number): T[] {
  const byBucket = new Map<string, T[]>();
  for (const b of blobs) {
    const parts = b.path.split("/");
    const bucket =
      parts.length >= 2 && (parts[0] === "apps" || parts[0] === "packages" || parts[0] === "src")
        ? `${parts[0]}/${parts[1]}`
        : parts[0];
    const arr = byBucket.get(bucket) ?? [];
    arr.push(b);
    byBucket.set(bucket, arr);
  }
  for (const arr of byBucket.values()) {
    arr.sort((a, b) => scoreFilePriority(b.path) - scoreFilePriority(a.path));
  }
  const selected: T[] = [];
  const buckets = Array.from(byBucket.values());
  let round = 0;
  while (selected.length < limit) {
    let added = false;
    for (const arr of buckets) {
      if (round < arr.length) {
        selected.push(arr[round]);
        added = true;
        if (selected.length >= limit) break;
      }
    }
    if (!added) break;
    round++;
  }
  return selected;
}

export function buildFileTree(paths: Array<{ path: string; size?: number }>): FileTreeNode[] {
  const root: FileTreeNode = { path: "", name: "", type: "dir", children: [] };

  for (const item of paths) {
    const parts = item.path.split("/").filter(Boolean);
    let current = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFile = i === parts.length - 1;
      const nodePath = parts.slice(0, i + 1).join("/");
      let child = current.children?.find((c) => c.name === part);
      if (!child) {
        child = {
          path: nodePath,
          name: part,
          type: isFile ? "file" : "dir",
          ...(isFile ? { size: item.size } : { children: [] }),
        };
        current.children?.push(child);
      }
      current = child;
    }
  }

  function sortAndCount(node: FileTreeNode): number {
    if (node.type === "file") return 1;
    let count = 0;
    for (const child of node.children ?? []) {
      count += sortAndCount(child);
    }
    node.fileCount = count;
    node.children?.sort((a, b) => {
      if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    return count;
  }

  sortAndCount(root);
  return root.children ?? [];
}

export function parseGitHubInput(
  input: string
): { owner: string; repo: string; branch?: string } | null {
  const trimmed = input.trim().replace(/\.git$/, "");
  const treeMatch = trimmed.match(
    /github\.com\/([^/\s]+)\/([^/\s]+)\/tree\/([^/\s]+)/i
  );
  if (treeMatch) {
    return { owner: treeMatch[1], repo: treeMatch[2], branch: treeMatch[3] };
  }
  const urlMatch = trimmed.match(/github\.com\/([^/\s]+)\/([^/\s]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }
  const shortMatch = trimmed.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2] };
  }
  return null;
}

export async function ingestGitHubRepo(
  owner: string,
  repo: string,
  requestedBranch?: string,
  githubToken?: string
): Promise<{
  meta: RepoMeta;
  fileTree: FileTreeNode[];
  files: Record<string, IndexedFile>;
  allPaths: string[];
}> {
  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "RepoLens-Explorer",
  };
  const token = githubToken?.trim() || process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const [repoRes, branchesRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${repo}/branches?per_page=30`, {
      headers,
    }),
  ]);

  if (!repoRes.ok) {
    throw new Error(
      repoRes.status === 404
        ? `Repository "${owner}/${repo}" not found (or private).`
        : `GitHub API error (${repoRes.status}).`
    );
  }
  const repoJson = (await repoRes.json()) as {
    default_branch: string;
    description: string | null;
    language: string | null;
    topics?: string[];
  };

  let branches: string[] = [];
  if (branchesRes.ok) {
    const branchesJson = (await branchesRes.json()) as Array<{ name: string }>;
    branches = branchesJson.map((b) => b.name);
  }

  const branch = requestedBranch?.trim() || repoJson.default_branch || "main";
  if (branches.length > 0 && !branches.includes(branch)) {
    branches.unshift(branch);
  } else if (branches.length === 0) {
    branches = [branch];
  }

  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    { headers }
  );
  if (!treeRes.ok) {
    throw new Error(`Could not fetch repository tree (${treeRes.status}).`);
  }

  const treeJson = (await treeRes.json()) as {
    sha: string;
    tree: Array<{ path: string; type: string; size?: number }>;
  };

  const blobs = treeJson.tree.filter(
    (item) => item.type === "blob" && isIndexableFile(item.path) && (item.size ?? 0) < 120_000
  );

  const sortedForFetch = selectDiverseFiles(blobs, 90);

  const files: Record<string, IndexedFile> = {};
  let totalBytes = 0;
  const MAX_TOTAL_BYTES = 380_000;

  await Promise.all(
    sortedForFetch.map(async (item) => {
      try {
        const rawHeaders: HeadersInit = token
          ? { Authorization: `Bearer ${token}` }
          : {};
        const rawRes = await fetch(
          `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${item.path}`,
          { headers: rawHeaders }
        );
        if (!rawRes.ok) return;
        const text = await rawRes.text();
        if (totalBytes + text.length > MAX_TOTAL_BYTES) return;
        totalBytes += text.length;
        files[item.path] = {
          path: item.path,
          content: text,
          language: detectLanguage(item.path),
          lineCount: text.split("\n").length,
        };
      } catch {
        // Ignore individual file fetch failures
      }
    })
  );

  const stackTags = Array.from(
    new Set(
      [repoJson.language, ...(repoJson.topics ?? []).slice(0, 4)].filter(
        (v): v is string => Boolean(v)
      )
    )
  );

  return {
    meta: {
      owner,
      name: repo,
      branch,
      branches,
      commitSha: treeJson.sha.slice(0, 7),
      description: repoJson.description ?? "Repository architecture analysis",
      stackTags: stackTags.length > 0 ? stackTags : ["Source"],
      totalFiles: blobs.length,
      indexedFiles: Object.keys(files).length,
      sourceType: "github",
      url: `https://github.com/${owner}/${repo}`,
    },
    fileTree: buildFileTree(blobs.slice(0, 600)),
    files,
    allPaths: blobs.map((b) => b.path).slice(0, 500),
  };
}

export async function ingestLocalRepo(dirPath: string): Promise<{
  meta: RepoMeta;
  fileTree: FileTreeNode[];
  files: Record<string, IndexedFile>;
  allPaths: string[];
}> {
  const resolved = path.resolve(dirPath);
  const stat = await fs.stat(resolved);
  if (!stat.isDirectory()) {
    throw new Error(`"${dirPath}" is not a directory.`);
  }

  const collected: Array<{ path: string; size: number }> = [];

  async function walk(current: string) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const full = path.join(current, entry.name);
      const rel = path.relative(resolved, full).replace(/\\/g, "/");
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile() && isIndexableFile(rel)) {
        const s = await fs.stat(full);
        if (s.size < 120_000) collected.push({ path: rel, size: s.size });
      }
      if (collected.length >= 400) return;
    }
  }

  await walk(resolved);

  const sortedForRead = selectDiverseFiles(collected, 90);

  const files: Record<string, IndexedFile> = {};
  let totalBytes = 0;

  for (const item of sortedForRead) {
    const content = await fs.readFile(path.join(resolved, item.path), "utf8");
    if (totalBytes + content.length > 380_000) break;
    totalBytes += content.length;
    files[item.path] = {
      path: item.path,
      content,
      language: detectLanguage(item.path),
      lineCount: content.split("\n").length,
    };
  }

  let currentBranch = "working-tree";
  let branches: string[] = [];
  let commitSha = "local";

  try {
    const [headRes, listRes, shaRes] = await Promise.all([
      execFileAsync("git", ["-C", resolved, "rev-parse", "--abbrev-ref", "HEAD"]),
      execFileAsync("git", ["-C", resolved, "branch", "--format=%(refname:short)"]),
      execFileAsync("git", ["-C", resolved, "rev-parse", "--short", "HEAD"]),
    ]);
    currentBranch = headRes.stdout.trim() || currentBranch;
    branches = listRes.stdout
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    commitSha = shaRes.stdout.trim() || commitSha;
  } catch {
    // Not a git repo; keep defaults
  }

  return {
    meta: {
      owner: "local",
      name: path.basename(resolved),
      branch: currentBranch,
      branches: branches.length > 0 ? branches : [currentBranch],
      commitSha,
      description: `Local repository at ${resolved}`,
      stackTags: ["Local Workspace"],
      totalFiles: collected.length,
      indexedFiles: Object.keys(files).length,
      sourceType: "local",
      url: resolved,
    },
    fileTree: buildFileTree(collected),
    files,
    allPaths: collected.map((c) => c.path),
  };
}
