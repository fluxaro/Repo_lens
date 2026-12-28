import { NextRequest, NextResponse } from "next/server";
import { analyzeRepoWithGemini } from "@/lib/gemini";
import { analyzeRepoHeuristically } from "@/lib/heuristic-analyzer";
import {
  ingestGitHubRepo,
  ingestLocalRepo,
  parseGitHubInput,
} from "@/lib/ingest";
import { RepoAnalysis } from "@/types/repo";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      repoInput?: string;
      branch?: string;
      apiKey?: string;
      githubToken?: string;
    };
    const rawInput = body.repoInput?.trim();

    if (!rawInput) {
      return NextResponse.json(
        { error: "Please enter a GitHub URL, owner/repo, or local folder path." },
        { status: 400 }
      );
    }

    const gh = parseGitHubInput(rawInput);
    const ingested = gh
      ? await ingestGitHubRepo(
          gh.owner,
          gh.repo,
          body.branch || gh.branch,
          body.githubToken
        )
      : await ingestLocalRepo(rawInput);

    const hasKey = Boolean(body.apiKey?.trim() || process.env.GEMINI_API_KEY);

    if (hasKey) {
      const aiResult = await analyzeRepoWithGemini({
        meta: ingested.meta,
        allPaths: ingested.allPaths,
        files: ingested.files,
        apiKey: body.apiKey,
      });

      const analysis: RepoAnalysis = {
        meta: { ...ingested.meta, engine: "gemini" },
        fileTree: ingested.fileTree,
        files: ingested.files,
        nodes: aiResult.nodes,
        edges: aiResult.edges,
        onboardingGuide: aiResult.onboardingGuide,
        suggestedQuestions: aiResult.suggestedQuestions,
      };
      return NextResponse.json(analysis);
    }

    const heuristicResult = analyzeRepoHeuristically({
      meta: ingested.meta,
      allPaths: ingested.allPaths,
      files: ingested.files,
    });

    const analysis: RepoAnalysis = {
      meta: { ...ingested.meta, engine: "heuristic" },
      fileTree: ingested.fileTree,
      files: ingested.files,
      nodes: heuristicResult.nodes,
      edges: heuristicResult.edges,
      onboardingGuide: heuristicResult.onboardingGuide,
      suggestedQuestions: heuristicResult.suggestedQuestions,
    };

    return NextResponse.json(analysis);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to analyze repository.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
