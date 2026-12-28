import { GoogleGenAI, Type } from "@google/genai";
import {
  ArchEdgeData,
  ArchNodeData,
  Citation,
  IndexedFile,
  OnboardingGuide,
  RepoMeta,
} from "@/types/repo";

function getClient(overrideKey?: string): GoogleGenAI {
  const apiKey = overrideKey?.trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "MISSING_API_KEY: Set GEMINI_API_KEY in .env.local (or provide one in settings) to analyze live repositories."
    );
  }
  return new GoogleGenAI({ apiKey });
}

function formatFilesContext(files: Record<string, IndexedFile>): string {
  return Object.values(files)
    .map((f) => {
      const numbered = f.content
        .split("\n")
        .slice(0, 220)
        .map((line, idx) => `${idx + 1}: ${line}`)
        .join("\n");
      return `=== FILE: ${f.path} ===\n${numbered}`;
    })
    .join("\n\n");
}

export async function analyzeRepoWithGemini(params: {
  meta: RepoMeta;
  allPaths: string[];
  files: Record<string, IndexedFile>;
  apiKey?: string;
}): Promise<{
  nodes: ArchNodeData[];
  edges: ArchEdgeData[];
  onboardingGuide: OnboardingGuide;
  suggestedQuestions: string[];
}> {
  const ai = getClient(params.apiKey);
  const context = formatFilesContext(params.files);

  const prompt = `You are a principal software architect onboarding a new engineer to "${params.meta.owner}/${params.meta.name}".
Analyze the repository structure and source files below.

Directory paths (${params.allPaths.length} total):
${params.allPaths.slice(0, 120).join("\n")}

Indexed source files:
${context}

Return a clean, accurate architectural breakdown:
1. "nodes": 5 to 8 cohesive architectural modules (not individual tiny files unless it's an entry point).
   - Assign clean 2D layout coordinates (x between 60 and 960, y between 50 and 420, spaced ~280px horizontally and ~170px vertically so cards do not overlap).
   - Category must be one of: "entry", "api", "core", "ui", "data", "infra".
   - Mark 1-2 critical entry/security/orchestration modules with isHotspot: true.
   - Include exact file paths from the repository in "files".
2. "edges": Directed dependency/data-flow edges connecting node IDs with short 1-3 word labels.
3. "onboardingGuide": Concise, practical markdown sections ("overview", "entryPoints", "dataFlow", "localSetup"). Cite exact file paths in backticks.
4. "suggestedQuestions": 3 specific architectural questions an engineer would ask about this repo.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          nodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                category: { type: Type.STRING },
                files: { type: Type.ARRAY, items: { type: Type.STRING } },
                exportsCount: { type: Type.INTEGER },
                depsCount: { type: Type.INTEGER },
                isHotspot: { type: Type.BOOLEAN },
                summary: { type: Type.STRING },
                position: {
                  type: Type.OBJECT,
                  properties: {
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                  },
                  required: ["x", "y"],
                },
              },
              required: [
                "id",
                "title",
                "subtitle",
                "category",
                "files",
                "exportsCount",
                "depsCount",
                "summary",
                "position",
              ],
            },
          },
          edges: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                source: { type: Type.STRING },
                target: { type: Type.STRING },
                label: { type: Type.STRING },
              },
              required: ["id", "source", "target"],
            },
          },
          onboardingGuide: {
            type: Type.OBJECT,
            properties: {
              overview: { type: Type.STRING },
              entryPoints: { type: Type.STRING },
              dataFlow: { type: Type.STRING },
              localSetup: { type: Type.STRING },
            },
            required: ["overview", "entryPoints", "dataFlow", "localSetup"],
          },
          suggestedQuestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["nodes", "edges", "onboardingGuide", "suggestedQuestions"],
      },
    },
  });

  const parsed = JSON.parse(response.text || "{}") as {
    nodes: ArchNodeData[];
    edges: ArchEdgeData[];
    onboardingGuide: OnboardingGuide;
    suggestedQuestions: string[];
  };

  return parsed;
}

export async function askRepoWithGemini(params: {
  question: string;
  repoName: string;
  files: Record<string, IndexedFile>;
  nodes: ArchNodeData[];
  apiKey?: string;
}): Promise<{ content: string; citations: Citation[] }> {
  const ai = getClient(params.apiKey);
  const context = formatFilesContext(params.files);
  const moduleList = params.nodes
    .map((n) => `- ${n.id} (${n.title}): ${n.files.join(", ")}`)
    .join("\n");

  const prompt = `You are answering an engineer's question about "${params.repoName}".
Only state facts directly grounded in the indexed files below.

Modules:
${moduleList}

Indexed files (with 1-based line numbers):
${context}

Question: ${params.question}

Return JSON with:
- "content": Clear, concise markdown answer referencing exact symbols and file paths.
- "citations": 1 to 4 exact citations with "file", "startLine", "endLine", and optional "moduleId" matching one of the module IDs above.`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          content: { type: Type.STRING },
          citations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                file: { type: Type.STRING },
                startLine: { type: Type.INTEGER },
                endLine: { type: Type.INTEGER },
                moduleId: { type: Type.STRING },
              },
              required: ["file", "startLine", "endLine"],
            },
          },
        },
        required: ["content", "citations"],
      },
    },
  });

  return JSON.parse(response.text || "{}") as {
    content: string;
    citations: Citation[];
  };
}
