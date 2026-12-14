import { NextRequest, NextResponse } from "next/server";
import { ReminderStatus } from "@/generated/prisma/client";
import { getAppUrl, getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { scheduleReminderWebhook } from "@/lib/qstash";

interface CreateReminderBody {
  title?: string;
  scheduledAt?: string | number;
  timezone?: string;
  urgent?: boolean;
  followupMinutes?: number;
  followupPrompt?: string;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const statusFilter = req.nextUrl.searchParams.get("status");
  const validStatus =
    statusFilter &&
    Object.values(ReminderStatus).includes(statusFilter as ReminderStatus)
      ? (statusFilter as ReminderStatus)
      : undefined;

  const reminders = await prisma.cloudReminder.findMany({
    where: {
      userId: user.id,
      ...(validStatus ? { status: validStatus } : {}),
    },
    orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ reminders });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: CreateReminderBody;
  try {
    body = (await req.json()) as CreateReminderBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const title = body.title?.trim();
  if (!title) {
    return NextResponse.json(
      { error: "Reminder title is required" },
      { status: 400 }
    );
  }

  const scheduledDate = body.scheduledAt
    ? new Date(body.scheduledAt)
    : new Date(Date.now() + 60 * 60 * 1000);

  if (Number.isNaN(scheduledDate.getTime())) {
    return NextResponse.json(
      { error: "Invalid scheduledAt timestamp" },
      { status: 400 }
    );
  }

  const followupMinutes =
    typeof body.followupMinutes === "number" &&
    Number.isFinite(body.followupMinutes)
      ? Math.max(0, Math.min(720, Math.round(body.followupMinutes)))
      : 15;

  const reminder = await prisma.cloudReminder.create({
    data: {
      userId: user.id,
      title,
      scheduledAt: scheduledDate,
      timezone: body.timezone?.trim() || "UTC",
      urgent: Boolean(body.urgent),
      followupMinutes,
      followupPrompt:
        body.followupPrompt?.trim() ||
        `Your work check-in: did "${title}" happen?`,
      status: ReminderStatus.pending,
    },
  });

  const appUrl = getAppUrl(req);
  let qstashResult: {
    scheduled: boolean;
    messageId: string | null;
    reason?: string;
  } = { scheduled: false, messageId: null };

  try {
    qstashResult = await scheduleReminderWebhook({
      reminderId: reminder.id,
      phase: "alarm",
      triggerAt: scheduledDate,
      appUrl,
    });
  } catch (err) {
    qstashResult = {
      scheduled: false,
      messageId: null,
      reason: err instanceof Error ? err.message : "QStash scheduling failed",
    };
  }

  const finalReminder = qstashResult.messageId
    ? await prisma.cloudReminder.update({
        where: { id: reminder.id },
        data: { qstashMessageId: qstashResult.messageId },
      })
    : reminder;

  return NextResponse.json(
    {
      reminder: finalReminder,
      qstashScheduled: qstashResult.scheduled,
      qstashReason: qstashResult.reason,
    },
    { status: 201 }
  );
}
