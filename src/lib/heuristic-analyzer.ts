import path from "node:path";
import {
  ArchEdgeData,
  ArchNodeData,
  Citation,
  IndexedFile,
  ModuleCategory,
  OnboardingGuide,
  RepoMeta,
} from "@/types/repo";

function inferCategory(groupName: string): ModuleCategory {
  const lower = groupName.toLowerCase();
  if (lower.startsWith("apps/") || lower === "root" || lower.includes("web") || lower.includes("client") || lower.includes("react") || lower.includes("vanilla")) {
    return "entry";
  }
  if (lower.includes("api") || lower.includes("route") || lower.includes("trpc") || lower.includes("graphql") || lower.includes("adapter")) {
    return "api";
  }
  if (lower.includes("ui") || lower.includes("component") || lower.includes("design") || lower.includes("docs") || lower.includes("example")) {
    return "ui";
  }
  if (
    lower.includes("db") ||
    lower.includes("database") ||
    lower.includes("prisma") ||
    lower.includes("storage") ||
    lower.includes("redis") ||
    lower.includes("data")
  ) {
    return "data";
  }
  if (
    lower.includes("mail") ||
    lower.includes("email") ||
    lower.includes("payment") ||
    lower.includes("stripe") ||
    lower.includes("config") ||
    lower.includes("infra") ||
    lower.includes("logger") ||
    lower.includes("middleware") ||
    lower.includes("test")
  ) {
    return "infra";
  }
  return "core";
}

function inferRoleSubtitle(groupKey: string, exportsList: string[]): string {
  const lower = groupKey.toLowerCase();
  const domainHints: Array<[RegExp, string]> = [
    [/auth|session|oauth|clerk/, "Authentication, sessions & access control"],
    [/storage|s3|r2|upload|media/, "Object storage & file uploads"],
    [/pay|billing|stripe|lemon/, "Billing, checkout & webhook handlers"],
    [/mail|email|resend|notif/, "Transactional email & templates"],
    [/\bai\b|llm|openai|gemini|agent/, "AI models, prompts & inference"],
    [/\bdb\b|database|prisma|drizzle|sql/, "Database schema, client & queries"],
    [/\bui\b|design|component/, "Shared UI primitives & components"],
    [/\bapi\b|trpc|server|backend/, "API endpoints & request handlers"],
    [/web|app|frontend|next/, "Main web application & routes"],
    [/doc|mdx/, "Documentation & content site"],
    [/i18n|locale/, "Internationalization & translations"],
    [/log|telemetry|analytics/, "Logging, metrics & observability"],
  ];

  for (const [pattern, label] of domainHints) {
    if (pattern.test(lower)) return label;
  }

  if (exportsList.length > 0) {
    return `Exports ${exportsList.slice(0, 3).join(", ")}`;
  }
  return `Module in ${groupKey}`;
}

function getModuleGroupKey(filePath: string): string {
  const parts = filePath.split("/");
  if (parts.length === 1) return "root";
  if (
    (parts[0] === "src" || parts[0] === "app" || parts[0] === "apps" || parts[0] === "packages") &&
    parts.length >= 2
  ) {
    // e.g. packages/auth, apps/web, src/middleware
    if (parts.length >= 3 || parts[0] === "apps" || parts[0] === "packages") {
      return `${parts[0]}/${parts[1]}`;
    }
  }
  return parts[0];
}

function extractExportNames(content: string): string[] {
  const names: string[] = [];
  const matches = content.matchAll(
    /\bexport\s+(?:async\s+)?(?:function|const|let|class|type|interface)\s+([a-zA-Z0-9_]+)/g
  );
  for (const m of matches) {
    if (m[1] && !names.includes(m[1])) names.push(m[1]);
  }
  const pyDefs = content.matchAll(/^(?:def|class)\s+([a-zA-Z0-9_]+)/gm);
  for (const m of pyDefs) {
    if (m[1] && !names.includes(m[1])) names.push(m[1]);
  }
  return names;
}

function extractImportTargets(content: string): string[] {
  const targets: string[] = [];
  const esImports = content.matchAll(/from\s+["']([^"']+)["']/g);
  for (const m of esImports) targets.push(m[1]);
  const requires = content.matchAll(/require\(["']([^"']+)["']\)/g);
  for (const m of requires) targets.push(m[1]);
  return targets;
}

export function analyzeRepoHeuristically(params: {
  meta: RepoMeta;
  allPaths: string[];
  files: Record<string, IndexedFile>;
}): {
  nodes: ArchNodeData[];
  edges: ArchEdgeData[];
  onboardingGuide: OnboardingGuide;
  suggestedQuestions: string[];
} {
  const fileList = Object.values(params.files);
  const groups = new Map<string, IndexedFile[]>();

  for (const f of fileList) {
    const key = getModuleGroupKey(f.path);
    const arr = groups.get(key) ?? [];
    arr.push(f);
    groups.set(key, arr);
  }

  // Drop pure root config noise if we have >= 4 real modules
  if (groups.size > 4 && groups.has("root")) {
    const rootFiles = groups.get("root") ?? [];
    const hasCodeInRoot = rootFiles.some((f) => /\.(ts|tsx|js|jsx|py|go|rs)$/.test(f.path));
    if (!hasCodeInRoot) {
      groups.delete("root");
    }
  }

  // Keep up to 9 most significant modules
  const sortedGroups = Array.from(groups.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 9);

  const fileToModuleId = new Map<string, string>();
  const pkgNameToModuleId = new Map<string, string>();
  const groupKeyToModuleId = new Map<string, string>();

  const draftNodes: ArchNodeData[] = [];

  sortedGroups.forEach(([groupKey, groupFiles]) => {
    const id = `mod-${groupKey.replace(/[^a-zA-Z0-9]/g, "-")}`;
    groupKeyToModuleId.set(groupKey, id);
    const category = inferCategory(groupKey);

    const exportNames: string[] = [];
    const importSet = new Set<string>();

    for (const gf of groupFiles) {
      fileToModuleId.set(gf.path, id);
      for (const exp of extractExportNames(gf.content)) {
        if (!exportNames.includes(exp)) exportNames.push(exp);
      }
      for (const imp of extractImportTargets(gf.content)) {
        importSet.add(imp);
      }
      if (path.basename(gf.path) === "package.json") {
        try {
          const pkgJson = JSON.parse(gf.content) as { name?: string };
          if (pkgJson.name) pkgNameToModuleId.set(pkgJson.name, id);
        } catch {
          // ignore
        }
      }
    }

    const cleanName = groupKey
      .replace(/^(src|app|apps|packages)\//, "")
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const displayTitle =
      groupKey === "root"
        ? "Root Entry & Config"
        : groupKey.startsWith("apps/")
          ? `${cleanName} App`
          : cleanName;

    draftNodes.push({
      id,
      title: displayTitle,
      subtitle: inferRoleSubtitle(groupKey, exportNames),
      category,
      files: groupFiles.map((f) => f.path),
      exportsCount: exportNames.length,
      depsCount: importSet.size,
      isHotspot: category === "entry" || groupKey.includes("auth") || groupKey.includes("api"),
      summary: `${groupKey} — ${groupFiles.length} indexed files${
        exportNames.length > 0
          ? `. Key exports: ${exportNames.slice(0, 5).join(", ")}.`
          : "."
      }`,
      position: { x: 0, y: 0 },
    });
  });

  // Layered Left-to-Right DAG positioning:
  // Col 0: entry, ui | Col 1: api, core | Col 2: data, infra
  const columns: ArchNodeData[][] = [[], [], []];
  for (const node of draftNodes) {
    if (node.category === "entry" || node.category === "ui") {
      columns[0].push(node);
    } else if (node.category === "api" || node.category === "core") {
      columns[1].push(node);
    } else {
      columns[2].push(node);
    }
  }

  // Rebalance if any column is empty or too tall (>4 nodes)
  let nonEmptyCols = columns.filter((c) => c.length > 0);
  if (nonEmptyCols.length === 1 && nonEmptyCols[0].length > 3) {
    const all = nonEmptyCols[0];
    const mid = Math.ceil(all.length / 2);
    nonEmptyCols = [all.slice(0, mid), all.slice(mid)];
  }
  const colSpacing = nonEmptyCols.length === 2 ? 360 : 320;

  nonEmptyCols.forEach((colNodes, colIdx) => {
    const startY = colNodes.length === 1 ? 180 : colNodes.length === 2 ? 95 : 40;
    colNodes.forEach((node, rowIdx) => {
      node.position = {
        x: 60 + colIdx * colSpacing,
        y: startY + rowIdx * 145,
      };
    });
  });

  // Build edges from:
  // 1) Workspace package.json dependencies
  // 2) Code imports (relative, @/ alias, or workspace @org/pkg)
  const edgeMap = new Map<string, ArchEdgeData>();
  const addEdge = (source: string, target: string, label: string) => {
    if (source === target) return;
    const key = `${source}->${target}`;
    if (!edgeMap.has(key)) {
      edgeMap.set(key, {
        id: `e-${edgeMap.size + 1}`,
        source,
        target,
        label,
      });
    }
  };

  for (const f of fileList) {
    const sourceMod = fileToModuleId.get(f.path);
    if (!sourceMod) continue;

    if (path.basename(f.path) === "package.json") {
      try {
        const pkg = JSON.parse(f.content) as {
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
        };
        const allDeps = {
          ...(pkg.dependencies ?? {}),
          ...(pkg.devDependencies ?? {}),
        };
        for (const depName of Object.keys(allDeps)) {
          const targetMod = pkgNameToModuleId.get(depName);
          if (targetMod) addEdge(sourceMod, targetMod, "uses");
        }
      } catch {
        // ignore
      }
      continue;
    }

    for (const imp of extractImportTargets(f.content)) {
      // Check workspace package name match (e.g. "@repo/auth/client")
      for (const [pkgName, targetMod] of pkgNameToModuleId.entries()) {
        if (imp === pkgName || imp.startsWith(`${pkgName}/`)) {
          addEdge(sourceMod, targetMod, "imports");
        }
      }

      // Check relative or @/ import
      if (imp.startsWith(".") || imp.startsWith("@/")) {
        const cleanImp = imp.replace(/^@\//, "").replace(/^(\.\.?\/)+/, "");
        const targetFile = fileList.find((cand) =>
          cand.path.replace(/\.[^.]+$/, "").endsWith(cleanImp)
        );
        if (targetFile) {
          const targetMod = fileToModuleId.get(targetFile.path);
          if (targetMod) addEdge(sourceMod, targetMod, "imports");
        }
      }
    }
  }

  // Fallback architectural flow edges if static imports across modules were sparse
  if (edgeMap.size === 0 && nonEmptyCols.length >= 2) {
    for (let c = 0; c < nonEmptyCols.length - 1; c++) {
      const fromCol = nonEmptyCols[c];
      const toCol = nonEmptyCols[c + 1];
      fromCol.forEach((srcNode, idx) => {
        const targetNode = toCol[idx % toCol.length];
        addEdge(srcNode.id, targetNode.id, "flow");
      });
    }
  }

  // Extract package.json scripts if available
  let scriptsBlock = "Check `README.md` or root configuration for local run commands.";
  const pkg = params.files["package.json"];
  if (pkg) {
    try {
      const parsed = JSON.parse(pkg.content) as { scripts?: Record<string, string> };
      if (parsed.scripts && Object.keys(parsed.scripts).length > 0) {
        const lines = Object.entries(parsed.scripts)
          .slice(0, 6)
          .map(([k, v]) => `npm run ${k}   # ${v}`);
        scriptsBlock = `\`\`\`bash\nnpm install\n${lines.join("\n")}\n\`\`\``;
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  const entryFiles = params.allPaths
    .filter((p) => /(index|main|app|server|page|route)\.(ts|tsx|js|jsx|py|go|rs)$/i.test(p))
    .slice(0, 5);

  const onboardingGuide: OnboardingGuide = {
    overview: `### Architecture Overview\n**${params.meta.owner}/${params.meta.name}** (${params.meta.stackTags.join(", ")}) contains **${params.meta.totalFiles}** source files organized into **${draftNodes.length}** primary modules.\n\n${params.meta.description}`,
    entryPoints: `### Key Entry Points\n${
      entryFiles.length > 0
        ? entryFiles.map((f) => `- \`${f}\``).join("\n")
        : `- \`${params.allPaths[0] ?? "README.md"}\``
    }`,
    dataFlow: `### Module Breakdown\n${draftNodes
      .map((n) => `- **${n.title}**: ${n.subtitle}`)
      .join("\n")}`,
    localSetup: `### Local Setup\n${scriptsBlock}`,
  };

  return {
    nodes: draftNodes,
    edges: Array.from(edgeMap.values()),
    onboardingGuide,
    suggestedQuestions: [
      `Where are the main entry points in ${params.meta.name}?`,
      "How are modules and dependencies structured?",
      "What scripts or dependencies are configured?",
    ],
  };
}

export function answerRepoHeuristically(params: {
  question: string;
  repoName: string;
  files: Record<string, IndexedFile>;
  nodes: ArchNodeData[];
}): { content: string; citations: Citation[] } {
  const tokens = params.question
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((t) => t.length >= 3 && !["what", "where", "how", "does", "the", "are", "this", "with", "that"].includes(t));

  const scored: Array<{ file: IndexedFile; line: number; score: number; preview: string }> = [];

  for (const file of Object.values(params.files)) {
    const lines = file.content.split("\n");
    let bestLine = 1;
    let bestLineScore = 0;
    let fileScore = 0;

    for (const tok of tokens) {
      if (file.path.toLowerCase().includes(tok)) fileScore += 4;
    }

    lines.forEach((line, idx) => {
      const lower = line.toLowerCase();
      let lineScore = 0;
      for (const tok of tokens) {
        if (lower.includes(tok)) lineScore += 2;
      }
      if (lineScore > bestLineScore) {
        bestLineScore = lineScore;
        bestLine = idx + 1;
      }
      fileScore += lineScore;
    });

    if (fileScore > 0) {
      scored.push({
        file,
        line: bestLine,
        score: fileScore,
        preview: lines.slice(Math.max(0, bestLine - 2), bestLine + 3).join("\n"),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3);

  if (top.length === 0) {
    const firstFile = Object.values(params.files)[0];
    return {
      content: `No exact symbol matches were found for "${params.question}" in the ${Object.keys(params.files).length} indexed files of **${params.repoName}**. Add a \`GEMINI_API_KEY\` for semantic reasoning across the codebase, or inspect the indexed files in the left rail.`,
      citations: firstFile
        ? [{ file: firstFile.path, startLine: 1, endLine: Math.min(20, firstFile.lineCount) }]
        : [],
    };
  }

  const citations: Citation[] = top.map((item) => {
    const ownerNode = params.nodes.find((n) => n.files.includes(item.file.path));
    return {
      file: item.file.path,
      startLine: Math.max(1, item.line - 2),
      endLine: Math.min(item.file.lineCount, item.line + 6),
      moduleId: ownerNode?.id,
    };
  });

  const summaryLines = top
    .map(
      (item) =>
        `- **\`${item.file.path}\`** (around line ${item.line}):\n\`\`\`${item.file.language}\n${item.preview}\n\`\`\``
    )
    .join("\n\n");

  return {
    content: `Based on static symbol matching in **${params.repoName}**, here are the most relevant locations:\n\n${summaryLines}`,
    citations,
  };
}
