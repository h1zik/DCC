import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureAdminUserAccess } from "@/lib/ensure-ceo-admin-access";
import { inheritedCapabilities } from "@/lib/capabilities";
import { ensureCustomRolesSeeded } from "@/lib/custom-roles";
import { PageHero, PageHeroChip } from "@/components/page-hero";
import { AdminUsersClient } from "./admin-users-client";

// Selaras dengan /api/presence.
const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;

function lastSeenLabel(lastSeenAt: Date | null, nowMs: number): string {
  if (!lastSeenAt) return "Belum pernah aktif";
  const diff = nowMs - lastSeenAt.getTime();
  if (Number.isNaN(diff) || diff < 0) return "Baru saja";
  if (diff < 60_000) return "Baru saja";
  if (diff < 60 * 60_000) return `${Math.floor(diff / 60_000)} menit lalu`;
  if (diff < 24 * 60 * 60_000)
    return `${Math.floor(diff / (60 * 60_000))} jam lalu`;
  const days = Math.floor(diff / (24 * 60 * 60_000));
  if (days < 7) return `${days} hari lalu`;
  return lastSeenAt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function AdminUsersPage() {
  const session = await ensureAdminUserAccess();
  const currentUserId = session.user?.id;
  if (!currentUserId) {
    redirect("/login");
  }
  await ensureCustomRolesSeeded();

  const publicLinkWhere = {
    token: { not: null },
    OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
  };

  const [rawUsers, roles, documentLinks, folderLinks] = await Promise.all([
    prisma.user.findMany({
      orderBy: { email: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        role: true,
        employmentType: true,
        createdAt: true,
        deactivatedAt: true,
        lastSeenAt: true,
        customRoleId: true,
        customRole: {
          select: {
            id: true,
            name: true,
            isProtected: true,
            capabilities: true,
          },
        },
        // Mode akun: peran utama (terisi hanya selagi akun di mode lain) dan
        // daftar mode tambahan yang boleh dimasuki.
        primaryCustomRole: {
          select: {
            id: true,
            name: true,
            isProtected: true,
            permissionTier: true,
          },
        },
        modeGrants: {
          select: {
            customRole: {
              select: { id: true, name: true, permissionTier: true },
            },
          },
          orderBy: { customRole: { name: "asc" } },
        },
        capabilities: {
          select: {
            capability: true,
            effect: true,
            expiresAt: true,
            reason: true,
          },
        },
      },
    }),
    prisma.customRole.findMany({
      // Sembunyikan role inti CEO dari pilihan reguler — peran CEO tidak dapat
      // ditetapkan dari halaman ini.
      where: { permissionTier: { not: UserRole.CEO } },
      orderBy: [{ isProtected: "desc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        permissionTier: true,
        isProtected: true,
      },
    }),
    // Link publik (tanpa login) yang masih berlaku, per pembuatnya — ikut mati
    // saat pembuatnya dinonaktifkan, jadi jumlahnya ditampilkan di konfirmasi.
    prisma.roomDocumentShare.groupBy({
      by: ["createdById"],
      where: publicLinkWhere,
      _count: { _all: true },
    }),
    prisma.roomDocumentFolderShare.groupBy({
      by: ["createdById"],
      where: publicLinkWhere,
      _count: { _all: true },
    }),
  ]);

  const publicLinkCounts = new Map<string, number>();
  for (const row of [...documentLinks, ...folderLinks]) {
    publicLinkCounts.set(
      row.createdById,
      (publicLinkCounts.get(row.createdById) ?? 0) + row._count._all,
    );
  }

  // Status online & label aktivitas dihitung di server agar HTML awal dan
  // hidrasi client konsisten (tanpa Date.now() di render client).
  const nowMs = new Date().getTime();
  const users = rawUsers.map(
    ({
      lastSeenAt,
      capabilities,
      customRole,
      primaryCustomRole,
      modeGrants,
      ...u
    }) => ({
      ...u,
      // Peran utama ≠ peran aktif hanya selagi akun berada di mode lain.
      primaryRole: primaryCustomRole
        ? {
            id: primaryCustomRole.id,
            name: primaryCustomRole.name,
            isProtected: primaryCustomRole.isProtected,
            permissionTier: primaryCustomRole.permissionTier,
          }
        : null,
      modeRoles: modeGrants.map((g) => g.customRole),
      // Basis akses Lab: kapabilitas perannya, atau — bila belum punya peran
      // kustom — matriks tier historis. Sama persis dengan yang dipakai
      // resolver di server (lihat `src/lib/lab-access.ts`).
      customRole: customRole
        ? {
            id: customRole.id,
            name: customRole.name,
            isProtected: customRole.isProtected,
          }
        : null,
      inheritedCapabilities: inheritedCapabilities(u.role, customRole),
      capabilityOverrides: capabilities,
      publicLinkCount: publicLinkCounts.get(u.id) ?? 0,
      online:
        !u.deactivatedAt &&
        lastSeenAt != null &&
        nowMs - lastSeenAt.getTime() <= ONLINE_THRESHOLD_MS,
      lastSeenLabel: lastSeenLabel(lastSeenAt, nowMs),
    }),
  );

  const counts = users.reduce<Record<string, number>>((acc, u) => {
    acc[u.role] = (acc[u.role] ?? 0) + 1;
    return acc;
  }, {});
  const onlineCount = users.filter((u) => u.online).length;
  const deactivatedCount = users.filter((u) => u.deactivatedAt).length;

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHero
        icon={Users}
        variant="compact"
        title="Pengguna"
        subtitle="Kelola akun internal dan peran pengguna. Tambah, ubah, dan tetapkan role langsung dari daftar."
        right={
          <>
            <PageHeroChip>
              <span className="text-foreground font-semibold tabular-nums">
                {users.length}
              </span>
              total
            </PageHeroChip>
            {onlineCount > 0 ? (
              <PageHeroChip>
                <span className="bg-emerald-500 size-1.5 rounded-full" aria-hidden />
                <span className="text-foreground font-semibold tabular-nums">
                  {onlineCount}
                </span>
                online
              </PageHeroChip>
            ) : null}
            {counts.CEO ? (
              <PageHeroChip>
                <span className="bg-amber-500 size-1.5 rounded-full" aria-hidden />
                <span className="text-foreground font-semibold tabular-nums">
                  {counts.CEO}
                </span>
                CEO
              </PageHeroChip>
            ) : null}
            {counts.ADMINISTRATOR ? (
              <PageHeroChip>
                <span className="bg-sky-500 size-1.5 rounded-full" aria-hidden />
                <span className="text-foreground font-semibold tabular-nums">
                  {counts.ADMINISTRATOR}
                </span>
                Admin
              </PageHeroChip>
            ) : null}
            {deactivatedCount > 0 ? (
              <PageHeroChip>
                <span
                  className="bg-muted-foreground/50 size-1.5 rounded-full"
                  aria-hidden
                />
                <span className="text-foreground font-semibold tabular-nums">
                  {deactivatedCount}
                </span>
                nonaktif
              </PageHeroChip>
            ) : null}
          </>
        }
      />
      <AdminUsersClient
        users={users}
        roles={roles}
        currentUserId={currentUserId}
      />
    </div>
  );
}
