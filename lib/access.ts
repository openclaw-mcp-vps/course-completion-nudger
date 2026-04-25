import type { NextRequest } from "next/server";

export const ACCESS_COOKIE_NAME = "ccn_access";
export const ACCESS_COOKIE_VALUE = "granted";

export const ACCESS_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 30
};

export function hasAccessCookie(request: NextRequest) {
  return request.cookies.get(ACCESS_COOKIE_NAME)?.value === ACCESS_COOKIE_VALUE;
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
