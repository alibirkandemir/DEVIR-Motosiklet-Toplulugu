import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const AUTH_COOKIE_NAME = "devir_session";
export const LANG_COOKIE_NAME = "devir_lang";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || "devir-super-secret-jwt-key-turkey-2026-change-in-prod";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: "USER" | "ADMIN";
  email: string;
}

export async function signSessionToken(payload: SessionPayload, rememberMe = false): Promise<string> {
  const expiration = rememberMe ? "30d" : "7d";
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiration)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (typeof payload.userId !== "string" || typeof payload.role !== "string") {
      return null;
    }
    return {
      userId: payload.userId,
      role: payload.role as "USER" | "ADMIN",
      email: String(payload.email || ""),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string, rememberMe = false) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      city: true,
      avatarUrl: true,
      bio: true,
      bikeInfo: true,
      ridingStyle: true,
      latitude: true,
      longitude: true,
      locationLabel: true,
      ridingStatus: true,
      isLocationVisible: true,
      lastLocationAt: true,
      role: true,
      preferredLang: true,
      isBanned: true,
      createdAt: true,
    },
  });

  if (!user || user.isBanned) {
    return null;
  }
  return user;
}
