import { cookies } from "next/headers";
import prisma, { ensureDbSchema } from "@/lib/db";
import { signToken, verifyToken } from "@/lib/auth-crypto";

export interface SessionUser {
  id: string;
  role: string;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  logo?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
  vietQrImage?: string | null;
}

const SESSION_COOKIE_NAME = "kialna_session_token";

export async function createSession(userId: string) {
  const cookieStore = await cookies();
  const token = signToken(userId);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  // Also delete old legacy unencrypted cookie if present
  cookieStore.delete("kialna_session_user_id");
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const signedToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const legacyUserId = cookieStore.get("kialna_session_user_id")?.value;

  let userId: string | null = null;

  if (signedToken) {
    userId = verifyToken(signedToken);
  } else if (legacyUserId) {
    userId = legacyUserId;
  }

  if (!userId) {
    // Return null if no valid authenticated session
    return null;
  }

  try {
    await ensureDbSchema();
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT id, role, status, name, email, phone, address, logo, bankName, bankAccountNumber, bankAccountName, vietQrImage
       FROM "User"
       WHERE id = ?
       LIMIT 1`,
      userId
    );

    const user = rows[0];
    if (!user || user.status === "disabled" || user.status === "suspended") return null;

    return {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      phone: user.phone,
      address: user.address,
      logo: user.logo,
      bankName: user.bankName,
      bankAccountNumber: user.bankAccountNumber,
      bankAccountName: user.bankAccountName,
      vietQrImage: user.vietQrImage,
    };
  } catch (error) {
    console.error("Session lookup error:", error);
    return null;
  }
}
