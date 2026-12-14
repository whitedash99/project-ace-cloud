import { sendNotification, setVapidDetails } from "web-push";
import { prisma } from "@/lib/prisma";

export interface AcePushAction {
  action: string;
  title: string;
}

export interface AcePushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  urgent?: boolean;
  reminderId?: string | null;
  actions?: AcePushAction[];
}

export interface PushDispatchResult {
  configured: boolean;
  total: number;
  sent: number;
  pruned: number;
  failed: number;
}

let vapidInitialized = false;

export function isVapidConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  );
}

function ensureVapidConfigured(): boolean {
  if (!isVapidConfigured()) {
    return false;
  }
  if (!vapidInitialized) {
    setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:hello@project-ace.app",
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
      process.env.VAPID_PRIVATE_KEY!
    );
    vapidInitialized = true;
  }
  return true;
}

export async function sendPushToUser(
  userId: string,
  payload: AcePushPayload
): Promise<PushDispatchResult> {
  if (!ensureVapidConfigured()) {
    return {
      configured: false,
      total: 0,
      sent: 0,
      pruned: 0,
      failed: 0,
    };
  }

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId },
  });

  if (subscriptions.length === 0) {
    return {
      configured: true,
      total: 0,
      sent: 0,
      pruned: 0,
      failed: 0,
    };
  }

  const encodedPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/app",
    tag: payload.tag || "ace-alert",
    urgent: Boolean(payload.urgent),
    reminderId: payload.reminderId ?? null,
    actions: payload.actions ?? [
      { action: "done", title: "Mark Done" },
      { action: "snooze", title: "Snooze 15m" },
    ],
  });

  const staleIds: string[] = [];
  let sent = 0;
  let failed = 0;

  const results = await Promise.allSettled(
    subscriptions.map((sub) =>
      sendNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        encodedPayload,
        {
          TTL: payload.urgent ? 86400 : 3600,
          urgency: payload.urgent ? "high" : "normal",
        }
      )
    )
  );

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      sent += 1;
      return;
    }

    const err = result.reason as { statusCode?: number } | undefined;
    if (err?.statusCode === 404 || err?.statusCode === 410) {
      staleIds.push(subscriptions[index].id);
    } else {
      failed += 1;
    }
  });

  if (staleIds.length > 0) {
    await prisma.pushSubscription.deleteMany({
      where: {
        id: { in: staleIds },
      },
    });
  }

  return {
    configured: true,
    total: subscriptions.length,
    sent,
    pruned: staleIds.length,
    failed,
  };
}
