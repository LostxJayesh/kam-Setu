import { PROFESSIONS, PORTFOLIO_CATEGORIES, COMMON_SKILLS_BY_PROFESSION, INDIAN_CITIES } from "@/lib/constants";
import type { WorkerProfile } from "@/types";

export interface ExtractedMatchCriteria {
  profession: string | null;
  skills: string[];
  location: string | null;
  minExperience: number;
  summary: string;
  source: "gemini" | "built-in-nlp";
}

export interface WorkerMatchResult {
  worker: WorkerProfile;
  score: number;
  reasons: string[];
}

export interface VoiceProfileExtraction {
  full_name?: string;
  profession?: string;
  experience_years?: number;
  location?: string;
  skills: string[];
  bio: string;
  source: "gemini" | "built-in-nlp";
}

export interface PortfolioAssistantSuggestion {
  title: string;
  description: string;
  category: string;
  suggestedSkills: string[];
  source: "gemini" | "built-in-nlp";
}

const PROFESSION_SYNONYMS: Record<string, string[]> = {
  Electrician: ["electrician", "wiring", "mcb", "inverter", "electrical", "इलेक्ट्रीशियन", "बिजली", "वायरिंग", "इलेक्ट्रिकल"],
  Plumber: ["plumber", "plumbing", "pipe", "leakage", "tap", "bathroom", "प्लंबर", "नल", "पाइप"],
  Carpenter: ["carpenter", "wood", "modular", "wardrobe", "door", "furniture", "सुतार", "बढ़ई", "लाकूड", "लकड़ी"],
  Painter: ["painter", "painting", "paint", "putty", "waterproofing", "पेंटर", "रंग", "पेंटिंग"],
  Mason: ["mason", "brick", "plaster", "cement", "civil", "gawandi", "गवंडी", "राजमिस्त्री", "प्लास्टर"],
  Welder: ["welder", "welding", "gate", "grill", "fabrication", "iron", "वेल्डर", "वेल्डिंग", "लोहार"],
  "Furniture Craftsman": ["craftsman", "sofa", "upholstery", "carving"],
  Mechanic: ["mechanic", "engine", "bike", "car", "repair", "मेकॅनिक", "मैकेनिक"],
  "Construction Labourer": ["labour", "labor", "helper", "site", "मजदूर", "कामगार"],
  "Cleaning Professional": ["clean", "cleaning", "sanitization", "tank", "सफाई"],
  "AC & Appliance Technician": ["ac", "fridge", "refrigerator", "washing machine", "ro", "appliance"],
  "Tile & Flooring Specialist": ["tile", "tiles", "marble", "granite", "flooring", "टाइल"],
};

async function callGeminiJson<T>(prompt: string): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function extractMatchCriteria(query: string): Promise<ExtractedMatchCriteria> {
  const aiResult = await callGeminiJson<{
    profession?: string | null;
    skills?: string[];
    location?: string | null;
    minExperience?: number;
    summary?: string;
  }>(
    `Extract hiring requirements from this user request as JSON with keys: profession (one of ${PROFESSIONS.join(", ")} or null), skills (string[]), location (city/area string or null), minExperience (number, 0 if unspecified), summary (short sentence). Request: ${JSON.stringify(query)}`
  );

  if (aiResult) {
    return {
      profession: aiResult.profession || null,
      skills: Array.isArray(aiResult.skills) ? aiResult.skills : [],
      location: aiResult.location || null,
      minExperience: Number(aiResult.minExperience) || 0,
      summary: aiResult.summary || "Matched using Gemini AI requirement extraction.",
      source: "gemini",
    };
  }

  const lower = query.toLowerCase();
  let matchedProfession: string | null = null;
  for (const [prof, keywords] of Object.entries(PROFESSION_SYNONYMS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      matchedProfession = prof;
      break;
    }
  }

  let matchedLocation: string | null = null;
  for (const city of INDIAN_CITIES) {
    if (lower.includes(city.toLowerCase())) {
      matchedLocation = city;
      break;
    }
  }
  if (!matchedLocation) {
    if (lower.includes("पुणे") || lower.includes("पुण्यात")) matchedLocation = "Pune";
    else if (lower.includes("मुंबई")) matchedLocation = "Mumbai";
    else if (lower.includes("नाशिक")) matchedLocation = "Nashik";
    else if (lower.includes("नागपूर") || lower.includes("नागपुर")) matchedLocation = "Nagpur";
  }

  let minExp = 0;
  const expMatch = lower.match(/(\d+)\s*(\+|years|yrs|year|साल|वर्षे)/);
  if (expMatch) {
    minExp = parseInt(expMatch[1], 10);
  } else if (lower.includes("experienced") || lower.includes("senior") || lower.includes("अनुभवी")) {
    minExp = 3;
  }

  const skills: string[] = [];
  if (matchedProfession && COMMON_SKILLS_BY_PROFESSION[matchedProfession]) {
    for (const sk of COMMON_SKILLS_BY_PROFESSION[matchedProfession]) {
      const tokens = sk.toLowerCase().split(/\s+/);
      if (tokens.some((tok) => tok.length > 3 && lower.includes(tok))) {
        skills.push(sk);
      }
    }
  }

  const parts: string[] = [];
  if (matchedProfession) parts.push(`Profession: ${matchedProfession}`);
  if (matchedLocation) parts.push(`Location: ${matchedLocation}`);
  if (minExp > 0) parts.push(`Experience: ${minExp}+ yrs`);
  if (skills.length > 0) parts.push(`Skills: ${skills.join(", ")}`);

  return {
    profession: matchedProfession,
    skills,
    location: matchedLocation,
    minExperience: minExp,
    summary: parts.length > 0 ? parts.join(" • ") : "General skilled worker search",
    source: "built-in-nlp",
  };
}

export function rankWorkersForCriteria(
  workers: WorkerProfile[],
  criteria: ExtractedMatchCriteria
): WorkerMatchResult[] {
  const results: WorkerMatchResult[] = [];

  for (const worker of workers) {
    if (worker.profile_visibility !== "public") continue;
    let score = 0;
    const reasons: string[] = [];

    if (criteria.profession && worker.profession.toLowerCase() === criteria.profession.toLowerCase()) {
      score += 45;
      reasons.push(`Exact profession match (${worker.profession})`);
    }

    if (
      criteria.location &&
      (worker.location.toLowerCase().includes(criteria.location.toLowerCase()) ||
        worker.preferred_areas.toLowerCase().includes(criteria.location.toLowerCase()))
    ) {
      score += 25;
      reasons.push(`Works in ${criteria.location}`);
    }

    if (criteria.skills.length > 0) {
      const matchedSkills = worker.skills.filter((ws) =>
        criteria.skills.some((cs) => ws.toLowerCase().includes(cs.toLowerCase()) || cs.toLowerCase().includes(ws.toLowerCase()))
      );
      if (matchedSkills.length > 0) {
        score += Math.min(20, matchedSkills.length * 10);
        reasons.push(`Matched skills: ${matchedSkills.join(", ")}`);
      }
    }

    if (worker.experience_years >= criteria.minExperience && worker.experience_years > 0) {
      score += 10;
      reasons.push(`${worker.experience_years} years of experience`);
    }

    if (worker.verification_status === "verified") {
      score += 10;
      reasons.push("Verified KAAM-SETU identity");
    }

    if (worker.availability === "available") {
      score += 8;
      reasons.push("Currently available");
    }

    if (score > 0 || (!criteria.profession && !criteria.location)) {
      results.push({ worker, score, reasons });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 6);
}

const NUMBER_WORDS_HI_MR: Record<string, number> = {
  एक: 1, दोन: 2, दो: 2, तीन: 3, चार: 4, पाच: 5, पांच: 5,
  सहा: 6, छह: 6, सात: 7, आठ: 8, नऊ: 9, नौ: 9, दहा: 10, दस: 10,
  बारा: 12, पंधरा: 15, वीस: 20, बीस: 20,
};

export async function extractProfileFromVoice(transcript: string): Promise<VoiceProfileExtraction> {
  const aiResult = await callGeminiJson<VoiceProfileExtraction>(
    `Extract worker profile fields from this spoken transcript (may be Marathi, Hindi, or English). Never fabricate unstated details. Return JSON with keys: full_name (optional), profession (one of ${PROFESSIONS.join(", ")} if stated), experience_years (number if stated), location (optional), skills (string[]), bio (concise 1-2 sentence summary based ONLY on transcript). Transcript: ${JSON.stringify(transcript)}`
  );
  if (aiResult && aiResult.bio) {
    return { ...aiResult, skills: aiResult.skills || [], source: "gemini" };
  }

  const text = transcript.trim();
  const lower = text.toLowerCase();

  // Name extraction
  let full_name: string | undefined;
  const mrName = text.match(/(?:माझं नाव|माझे नाव)\s+([^\s।.,]+)/);
  const hiName = text.match(/(?:मेरा नाम)\s+([^\s।.,]+)/);
  const enName = text.match(/(?:my name is|i am)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i);
  if (mrName) full_name = mrName[1];
  else if (hiName) full_name = hiName[1];
  else if (enName) full_name = enName[1];

  // Profession
  let profession: string | undefined;
  for (const [prof, keywords] of Object.entries(PROFESSION_SYNONYMS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      profession = prof;
      break;
    }
  }

  // Experience
  let experience_years: number | undefined;
  const digitExp = text.match(/(\d+)\s*(?:वर्ष|वर्षांचा|साल|years|yrs)/i);
  if (digitExp) {
    experience_years = parseInt(digitExp[1], 10);
  } else {
    for (const [word, num] of Object.entries(NUMBER_WORDS_HI_MR)) {
      if (text.includes(word)) {
        experience_years = num;
        break;
      }
    }
  }

  // Location
  let location: string | undefined;
  for (const city of INDIAN_CITIES) {
    if (lower.includes(city.toLowerCase())) {
      location = city;
      break;
    }
  }
  if (!location) {
    if (text.includes("पुणे") || text.includes("पुण्यात")) location = "Pune";
    else if (text.includes("मुंबई")) location = "Mumbai";
    else if (text.includes("नाशिक")) location = "Nashik";
    else if (text.includes("नागपूर") || text.includes("नागपुर")) location = "Nagpur";
  }

  // Skills strictly grounded in transcript or profession baseline
  const skills: string[] = [];
  if (text.includes("वायरिंग") || lower.includes("wiring")) skills.push("Home Wiring");
  if (text.includes("रिपेअरिंग") || lower.includes("repair")) skills.push("Fault Diagnosis");
  if (lower.includes("mcb") || lower.includes("panel")) skills.push("MCB & Distribution Board");
  if (lower.includes("pipe") || text.includes("पाइप")) skills.push("Pipe Fitting");
  if (lower.includes("kitchen") || text.includes("किचन")) skills.push("Modular Kitchen");
  if (lower.includes("paint") || text.includes("रंग")) skills.push("Interior Wall Painting");
  if (skills.length === 0 && profession && COMMON_SKILLS_BY_PROFESSION[profession]) {
    skills.push(COMMON_SKILLS_BY_PROFESSION[profession][0]);
  }

  const bioParts: string[] = [];
  if (profession) {
    bioParts.push(
      experience_years
        ? `${profession} with ${experience_years} years of practical experience.`
        : `Skilled ${profession} offering reliable local services.`
    );
  } else {
    bioParts.push("Skilled worker available for local residential and commercial projects.");
  }
  if (skills.length > 0) {
    bioParts.push(`Experienced in ${skills.join(", ")}.`);
  }

  return {
    full_name,
    profession,
    experience_years,
    location,
    skills,
    bio: bioParts.join(" "),
    source: "built-in-nlp",
  };
}

export async function generatePortfolioSuggestion(params: {
  notes: string;
  profession?: string;
  location?: string;
}): Promise<PortfolioAssistantSuggestion> {
  const aiResult = await callGeminiJson<PortfolioAssistantSuggestion>(
    `Help a skilled worker draft a truthful project portfolio entry from their short notes. Do NOT invent fake facts, certifications, or metrics. Return JSON with keys: title, description (2 clear sentences), category (choose from ${PORTFOLIO_CATEGORIES.join(", ")}), suggestedSkills (string[]). Notes: ${JSON.stringify(params.notes)}, Profession: ${JSON.stringify(params.profession || "")}, Location: ${JSON.stringify(params.location || "")}`
  );
  if (aiResult && aiResult.title) {
    return { ...aiResult, suggestedSkills: aiResult.suggestedSkills || [], source: "gemini" };
  }

  const cleanNotes = params.notes.trim() || "Completed residential installation and quality check";
  const prof = params.profession || "Skilled Work";
  const locPart = params.location ? ` in ${params.location}` : "";
  const categoryMap: Record<string, string> = {
    Electrician: "Residential Wiring",
    Plumber: "Plumbing & Sanitary",
    Carpenter: "Woodwork & Modular",
    Painter: "Painting & Finishing",
    Mason: "Masonry & Civil",
    Welder: "Fabrication & Welding",
    "Cleaning Professional": "Deep Cleaning",
  };
  const category = categoryMap[prof] || "Appliance & Repair";
  const titleWords = cleanNotes.split(/\s+/).slice(0, 7).join(" ");
  const title = titleWords.charAt(0).toUpperCase() + titleWords.slice(1);
  const suggestedSkills = (COMMON_SKILLS_BY_PROFESSION[prof] || []).slice(0, 3);

  return {
    title: title.length > 8 ? title : `${prof} Project${locPart}`,
    description: `${cleanNotes}${locPart}. Completed neatly according to customer requirements with safety and finishing checks.`,
    category,
    suggestedSkills,
    source: "built-in-nlp",
  };
}
