import { prisma } from "./prisma";
import { createClient } from "./supabase/server";
import { isAdminEmail } from "./auth-helpers";

export type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
  isAdmin: boolean;
};

export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.id || !user.email) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.user_metadata?.name ?? null,
      isAdmin: isAdminEmail(user.email),
    };
  } catch (err) {
    console.error("[getAuthUser] Supabase unavailable:", err);
    return null;
  }
}

/** Supabase 認証済み + Prisma プロフィールを保証（DB 障害時も認証情報は返す） */
export async function requireUser(): Promise<AuthUser | null> {
  const auth = await getAuthUser();
  if (!auth) return null;

  try {
    let profile = await prisma.user.findUnique({ where: { id: auth.id } });

    if (!profile) {
      profile = await prisma.user.create({
        data: {
          id: auth.id,
          email: auth.email,
          name: auth.name,
          image: null,
        },
      });
      await prisma.subscription.create({
        data: { userId: auth.id, status: "inactive" },
      });
    }

    return {
      id: auth.id,
      email: auth.email,
      name: profile.name,
      isAdmin: isAdminEmail(auth.email) || profile.isAdmin,
    };
  } catch (err) {
    console.error("[requireUser] database error:", err);
    return auth;
  }
}

export { isAdminEmail } from "./auth-helpers";
