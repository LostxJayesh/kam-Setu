import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getWorkerByUserId } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbGetWorkerByUserId } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";
import type { AvailabilityStatus, ProfileVisibility } from "@/types";

export async function GET() {
  try {
    const user = await requireRole(["worker"]);
    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const worker = await sbGetWorkerByUserId(client, user.id);
      if (!worker) {
        return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
      }
      return NextResponse.json({ worker });
    }

    const worker = getWorkerByUserId(user.id);
    if (!worker) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }
    return NextResponse.json({ worker });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireRole(["worker"]);
    const body = (await request.json()) as {
      full_name?: string;
      phone?: string;
      profession?: string;
      bio?: string;
      experience_years?: number;
      location?: string;
      preferred_areas?: string;
      preferred_work_type?: string;
      availability?: AvailabilityStatus;
      profile_image?: string;
      profile_visibility?: ProfileVisibility;
      show_phone?: boolean;
      show_email?: boolean;
      onboarding_completed?: boolean;
      skills?: string[];
    };

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const existing = await sbGetWorkerByUserId(client, user.id);
      if (!existing) {
        return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
      }

      if (body.full_name !== undefined || body.phone !== undefined || body.location !== undefined) {
        await client
          .from("users")
          .update({
            full_name: (body.full_name ?? user.full_name).trim(),
            phone: (body.phone ?? user.phone).trim(),
            city: (body.location ?? user.city).trim(),
          })
          .eq("id", user.id);
      }

      const nextExp =
        body.experience_years !== undefined
          ? Math.max(0, Math.min(60, Number(body.experience_years) || 0))
          : existing.experience_years;

      await client
        .from("worker_profiles")
        .update({
          profession: (body.profession ?? existing.profession).trim(),
          bio: (body.bio ?? existing.bio).trim(),
          experience_years: nextExp,
          location: (body.location ?? existing.location).trim(),
          preferred_areas: (body.preferred_areas ?? existing.preferred_areas).trim(),
          preferred_work_type: (body.preferred_work_type ?? existing.preferred_work_type).trim(),
          availability: body.availability ?? existing.availability,
          profile_image: body.profile_image ?? existing.profile_image,
          profile_visibility: body.profile_visibility ?? existing.profile_visibility,
          show_phone: body.show_phone ?? existing.show_phone,
          show_email: body.show_email ?? existing.show_email,
          onboarding_completed: body.onboarding_completed ?? existing.onboarding_completed,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);

      if (Array.isArray(body.skills)) {
        await client.from("worker_skills").delete().eq("worker_id", existing.id);
        const uniqueSkills = Array.from(
          new Set(body.skills.map((s) => s.trim()).filter(Boolean))
        ).slice(0, 20);
        if (uniqueSkills.length > 0) {
          await client.from("worker_skills").insert(
            uniqueSkills.map((skill_name) => ({
              worker_id: existing.id,
              skill_name,
            }))
          );
        }
      }

      const updated = await sbGetWorkerByUserId(client, user.id);
      return NextResponse.json({ worker: updated });
    }

    // SQLite fallback
    const existing = getWorkerByUserId(user.id);
    if (!existing) {
      return NextResponse.json({ error: "Worker profile not found." }, { status: 404 });
    }

    const db = getDb();
    if (body.full_name !== undefined || body.phone !== undefined || body.location !== undefined) {
      db.prepare(`UPDATE users SET full_name = ?, phone = ?, city = ? WHERE id = ?`).run(
        (body.full_name ?? user.full_name).trim(),
        (body.phone ?? user.phone).trim(),
        (body.location ?? user.city).trim(),
        user.id
      );
    }

    const nextExp =
      body.experience_years !== undefined
        ? Math.max(0, Math.min(60, Number(body.experience_years) || 0))
        : existing.experience_years;

    db.prepare(
      `UPDATE worker_profiles
       SET profession = ?, bio = ?, experience_years = ?, location = ?,
           preferred_areas = ?, preferred_work_type = ?, availability = ?,
           profile_image = ?, profile_visibility = ?, show_phone = ?,
           show_email = ?, onboarding_completed = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      (body.profession ?? existing.profession).trim(),
      (body.bio ?? existing.bio).trim(),
      nextExp,
      (body.location ?? existing.location).trim(),
      (body.preferred_areas ?? existing.preferred_areas).trim(),
      (body.preferred_work_type ?? existing.preferred_work_type).trim(),
      body.availability ?? existing.availability,
      body.profile_image ?? existing.profile_image,
      body.profile_visibility ?? existing.profile_visibility,
      (body.show_phone ?? existing.show_phone) ? 1 : 0,
      (body.show_email ?? existing.show_email) ? 1 : 0,
      (body.onboarding_completed ?? existing.onboarding_completed) ? 1 : 0,
      existing.id
    );

    if (Array.isArray(body.skills)) {
      db.prepare("DELETE FROM worker_skills WHERE worker_id = ?").run(existing.id);
      const uniqueSkills = Array.from(
        new Set(body.skills.map((s) => s.trim()).filter(Boolean))
      ).slice(0, 20);
      const insertSkill = db.prepare(
        "INSERT INTO worker_skills (id, worker_id, skill_name) VALUES (?, ?, ?)"
      );
      for (const sk of uniqueSkills) {
        insertSkill.run(`sk-${crypto.randomUUID()}`, existing.id, sk);
      }
    }

    const updated = getWorkerByUserId(user.id);
    return NextResponse.json({ worker: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
