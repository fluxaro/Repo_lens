import { NextRequest, NextResponse } from "next/server";
import { BranchDiffResult } from "@/types/repo";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      owner?: string;
      repo?: string;
      baseBranch?: string;
      targetBranch?: string;
      githubToken?: string;
    };

    const { owner, repo, baseBranch, targetBranch, githubToken } = body;
    if (!owner || !repo || !baseBranch || !targetBranch) {
      return NextResponse.json(
        { error: "owner, repo, baseBranch, and targetBranch are required." },
        { status: 400 }
      );
    }

    const headers: HeadersInit = {
      Accept: "application/vnd.github+json",
      "User-Agent": "RepoLens-Explorer",
    };
    const token = githubToken?.trim() || process.env.GITHUB_TOKEN;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const url = `https://api.github.com/repos/${owner}/${repo}/compare/${encodeURIComponent(baseBranch)}...${encodeURIComponent(targetBranch)}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      return NextResponse.json(
        { error: `GitHub compare API error (${res.status}).` },
        { status: res.status }
      );
    }

    const data = (await res.json()) as {
      ahead_by?: number;
      behind_by?: number;
      total_commits?: number;
      files?: Array<{
        filename: string;
        status: string;
        additions: number;
        deletions: number;
      }>;
    };

    const result: BranchDiffResult = {
      baseBranch,
      targetBranch,
      aheadBy: data.ahead_by ?? 0,
      behindBy: data.behind_by ?? 0,
      totalCommits: data.total_commits ?? 0,
      files: (data.files ?? []).map((f) => ({
        filename: f.filename,
        status: f.status,
        additions: f.additions,
        deletions: f.deletions,
      })),
    };

    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to compare branches.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
