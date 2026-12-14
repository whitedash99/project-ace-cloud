import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isVapidConfigured } from "@/lib/webpush";

interface SubscribeBody {
  endpoint?: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
  deviceLabel?: string;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const devices = await prisma.pushSubscription.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      deviceLabel: true,
      endpoint: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    vapidConfigured: isVapidConfigured(),
    devices: devices.map((d) => ({
      id: d.id,
      deviceLabel: d.deviceLabel || "Web Push Device",
      endpointHost: (() => {
        try {
          return new URL(d.endpoint).host;
        } catch {
          return "push-endpoint";
        }
      })(),
      createdAt: d.createdAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: SubscribeBody;
  try {
    body = (await req.json()) as SubscribeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const endpoint = body.endpoint?.trim();
  const p256dh = body.keys?.p256dh?.trim();
  const auth = body.keys?.auth?.trim();

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json(
      { error: "Missing subscription endpoint or keys (p256dh, auth)" },
      { status: 400 }
    );
  }

  const userAgent = req.headers.get("user-agent") || "";
  const inferredLabel =
    body.deviceLabel?.trim() ||
    (/iPhone|iPad|iPod/i.test(userAgent)
      ? "iOS Companion"
      : /Android/i.test(userAgent)
        ? "Android Companion"
        : /Windows/i.test(userAgent)
          ? "Windows Browser"
          : "Web Push Device");

  const subscription = await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: {
      userId: user.id,
      p256dh,
      auth,
      deviceLabel: inferredLabel,
    },
    create: {
      userId: user.id,
      endpoint,
      p256dh,
      auth,
      deviceLabel: inferredLabel,
    },
  });

  return NextResponse.json({
    ok: true,
    id: subscription.id,
    deviceLabel: subscription.deviceLabel,
  });
}

export async function DELETE(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { id?: string; endpoint?: string } = {};
  try {
    body = (await req.json()) as { id?: string; endpoint?: string };
  } catch {
    // Allow query param fallback
  }

  const id = body.id || req.nextUrl.searchParams.get("id");
  const endpoint = body.endpoint || req.nextUrl.searchParams.get("endpoint");

  if (!id && !endpoint) {
    return NextResponse.json(
      { error: "Provide subscription id or endpoint" },
      { status: 400 }
    );
  }

  const deleted = await prisma.pushSubscription.deleteMany({
    where: {
      userId: user.id,
      ...(id ? { id } : {}),
      ...(endpoint ? { endpoint } : {}),
    },
  });

  return NextResponse.json({ ok: true, deletedCount: deleted.count });
}
