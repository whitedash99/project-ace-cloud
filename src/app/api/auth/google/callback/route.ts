import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth-crypto";
import { attachSessionCookie, getAppUrl } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface GoogleTokenResponse {
  access_token?: string;
  id_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
}

export async function GET(req: NextRequest) {
  const baseUrl = getAppUrl(req);
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const errorParam = req.nextUrl.searchParams.get("error");

  const redirectWithError = (reason: string) => {
    const errUrl = new URL("/app", baseUrl);
    errUrl.searchParams.set("auth_error", reason);
    return NextResponse.redirect(errUrl);
  };

  if (errorParam) {
    return redirectWithError(errorParam);
  }

  if (!code || !state) {
    return redirectWithError("invalid_callback_params");
  }

  const rawStateCookie = req.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;
  if (!rawStateCookie) {
    return redirectWithError("missing_oauth_state");
  }

  let parsedState: { state: string; redirect?: string; mode?: string };
  try {
    parsedState = JSON.parse(rawStateCookie);
  } catch {
    return redirectWithError("corrupt_oauth_state");
  }

  if (parsedState.state !== state) {
    return redirectWithError("state_mismatch");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return redirectWithError("missing_google_oauth");
  }

  const redirectUri = `${baseUrl}/api/auth/google/callback`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    return redirectWithError("token_exchange_failed");
  }

  const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
  if (!tokenData.access_token) {
    return redirectWithError("missing_access_token");
  }

  const userInfoRes = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    }
  );

  if (!userInfoRes.ok) {
    return redirectWithError("userinfo_failed");
  }

  const profile = (await userInfoRes.json()) as GoogleUserInfo;
  if (!profile.sub || !profile.email) {
    return redirectWithError("incomplete_profile");
  }

  const existingBySub = await prisma.user.findUnique({
    where: { googleSub: profile.sub },
  });

  const user = existingBySub
    ? await prisma.user.update({
        where: { id: existingBySub.id },
        data: {
          email: profile.email,
          name: profile.name ?? existingBySub.name,
          avatarUrl: profile.picture ?? existingBySub.avatarUrl,
        },
      })
    : await prisma.user.upsert({
        where: { email: profile.email },
        update: {
          googleSub: profile.sub,
          name: profile.name ?? undefined,
          avatarUrl: profile.picture ?? undefined,
        },
        create: {
          email: profile.email,
          name: profile.name ?? null,
          avatarUrl: profile.picture ?? null,
          googleSub: profile.sub,
        },
      });

  const sessionToken = await signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
  });

  const destination =
    parsedState.mode === "desktop"
      ? new URL("/app?tab=devices&pair=1", baseUrl)
      : new URL(
          parsedState.redirect && parsedState.redirect.startsWith("/")
            ? parsedState.redirect
            : "/app",
          baseUrl
        );

  const response = NextResponse.redirect(destination);
  attachSessionCookie(response, sessionToken);
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
