import { NextRequest, NextResponse } from "next/server";
import { askRepoWithGemini } from "@/lib/gemini";
import { answerRepoHeuristically } from "@/lib/heuristic-analyzer";
import { RepoAnalysis } from "@/types/repo";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      question?: string;
      analysis?: RepoAnalysis;
      apiKey?: string;
    };

    const question = body.question?.trim();
    const analysis = body.analysis;

    if (!question || !analysis) {
      return NextResponse.json(
        { error: "Question and repository context are required." },
        { status: 400 }
      );
    }

    const hasKey = Boolean(body.apiKey?.trim() || process.env.GEMINI_API_KEY);

    if (!hasKey) {
      return NextResponse.json(
        answerRepoHeuristically({
          question,
          repoName: `${analysis.meta.owner}/${analysis.meta.name}`,
          files: analysis.files,
          nodes: analysis.nodes,
        })
      );
    }

    const result = await askRepoWithGemini({
      question,
      repoName: `${analysis.meta.owner}/${analysis.meta.name}`,
      files: analysis.files,
      nodes: analysis.nodes,
      apiKey: body.apiKey,
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to answer question.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
