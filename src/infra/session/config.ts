import type { SessionOptions } from "iron-session";

export interface SessionData {
  userId?: string;
}

function sessionPassword(): string {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and contain at least 32 characters (see .env.example)");
  }
  return secret;
}

/** NFR-01: signed + encrypted, httpOnly, SameSite=Lax cookie. Secrets only from env vars. */
export function sessionOptions(): SessionOptions {
  return {
    password: sessionPassword(),
    cookieName: "onboard_session",
    ttl: 60 * 60 * 8, // 8 hours
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.COOKIE_SECURE === "true",
      path: "/",
    },
  };
}
