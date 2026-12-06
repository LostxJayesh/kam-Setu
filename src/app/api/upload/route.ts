import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { handleApiError } from "@/lib/api-utils";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  try {
    const user = await requireRole(["worker", "customer", "admin"]);
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: JPG, PNG, WebP, GIF, MP4, WebM." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds maximum allowed size of 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = `${crypto.randomUUID()}${ext}`;

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const storagePath = `${user.id}/${filename}`;
      const { error } = await client.storage
        .from("kaamsetu-media")
        .upload(storagePath, buffer, { contentType: file.type, upsert: false });

      if (!error) {
        const { data: pub } = client.storage
          .from("kaamsetu-media")
          .getPublicUrl(storagePath);
        return NextResponse.json({
          url: pub.publicUrl,
          mimeType: file.type,
          size: file.size,
        });
      }

      if (process.env.VERCEL === "1") {
        // On serverless Vercel, fallback to inline base64 data URL for images <= 1MB if bucket not ready
        if (file.type.startsWith("image/") && file.size <= 1024 * 1024) {
          const dataUrl = `data:${file.type};base64,${buffer.toString("base64")}`;
          return NextResponse.json({
            url: dataUrl,
            mimeType: file.type,
            size: file.size,
          });
        }
        return NextResponse.json(
          { error: `Supabase Storage upload failed: ${error.message}` },
          { status: 500 }
        );
      }
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    fs.writeFileSync(path.join(uploadDir, filename), buffer);

    return NextResponse.json({
      url: `/uploads/${filename}`,
      mimeType: file.type,
      size: file.size,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
