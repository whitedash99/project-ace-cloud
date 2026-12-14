import { NextRequest, NextResponse } from "next/server";
import { ReminderStatus } from "@/generated/prisma/client";
import { getAppUrl, getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  cancelQstashMessage,
  scheduleReminderWebhook,
} from "@/lib/qstash";

interface ReminderActionBody {
  reminderId?: string | null;
  tag?: string | null;
  action?: "done" | "snooze" | "delete";
  snoozeMinutes?: number;
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: ReminderActionBody;
  try {
    body = (await req.json()) as ReminderActionBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let reminderId = body.reminderId?.trim() || null;
  if (!reminderId && body.tag && body.tag.startsWith("ace-reminder-")) {
    reminderId = body.tag.replace(/^ace-reminder-/, "").replace(/-(alarm|checkin)$/, "");
  }

  if (!reminderId) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const existing = await prisma.cloudReminder.findFirst({
    where: { id: reminderId, userId: user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
  }

  const action = body.action || "done";

  if (action === "delete") {
    await cancelQstashMessage(existing.qstashMessageId);
    await prisma.cloudReminder.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true, deletedId: existing.id });
  }

  if (action === "done") {
    await cancelQstashMessage(existing.qstashMessageId);
    const updated = await prisma.cloudReminder.update({
      where: { id: existing.id },
      data: {
        status: ReminderStatus.done,
        qstashMessageId: null,
      },
    });
    return NextResponse.json({ ok: true, reminder: updated });
  }

  // Snooze (default 15 minutes)
  const snoozeMinutes =
    typeof body.snoozeMinutes === "number" && body.snoozeMinutes > 0
      ? Math.min(240, Math.round(body.snoozeMinutes))
      : 15;

  await cancelQstashMessage(existing.qstashMessageId);
  const nextScheduledAt = new Date(Date.now() + snoozeMinutes * 60 * 1000);

  let qstashMessageId: string | null = null;
  let qstashScheduled = false;

  try {
    const qstashRes = await scheduleReminderWebhook({
      reminderId: existing.id,
      phase: "alarm",
      triggerAt: nextScheduledAt,
      appUrl: getAppUrl(req),
    });
    qstashMessageId = qstashRes.messageId;
    qstashScheduled = qstashRes.scheduled;
  } catch {
    // Keep snoozed state even if QStash is unconfigured in local dev
  }

  const updated = await prisma.cloudReminder.update({
    where: { id: existing.id },
    data: {
      status: ReminderStatus.snoozed,
      scheduledAt: nextScheduledAt,
      qstashMessageId,
    },
  });

  return NextResponse.json({
    ok: true,
    reminder: updated,
    qstashScheduled,
  });
}
