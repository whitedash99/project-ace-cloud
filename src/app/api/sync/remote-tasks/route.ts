import { NextRequest, NextResponse } from "next/server";
import { RemoteTaskStatus } from "@/generated/prisma/client";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendPushToUser } from "@/lib/webpush";

interface CreateRemoteTaskBody {
  instruction?: string;
  sourceDevice?: string;
}

interface UpdateRemoteTaskBody {
  id?: string;
  status?: RemoteTaskStatus;
  resultSummary?: string;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const statusParam = req.nextUrl.searchParams.get("status");
  const validStatus =
    statusParam &&
    Object.values(RemoteTaskStatus).includes(statusParam as RemoteTaskStatus)
      ? (statusParam as RemoteTaskStatus)
      : undefined;

  const tasks = await prisma.remoteTask.findMany({
    where: {
      userId: user.id,
      ...(validStatus ? { status: validStatus } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ tasks });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: CreateRemoteTaskBody;
  try {
    body = (await req.json()) as CreateRemoteTaskBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const instruction = body.instruction?.trim();
  if (!instruction) {
    return NextResponse.json(
      { error: "Task instruction is required" },
      { status: 400 }
    );
  }

  const task = await prisma.remoteTask.create({
    data: {
      userId: user.id,
      instruction,
      status: RemoteTaskStatus.queued,
      sourceDevice: body.sourceDevice?.trim() || "mobile-pwa",
    },
  });

  return NextResponse.json({ task }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: UpdateRemoteTaskBody;
  try {
    body = (await req.json()) as UpdateRemoteTaskBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json(
      { error: "RemoteTask id is required" },
      { status: 400 }
    );
  }

  const existing = await prisma.remoteTask.findFirst({
    where: { id: body.id, userId: user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const nextStatus =
    body.status &&
    Object.values(RemoteTaskStatus).includes(body.status as RemoteTaskStatus)
      ? body.status
      : existing.status;

  const updated = await prisma.remoteTask.update({
    where: { id: existing.id },
    data: {
      status: nextStatus,
      resultSummary:
        body.resultSummary !== undefined
          ? body.resultSummary
          : existing.resultSummary,
    },
  });

  if (
    nextStatus === RemoteTaskStatus.completed ||
    nextStatus === RemoteTaskStatus.needs_approval ||
    nextStatus === RemoteTaskStatus.failed
  ) {
    try {
      await sendPushToUser(user.id, {
        title:
          nextStatus === RemoteTaskStatus.needs_approval
            ? "ACE PC Needs Approval"
            : nextStatus === RemoteTaskStatus.failed
              ? "ACE PC Task Failed"
              : "ACE PC Task Complete",
        body:
          updated.resultSummary ||
          `Windows PC updated "${updated.instruction.slice(0, 70)}"`,
        url: "/app?tab=remote",
        tag: `ace-task-${updated.id}`,
        urgent: nextStatus === RemoteTaskStatus.needs_approval,
        actions: [{ action: "done", title: "Open Remote PC" }],
      });
    } catch {
      // Non-blocking push notification
    }
  }

  return NextResponse.json({ task: updated });
}
