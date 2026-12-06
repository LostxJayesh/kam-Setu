import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getUserNotifications } from "@/lib/queries";
import { getSupabaseRequestClient, isSupabaseEnabled } from "@/lib/supabase";
import { sbGetUserNotifications } from "@/lib/supabase-queries";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await requireRole(["worker", "customer", "admin"]);
    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      const notifications = await sbGetUserNotifications(client, user.id);
      const unreadCount = notifications.filter((n) => !n.is_read).length;
      return NextResponse.json({ notifications, unreadCount });
    }

    const notifications = getUserNotifications(user.id);
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    return NextResponse.json({ notifications, unreadCount });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireRole(["worker", "customer", "admin"]);
    const body = (await request.json()) as { id?: string; markAll?: boolean };

    if (isSupabaseEnabled()) {
      const { client } = await getSupabaseRequestClient();
      if (body.markAll) {
        await client.from("notifications").update({ is_read: true }).eq("user_id", user.id);
      } else if (body.id) {
        await client
          .from("notifications")
          .update({ is_read: true })
          .eq("id", body.id)
          .eq("user_id", user.id);
      }
      const notifications = await sbGetUserNotifications(client, user.id);
      const unreadCount = notifications.filter((n) => !n.is_read).length;
      return NextResponse.json({ notifications, unreadCount });
    }

    const db = getDb();
    if (body.markAll) {
      db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(user.id);
    } else if (body.id) {
      db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(
        body.id,
        user.id
      );
    }

    const notifications = getUserNotifications(user.id);
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    return NextResponse.json({ notifications, unreadCount });
  } catch (err) {
    return handleApiError(err);
  }
}
