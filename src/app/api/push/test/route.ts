import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { sendPushToUser } from "@/lib/webpush";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let customMessage = "";
  try {
    const body = (await req.json()) as { message?: string };
    customMessage = body.message?.trim() || "";
  } catch {
    // Empty body is fine
  }

  const result = await sendPushToUser(user.id, {
    title: "Project ACE • Lock-Screen Test",
    body:
      customMessage ||
      "Cloud push active! Lock-screen alarms will fire even when your Windows PC is shut down.",
    url: "/app?tab=alarms",
    tag: `ace-test-${Date.now()}`,
    urgent: true,
    actions: [
      { action: "done", title: "Got It" },
      { action: "snooze", title: "Open ACE" },
    ],
  });

  if (!result.configured) {
    return NextResponse.json(
      {
        error:
          "VAPID keys are not configured on this server (NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY).",
        result,
      },
      { status: 503 }
    );
  }

  return NextResponse.json({ ok: true, result });
}
