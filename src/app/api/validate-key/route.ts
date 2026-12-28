import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { apiKey?: string };
    const apiKey = body.apiKey?.trim();

    if (!apiKey) {
      return NextResponse.json(
        { valid: false, error: "Please enter an API key." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "Reply with OK",
      config: { maxOutputTokens: 4 },
    });

    return NextResponse.json({ valid: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Invalid or unauthorized API key.";
    return NextResponse.json({ valid: false, error: message }, { status: 401 });
  }
}
