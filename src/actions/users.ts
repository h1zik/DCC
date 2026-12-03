"use server";

import { revalidatePath } from "next/cache";
import { UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdministrator } from "@/lib/auth-helpers";
import { ensureCustomRolesSeeded } from "@/lib/custom-roles";
import { removeUserFromVoiceRooms } from "@/lib/voice-server";

const createUserSchema = z.object({
  email: z
    .string()
    .email("Format email tidak valid.")
    .transform((s) => s.trim().toLowerCase()),
  name: z
    .string()
    .max(120)
    .optional()
    .transform((s) => (s?.trim() ? s.trim() : undefined)),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(128, "Kata sandi terlalu panjang."),
  customRoleId: z.string().min(1, "Pilih peran."),
  employmentType: z.enum(["EMPLOYEE", "FREELANCE"]).default("EMPLOYEE"),
});

/**
 * Membuat pengguna internal baru. Hanya CEO/Administrator. Peran CEO tidak
 * dapat ditetapkan dari UI ini (perlindungan baseline).
 */
export async function createUserByCeo(
  input: z.infer<typeof createUserSchema>,
) {
  await requireAdministrator();
  await ensureCustomRolesSeeded();
  const data = createUserSchema.parse(input);

  const role = await prisma.customRole.findUnique({
    where: { id: data.customRoleId },
    select: { id: true, permissionTier: true, name: true },
  });
  if (!role) throw new Error("Peran tidak ditemukan.");
  if (role.permissionTier === UserRole.CEO) {
    throw new Error("Peran CEO tidak dapat ditetapkan dari halaman ini.");
  }

  const exists = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });
  if (exists) {
    throw new Error("Email sudah terdaftar.");
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  await prisma.user.create({
    data: {
      email: data.email,
      name: data.name ?? null,
      passwordHash,
      role: role.permissionTier,
      customRoleId: role.id,
      employmentType: data.employmentType,
    },
  });

  revalidatePath("/admin/access");
  revalidatePath("/admin/users/new");
  revalidatePath("/admin/users");
}

const updateUserDetailsSchema = z.object({
  userId: z.string().min(1),
  email: z
    .string()
    .email("Format email tidak valid.")
    .transform((s) => s.trim().toLowerCase()),
  name: z.string().max(120),
  employmentType: z.enum(["EMPLOYEE", "FREELANCE"]),
});

/**
 * Memperbarui email & nama pengguna. Hanya CEO.
 */
export async function updateUserDetailsByCeo(
  input: z.infer<typeof updateUserDetailsSchema>,
) {
  await requireAdministrator();
  const data = updateUserDetailsSchema.parse(input);

  const target = await prisma.user.findUnique({
    where: { id: data.userId },
    select: { id: true, email: true },
  });
  if (!target) {
    throw new Error("Pengguna tidak ditemukan.");
  }

  if (data.email !== target.email) {
    const clash = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (clash && clash.id !== data.userId) {
      throw new Error("Email sudah dipakai pengguna lain.");
    }
  }

  const name = data.name.trim() ? data.name.trim() : null;

  await prisma.user.update({
    where: { id: data.userId },
    data: {
      email: data.email,
      name,
      employmentType: data.employmentType,
    },
  });

  revalidatePath("/admin/access");
  revalidatePath("/admin/users");
}

const resetPasswordSchema = z.object({
  userId: z.string().min(1),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(128, "Kata sandi terlalu panjang."),
});

/** Mengatur ulang kata sandi pengguna. Hanya CEO. */
export async function resetUserPasswordByCeo(
  input: z.infer<typeof resetPasswordSchema>,
) {
  const session = await requireAdministrator();
  const data = resetPasswordSchema.parse(input);

  const exists = await prisma.user.findUnique({
    where: { id: data.userId },
    select: { id: true },
  });
  if (!exists) {
    throw new Error("Pengguna tidak ditemukan.");
  }

  const passwordHash = await bcrypt.hash(data.password, 10);
  await prisma.user.update({
    where: { id: data.userId },
    data: {
      passwordHash,
      // Reset kata sandi ikut memutus sesi lama akun itu (perangkat yang
      // masih login dengan kata sandi lama). Akun sendiri dikecualikan agar
      // admin tidak ter-logout saat mengganti kata sandinya dari sini.
      ...(data.userId === session.user.id
        ? {}
        : { sessionVersion: { increment: 1 } }),
    },
  });

  revalidatePath("/admin/users");
}

const setUserActiveSchema = z.object({
  userId: z.string().min(1),
});

/**
 * Menonaktifkan akun (karyawan keluar). Efeknya seketika: login ditolak dan
 * semua sesi yang sudah beredar ditolak di request berikutnya — lihat
 * `src/lib/user-access-state.ts`. Tidak ada data yang dihapus selain
 * langganan push perangkatnya. Akun sendiri dan akun CEO tidak bisa
 * dinonaktifkan.
 */
export async function deactivateUserByCeo(
  input: z.infer<typeof setUserActiveSchema>,
) {
  const session = await requireAdministrator();
  const { userId } = setUserActiveSchema.parse(input);

  if (userId === session.user.id) {
    throw new Error("Anda tidak dapat menonaktifkan akun Anda sendiri.");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, deactivatedAt: true },
  });
  if (!target) {
    throw new Error("Pengguna tidak ditemukan.");
  }
  if (target.role === UserRole.CEO) {
    throw new Error("Akun CEO tidak dapat dinonaktifkan.");
  }

  if (!target.deactivatedAt) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          deactivatedAt: new Date(),
          deactivatedById: session.user.id,
          // Cabut semua JWT yang sudah beredar; tetap mati walau akun
          // diaktifkan kembali nanti.
          sessionVersion: { increment: 1 },
        },
      }),
      // Perangkatnya tidak lagi menerima isi notifikasi DCC.
      prisma.pushSubscription.deleteMany({ where: { userId } }),
    ]);
    console.info(
      `[admin] akun ${target.email} dinonaktifkan oleh ${session.user.email ?? session.user.id}`,
    );
  }

  // Putuskan dari voice channel yang sedang diikuti. Best-effort: akun sudah
  // nonaktif di database, kegagalan LiveKit tidak boleh membatalkannya.
  try {
    await removeUserFromVoiceRooms(userId);
  } catch (err) {
    console.error("[admin] gagal mengeluarkan user nonaktif dari voice", err);
  }

  revalidatePath("/admin/access");
  revalidatePath("/admin/users");
}

/**
 * Mengaktifkan kembali akun yang dinonaktifkan. `sessionVersion` sengaja
 * tidak diturunkan: sesi lama tetap mati, pengguna harus login ulang.
 */
export async function reactivateUserByCeo(
  input: z.infer<typeof setUserActiveSchema>,
) {
  const session = await requireAdministrator();
  const { userId } = setUserActiveSchema.parse(input);

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, deactivatedAt: true },
  });
  if (!target) {
    throw new Error("Pengguna tidak ditemukan.");
  }

  if (target.deactivatedAt) {
    await prisma.user.update({
      where: { id: userId },
      data: { deactivatedAt: null, deactivatedById: null },
    });
    console.info(
      `[admin] akun ${target.email} diaktifkan kembali oleh ${session.user.email ?? session.user.id}`,
    );
  }

  revalidatePath("/admin/access");
  revalidatePath("/admin/users");
}

const deleteUserSchema = z.object({
  userId: z.string().min(1),
});

/** Menghapus pengguna. CEO tidak dapat menghapus diri sendiri atau akun CEO lain. */
export async function deleteUserByCeo(input: z.infer<typeof deleteUserSchema>) {
  const session = await requireAdministrator();
  const { userId } = deleteUserSchema.parse(input);

  if (userId === session.user.id) {
    throw new Error("Anda tidak dapat menghapus akun Anda sendiri.");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target) {
    throw new Error("Pengguna tidak ditemukan.");
  }
  if (target.role === UserRole.CEO) {
    throw new Error("Akun CEO tidak dapat dihapus.");
  }

  try {
    await prisma.user.delete({ where: { id: userId } });
  } catch {
    throw new Error(
      "Tidak dapat menghapus pengguna (masih terikat data). Coba hubungi pengembang.",
    );
  }

  revalidatePath("/admin/access");
  revalidatePath("/admin/users");
}
