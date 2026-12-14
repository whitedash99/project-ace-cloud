import { NextRequest, NextResponse } from "next/server";
import { verifySignatureAppRouter } from "@upstash/qstash/nextjs";
import { ReminderStatus } from "@/generated/prisma/client";
import { getAppUrl } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  scheduleReminderWebhook,
  type ReminderPhase,
} from "@/lib/qstash";
import { sendPushToUser } from "@/lib/webpush";

interface TriggerPayload {
  reminderId?: string;
  phase?: ReminderPhase;
}

async function handleQStashTrigger(req: NextRequest): Promise<NextResponse> {
  let body: TriggerPayload;
  try {
    body = (await req.json()) as TriggerPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const reminderId = body.reminderId?.trim();
  const phase: ReminderPhase = body.phase === "checkin" ? "checkin" : "alarm";

  if (!reminderId) {
    return NextResponse.json(
      { error: "Missing reminderId" },
      { status: 400 }
    );
  }

  const reminder = await prisma.cloudReminder.findUnique({
    where: { id: reminderId },
  });

  if (!reminder) {
    return NextResponse.json({ ok: true, ignored: "reminder_not_found" });
  }

  if (reminder.status === ReminderStatus.done) {
    return NextResponse.json({ ok: true, ignored: "already_done" });
  }

  if (phase === "alarm") {
    const pushResult = await sendPushToUser(reminder.userId, {
      title: reminder.urgent
        ? `URGENT • ${reminder.title}`
        : `Project ACE • ${reminder.title}`,
      body: reminder.urgent
        ? "Scheduled ACE alarm — tap Done or Snooze 15m."
        : "Scheduled reminder triggered by Project ACE Cloud.",
      url: "/app?tab=alarms",
      tag: `ace-reminder-${reminder.id}-alarm`,
      urgent: reminder.urgent,
      reminderId: reminder.id,
      actions: [
        { action: "done", title: "Mark Done" },
        { action: "snooze", title: "Snooze 15m" },
      ],
    });

    let checkinMessageId: string | null = null;
    if (reminder.followupMinutes > 0) {
      const followupAt = new Date(
        Date.now() + reminder.followupMinutes * 60 * 1000
      );
      try {
        const scheduled = await scheduleReminderWebhook({
          reminderId: reminder.id,
          phase: "checkin",
          triggerAt: followupAt,
          appUrl: getAppUrl(req),
        });
        checkinMessageId = scheduled.messageId;
      } catch {
        // Proceed even if follow-up scheduling fails
      }
    }

    await prisma.cloudReminder.update({
      where: { id: reminder.id },
      data: {
        status: ReminderStatus.notified,
        qstashMessageId: checkinMessageId,
      },
    });

    return NextResponse.json({
      ok: true,
      phase: "alarm",
      pushResult,
      followupScheduled: Boolean(checkinMessageId),
    });
  }

  // Follow-up check-in phase
  const checkinPrompt =
    reminder.followupPrompt ||
    `Your work check-in: did "${reminder.title}" happen?`;

  const pushResult = await sendPushToUser(reminder.userId, {
    title: "ACE Check-In",
    body: checkinPrompt,
    url: "/app?tab=alarms",
    tag: `ace-reminder-${reminder.id}-checkin`,
    urgent: reminder.urgent,
    reminderId: reminder.id,
    actions: [
      { action: "done", title: "Yes, Done" },
      { action: "snooze", title: "Snooze 15m" },
    ],
  });

  await prisma.cloudReminder.update({
    where: { id: reminder.id },
    data: {
      status: ReminderStatus.checkin_sent,
      qstashMessageId: null,
    },
  });

  return NextResponse.json({
    ok: true,
    phase: "checkin",
    pushResult,
  });
}

export async function POST(req: NextRequest) {
  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY;

  if (!currentSigningKey || !nextSigningKey) {
    return NextResponse.json(
      {
        error:
          "QSTASH_CURRENT_SIGNING_KEY and QSTASH_NEXT_SIGNING_KEY must be configured.",
      },
      { status: 503 }
    );
  }

  const verifiedHandler = verifySignatureAppRouter(handleQStashTrigger, {
    currentSigningKey,
    nextSigningKey,
  });

  return verifiedHandler(req);
}
