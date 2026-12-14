import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { signDesktopBearerToken } from "@/lib/auth-crypto";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = await signDesktopBearerToken({
    userId: user.id,
    email: user.email,
    name: user.name,
  });

  return NextResponse.json({
    token,
    tokenType: "Bearer",
    expiresInDays: 180,
    deepLink: `project-ace://auth?token=${encodeURIComponent(token)}`,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  });
}
