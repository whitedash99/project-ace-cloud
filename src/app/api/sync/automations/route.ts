import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface UpsertAutomationBody {
  id?: string;
  templateId?: string;
  name?: string;
  scheduleCron?: string;
  actionPrompt?: string;
  enabled?: boolean;
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rules = await prisma.automationRule.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ rules });
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: UpsertAutomationBody;
  try {
    body = (await req.json()) as UpsertAutomationBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.id) {
    const existing = await prisma.automationRule.findFirst({
      where: { id: body.id, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }
    const updated = await prisma.automationRule.update({
      where: { id: existing.id },
      data: {
        enabled: body.enabled ?? existing.enabled,
        name: body.name?.trim() || existing.name,
        scheduleCron: body.scheduleCron?.trim() || existing.scheduleCron,
        actionPrompt: body.actionPrompt?.trim() || existing.actionPrompt,
      },
    });
    return NextResponse.json({ rule: updated });
  }

  if (!body.templateId || !body.name || !body.scheduleCron || !body.actionPrompt) {
    return NextResponse.json(
      {
        error:
          "templateId, name, scheduleCron, and actionPrompt are required",
      },
      { status: 400 }
    );
  }

  const rule = await prisma.automationRule.create({
    data: {
      userId: user.id,
      templateId: body.templateId.trim(),
      name: body.name.trim(),
      scheduleCron: body.scheduleCron.trim(),
      actionPrompt: body.actionPrompt.trim(),
      enabled: body.enabled ?? true,
    },
  });

  return NextResponse.json({ rule }, { status: 201 });
}
