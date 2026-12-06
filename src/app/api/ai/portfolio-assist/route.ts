import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { generatePortfolioSuggestion } from "@/lib/ai";
import { handleApiError } from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    await requireRole(["worker", "admin"]);
    const body = (await request.json()) as {
      notes?: string;
      profession?: string;
      location?: string;
    };

    const notes = (body.notes || "").trim();
    if (!notes) {
      return NextResponse.json({ error: "Please describe what work you completed." }, { status: 400 });
    }

    const suggestion = await generatePortfolioSuggestion({
      notes,
      profession: body.profession,
      location: body.location,
    });
    return NextResponse.json({ suggestion });
  } catch (err) {
    return handleApiError(err);
  }
}
