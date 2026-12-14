import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface ChatRequestBody {
  message?: string;
  history?: Array<{ role: "user" | "model"; text: string }>;
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const message = body.message?.trim();
  if (!message) {
    return NextResponse.json(
      { error: "Message is required" },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      reply:
        "ACE Cloud Brain is ready, but `GEMINI_API_KEY` is not configured in this environment yet. You can still schedule QStash alarms in Alarms & Check-Ins or queue Windows PC instructions directly in the Remote PC tab.",
      model: "fallback",
    });
  }

  const [pendingReminders, recentTasks] = await Promise.all([
    prisma.cloudReminder.findMany({
      where: { userId: user.id, status: { in: ["pending", "notified", "snoozed"] } },
      orderBy: { scheduledAt: "asc" },
      take: 5,
      select: { title: true, scheduledAt: true, status: true },
    }),
    prisma.remoteTask.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { instruction: true, status: true, resultSummary: true },
    }),
  ]);

  const systemPrompt = [
    "You are Project ACE Mobile Companion — concise, sharp, helpful, and transparent.",
    `Current UTC time: ${new Date().toISOString()}.`,
    `User: ${user.name || user.email}.`,
    `Upcoming reminders: ${JSON.stringify(pendingReminders)}.`,
    `Recent Windows PC remote tasks: ${JSON.stringify(recentTasks)}.`,
    "If the user asks to run something on their Windows PC (like creating a PDF on D: drive or organizing files), remind them they can queue it in Remote PC & Chat or offer exact phrasing. Keep answers focused and mobile-readable.",
  ].join("\n");

  const contents = [
    ...(body.history || []).slice(-8).map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: "user",
      parts: [{ text: message }],
    },
  ];

  const geminiResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 700,
        },
      }),
    }
  );

  if (!geminiResponse.ok) {
    return NextResponse.json(
      {
        reply:
          "ACE Cloud had trouble reaching Gemini just now. Please verify GEMINI_API_KEY or retry in a moment.",
        error: `Gemini HTTP ${geminiResponse.status}`,
      },
      { status: 502 }
    );
  }

  const data = (await geminiResponse.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const reply =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join("")
      .trim() || "No response generated.";

  return NextResponse.json({
    reply,
    model: "gemini-2.5-flash",
  });
}
