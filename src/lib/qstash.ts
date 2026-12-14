import { Client } from "@upstash/qstash";

export type ReminderPhase = "alarm" | "checkin";

let cachedClient: Client | null = null;

export function isQStashConfigured(): boolean {
  return Boolean(process.env.QSTASH_TOKEN);
}

function getQStashClient(): Client | null {
  if (!process.env.QSTASH_TOKEN) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new Client({
      token: process.env.QSTASH_TOKEN,
    });
  }
  return cachedClient;
}

export async function scheduleReminderWebhook(params: {
  reminderId: string;
  phase: ReminderPhase;
  triggerAt: Date;
  appUrl: string;
}): Promise<{ scheduled: boolean; messageId: string | null; reason?: string }> {
  const client = getQStashClient();
  if (!client) {
    return {
      scheduled: false,
      messageId: null,
      reason: "QSTASH_TOKEN is not configured",
    };
  }

  const targetUrl = `${params.appUrl.replace(/\/+$/, "")}/api/webhooks/qstash-trigger`;
  const notBeforeUnix = Math.floor(params.triggerAt.getTime() / 1000);
  const nowUnix = Math.floor(Date.now() / 1000);

  const response = await client.publishJSON({
    url: targetUrl,
    ...(notBeforeUnix > nowUnix ? { notBefore: notBeforeUnix } : {}),
    body: {
      reminderId: params.reminderId,
      phase: params.phase,
    },
  });

  return {
    scheduled: true,
    messageId: response.messageId ?? null,
  };
}

export async function cancelQstashMessage(
  messageId: string | null | undefined
): Promise<void> {
  if (!messageId) return;
  const client = getQStashClient();
  if (!client) return;
  try {
    await client.messages.delete(messageId);
  } catch {
    // Message may already be delivered or expired
  }
}
