import { NextResponse } from "next/server";
import { extractProfileFromVoice } from "@/lib/ai";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { transcript?: string };
    const transcript = (body.transcript || "").trim();
    if (!transcript || transcript.length < 5) {
      return NextResponse.json(
        { error: "Please speak or enter a short introduction first." },
        { status: 400 }
      );
    }

    const extracted = await extractProfileFromVoice(transcript);
    return NextResponse.json({ extracted });
  } catch (err) {
    return handleApiError(err);
  }
}
