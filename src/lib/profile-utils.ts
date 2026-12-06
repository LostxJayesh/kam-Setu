export function computeProfileCompletion(params: {
  full_name?: string;
  profession?: string;
  bio?: string;
  experience_years?: number;
  location?: string;
  profile_image?: string;
  skillsCount: number;
  projectsCount: number;
}): number {
  let score = 0;
  if (params.full_name && params.full_name.trim().length > 1) score += 15;
  if (params.profession && params.profession.trim().length > 1) score += 15;
  if (params.location && params.location.trim().length > 1) score += 15;
  if (typeof params.experience_years === "number" && params.experience_years >= 0) score += 10;
  if (params.bio && params.bio.trim().length >= 15) score += 15;
  if (params.profile_image && params.profile_image.trim().length > 0) score += 10;
  if (params.skillsCount >= 2) score += 10;
  else if (params.skillsCount === 1) score += 5;
  if (params.projectsCount >= 1) score += 10;
  return Math.min(100, score);
}
