import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canUseDirectChat } from "@/lib/roles";

export { canUseDirectChat };

export async function requireDirectChatSession() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (!canUseDirectChat(session.user.role)) redirect("/tasks");
  return session;
}

/** Waktu terakhir lawan bicara membaca percakapan (untuk read receipt). */
export async function getDirectChatPeerLastReadAt(
  conversationId: string,
  currentUserId: string,
): Promise<Date | null> {
  const peer = await prisma.directConversationMember.findFirst({
    where: {
      conversationId,
      userId: { not: currentUserId },
    },
    select: { lastReadAt: true },
  });
  return peer?.lastReadAt ?? null;
}

export async function assertDirectConversationMember(
  conversationId: string,
  userId: string,
) {
  const member = await prisma.directConversationMember.findUnique({
    where: {
      conversationId_userId: { conversationId, userId },
    },
    select: { id: true },
  });
  if (!member) {
    throw new Error("Percakapan tidak ditemukan atau Anda bukan peserta.");
  }
}

/**
 * Guard bersama route API chat pribadi: sesi, peran, dan keanggotaan percakapan.
 * Mengembalikan `response` siap kirim bila permintaan harus ditolak.
 */
export async function authorizeDirectChatRequest(
  conversationId: string | undefined,
): Promise<
  { ok: true; userId: string } | { ok: false; response: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!canUseDirectChat(session.user.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  if (!conversationId) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Bad request" }, { status: 400 }),
    };
  }
  try {
    await assertDirectConversationMember(conversationId, session.user.id);
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return { ok: true, userId: session.user.id };
}

export async function listDirectChatEligibleUsers(excludeUserId: string) {
  const users = await prisma.user.findMany({
    where: {
      id: { not: excludeUserId },
      // Akun nonaktif tidak bisa diajak memulai percakapan baru.
      deactivatedAt: null,
      role: {
        in: [
          UserRole.CEO,
          UserRole.ADMINISTRATOR,
          UserRole.PROJECT_MANAGER,
          UserRole.NORMAL_USER,
          UserRole.LOGISTICS,
          UserRole.FINANCE,
          UserRole.MARKET_ANALYST,
          UserRole.MARKETING,
          UserRole.CREATIVE_DIRECTOR,
          UserRole.BUSINESS_ANALYST,
          UserRole.COPYWRITER,
        ],
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      lastSeenAt: true,
      role: true,
    },
    orderBy: [{ name: "asc" }, { email: "asc" }],
  });
  return users;
}
