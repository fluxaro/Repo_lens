import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { IndexedFile } from "@/types/repo";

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

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      sourceType?: "github" | "local";
      owner?: string;
      repo?: string;
      branch?: string;
      localRoot?: string;
      filePath?: string;
      githubToken?: string;
    };

    const filePath = body.filePath?.trim();
    if (!filePath) {
      return NextResponse.json({ error: "filePath is required" }, { status: 400 });
    }

    if (body.sourceType === "github" && body.owner && body.repo && body.branch) {
      const url = `https://raw.githubusercontent.com/${body.owner}/${body.repo}/${body.branch}/${filePath}`;
      const token = body.githubToken?.trim() || process.env.GITHUB_TOKEN;
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Could not fetch ${filePath} from GitHub (${res.status}).` },
          { status: res.status }
        );
      }
      const content = await res.text();
      const file: IndexedFile = {
        path: filePath,
        content,
        language: detectLanguage(filePath),
        lineCount: content.split("\n").length,
      };
      return NextResponse.json(file);
    }

    if (body.sourceType === "local" && body.localRoot) {
      const resolvedRoot = path.resolve(body.localRoot);
      const resolvedFile = path.resolve(resolvedRoot, filePath);
      if (!resolvedFile.startsWith(resolvedRoot)) {
        return NextResponse.json({ error: "Invalid file path" }, { status: 403 });
      }
      const content = await fs.readFile(resolvedFile, "utf8");
      const file: IndexedFile = {
        path: filePath,
        content,
        language: detectLanguage(filePath),
        lineCount: content.split("\n").length,
      };
      return NextResponse.json(file);
    }

    return NextResponse.json({ error: "Invalid repository source" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load file.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
