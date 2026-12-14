import { SignJWT, jwtVerify, type JWTPayload } from "jose";

export const SESSION_COOKIE_NAME = "ace_session";
export const OAUTH_STATE_COOKIE_NAME = "ace_oauth_state";

export interface AceTokenPayload extends JWTPayload {
  sub: string;
  email: string;
  name?: string | null;
  kind: "session" | "desktop_api";
}

function getSecretKey(): Uint8Array {
  const raw =
    process.env.SESSION_SECRET ||
    "dev-only-ace-cloud-secret-replace-in-production-32chars";
  return new TextEncoder().encode(raw);
}

export async function signSessionToken(payload: {
  userId: string;
  email: string;
  name?: string | null;
}): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name ?? null,
    kind: "session",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecretKey());
}

export async function signDesktopBearerToken(payload: {
  userId: string;
  email: string;
  name?: string | null;
}): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name ?? null,
    kind: "desktop_api",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime("180d")
    .sign(getSecretKey());
}

export async function verifyAceToken(
  token: string
): Promise<AceTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || typeof payload.email !== "string") {
      return null;
    }
    return payload as AceTokenPayload;
  } catch {
    return null;
  }
}
