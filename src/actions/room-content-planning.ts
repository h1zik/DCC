"use server";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ContentPlanJenis,
  ContentPlanPlatform,
  ContentPlanStatusKerja,
  ContentPlanTaskKind,
  ContentPlanUsage,
} from "@prisma/client";
import { z } from "zod";
import { sortPlatforms } from "@/lib/content-plan-ui";
import { prisma } from "@/lib/prisma";
import {
  absolutePathFromStoredPublicPath,
  getUploadPublicDir,
} from "@/lib/upload-storage";
import { MAX_DESIGN_SLIDES, MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/upload-limits";
import { requireTasksRoomHubSession } from "@/lib/auth-helpers";
import { assertRoomMember } from "@/lib/room-access";
import { revalidateTasksAndRoomHub } from "@/lib/revalidate-workspace";
import { resolveContentPlanViewId, revalidateContentPlan } from "@/lib/content-plan-scope";

const ALLOWED_PREFIXES = [
  "image/",
  "application/pdf",
  "text/",
  "application/msword",
  "application/vnd.openxmlformats-officedocument",
  "application/zip",
  "video/",
  "audio/",
];

function isAllowedMime(mime: string): boolean {
  const m = (mime || "application/octet-stream").toLowerCase();
  return ALLOWED_PREFIXES.some((p) => m.startsWith(p));
}

function sanitizeBaseName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "file";
}

async function unlinkIfSafe(absPublicPath: string | null | undefined) {
  if (!absPublicPath?.startsWith("/uploads/room-content-plan/")) return;
  const absFile = absolutePathFromStoredPublicPath(absPublicPath);
  try {
    if (absFile) await unlink(absFile);
  } catch {
    /* sudah hilang */
  }
}

async function assertPicInRoom(roomId: string, picUserId: string | null) {
  if (!picUserId) return;
  const m = await prisma.roomMember.findUnique({
    where: { roomId_userId: { roomId, userId: picUserId } },
  });
  if (!m) {
    throw new Error("PIC harus dipilih dari anggota ruangan ini.");
  }
}

async function assertPicsInRoom(roomId: string, picUserIds: string[]) {
  if (!picUserIds.length) return;
  const uniqueIds = [...new Set(picUserIds.filter(Boolean))];
  const count = await prisma.roomMember.count({
    where: {
      roomId,
      userId: { in: uniqueIds },
    },
  });
  if (count !== uniqueIds.length) {
    throw new Error("PIC harus dipilih dari anggota ruangan ini.");
  }
}

async function assertItemRoom(roomId: string, itemId: string) {
  const session = await requireTasksRoomHubSession();
  await assertRoomMember(roomId, session.user.id);
  const item = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { roomId: true },
  });
  if (item.roomId !== roomId) {
    throw new Error("Item tidak termasuk ruangan ini.");
  }
}

/** Indeks cover feed yang valid untuk daftar slide saat ini (clamp seperti `contentPlanFeedCoverPath`). */
function clampCoverIndex(idx: number, len: number): number {
  if (len <= 0) return 0;
  return Math.max(0, Math.min(idx, len - 1));
}

/** Reels / Single feed: hanya satu file design aktif. */
async function normalizeDesignPathsForNonCarousel(itemId: string) {
  const row = await prisma.roomContentPlanItem.findUnique({
    where: { id: itemId },
    select: { jenisKonten: true, designFilePaths: true },
  });
  if (!row || row.jenisKonten === ContentPlanJenis.CAROUSEL) return;
  if (row.designFilePaths.length <= 1) return;
  const [first, ...rest] = row.designFilePaths;
  for (const p of rest) await unlinkIfSafe(p);
  await prisma.roomContentPlanItem.update({
    where: { id: itemId },
    data: { designFilePaths: first ? [first] : [], feedCoverIndex: 0 },
  });
}

const upsertSchema = z.object({
  id: z.string().optional(),
  roomId: z.string().min(1),
  /** Content plan tujuan baris baru (null = bawaan ruangan). Diabaikan saat update. */
  viewId: z.string().min(1).optional().nullable(),
  konten: z.string().min(1),
  jenisKonten: z.nativeEnum(ContentPlanJenis),
  usage: z.nativeEnum(ContentPlanUsage),
  platforms: z.array(z.nativeEnum(ContentPlanPlatform)).optional().default([]),
  detailKonten: z.string().optional().nullable(),
  copywritingLink: z.string().optional().nullable(),
  designLink: z.string().optional().nullable(),
  picUserId: z.string().optional().nullable(),
  picUserIds: z.array(z.string()).optional().default([]),
  statusCopywriting: z.nativeEnum(ContentPlanStatusKerja),
  statusDesign: z.nativeEnum(ContentPlanStatusKerja),
  deadlineCopywriting: z.coerce.date().optional().nullable(),
  deadlineDesign: z.coerce.date().optional().nullable(),
  tanggalPosting: z.coerce.date().optional().nullable(),
  jamPosting: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam posting harus HH:mm.")
    .optional()
    .nullable(),
  catatan: z.string().optional().nullable(),
});

function revalidateContentPlanPaths(roomId: string) {
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
}

export async function upsertRoomContentPlanItem(
  input: z.infer<typeof upsertSchema>,
  options?: { revalidate?: boolean },
): Promise<{ id: string }> {
  const shouldRevalidate = options?.revalidate !== false;
  const session = await requireTasksRoomHubSession();
  const data = upsertSchema.parse(input);
  await assertRoomMember(data.roomId, session.user.id);
  const normalizedPicIds = [...new Set((data.picUserIds ?? []).filter(Boolean))];
  const fallbackPicId =
    normalizedPicIds[0] ?? (data.picUserId && data.picUserId.trim() ? data.picUserId : null);
  await assertPicInRoom(data.roomId, fallbackPicId);
  await assertPicsInRoom(data.roomId, normalizedPicIds);
  const platforms = sortPlatforms(data.platforms);

  if (data.id) {
    const existing = await prisma.roomContentPlanItem.findUniqueOrThrow({
      where: { id: data.id },
      select: { roomId: true },
    });
    if (existing.roomId !== data.roomId) {
      throw new Error("Item tidak termasuk ruangan ini.");
    }
    await prisma.roomContentPlanItem.update({
      where: { id: data.id },
      data: {
        konten: data.konten,
        jenisKonten: data.jenisKonten,
        usage: data.usage,
        platforms,
        detailKonten: data.detailKonten ?? null,
        copywritingLink: data.copywritingLink?.trim() || null,
        designLink: data.designLink?.trim() || null,
        picUserId: fallbackPicId || null,
        picUserIds: normalizedPicIds,
        statusCopywriting: data.statusCopywriting,
        statusDesign: data.statusDesign,
        deadlineCopywriting: data.deadlineCopywriting ?? null,
        deadlineDesign: data.deadlineDesign ?? null,
        tanggalPosting: data.tanggalPosting ?? null,
        jamPosting: data.jamPosting ?? null,
        catatan: data.catatan?.trim() || null,
      },
    });
    await normalizeDesignPathsForNonCarousel(data.id);
    if (shouldRevalidate) revalidateContentPlanPaths(data.roomId);
    return { id: data.id };
  }

  const viewId = await resolveContentPlanViewId(data.roomId, data.viewId);
  const max = await prisma.roomContentPlanItem.aggregate({
    where: { roomId: data.roomId, viewId },
    _max: { sortOrder: true },
  });
  const created = await prisma.roomContentPlanItem.create({
    data: {
      roomId: data.roomId,
      viewId,
      konten: data.konten,
      jenisKonten: data.jenisKonten,
      usage: data.usage,
      platforms,
      detailKonten: data.detailKonten ?? null,
      copywritingLink: data.copywritingLink?.trim() || null,
      designLink: data.designLink?.trim() || null,
      picUserId: fallbackPicId || null,
      picUserIds: normalizedPicIds,
      statusCopywriting: data.statusCopywriting,
      statusDesign: data.statusDesign,
      deadlineCopywriting: data.deadlineCopywriting ?? null,
      deadlineDesign: data.deadlineDesign ?? null,
      tanggalPosting: data.tanggalPosting ?? null,
      jamPosting: data.jamPosting ?? null,
      catatan: data.catatan?.trim() || null,
      sortOrder: (max._max.sortOrder ?? 0) + 1,
      createdById: session.user.id,
    },
  });
  await normalizeDesignPathsForNonCarousel(created.id);
  if (shouldRevalidate) revalidateContentPlanPaths(data.roomId);
  return { id: created.id };
}

const reorderSchema = z
  .array(z.string().min(1))
  .min(1)
  .max(2000)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: "Urutan baris tidak valid.",
  });

/**
 * Susun ulang posisi baris satu content plan. `orderedIds` harus memuat
 * **seluruh** baris content plan tersebut (bawaan ruangan atau satu view); `sortOrder` ditulis ulang jadi 0..n-1 agar
 * baris baru (pakai `max + 1`) selalu masuk di paling bawah.
 */
export async function reorderRoomContentPlanItems(
  roomId: string,
  orderedIds: string[],
  viewId?: string | null,
): Promise<void> {
  const session = await requireTasksRoomHubSession();
  await assertRoomMember(roomId, session.user.id);
  const ids = reorderSchema.parse(orderedIds);

  const rows = await prisma.roomContentPlanItem.findMany({
    where: { roomId, viewId: viewId ?? null },
    select: { id: true },
  });
  const ownedIds = new Set(rows.map((r) => r.id));
  if (ids.length !== ownedIds.size || ids.some((id) => !ownedIds.has(id))) {
    throw new Error("Urutan baris tidak valid.");
  }

  await prisma.$transaction(
    ids.map((id, index) =>
      prisma.roomContentPlanItem.updateMany({
        where: { id, roomId },
        data: { sortOrder: index },
      }),
    ),
  );
  revalidateContentPlan(roomId);
}

const archiveSchema = z.object({
  roomId: z.string().min(1),
  itemIds: z.array(z.string().min(1)).min(1).max(2000),
  archived: z.boolean(),
});

/**
 * Arsipkan / pulihkan baris content plan. Baris arsip tidak dihapus, hanya
 * disembunyikan dari tabel utama, Gantt, saran jam posting, dan daftar kerja
 * PIC, jadi riwayat konten yang sudah selesai tetap bisa dibuka lewat tab Arsip.
 */
export async function setRoomContentPlanItemsArchived(
  input: z.infer<typeof archiveSchema>,
): Promise<{ updated: number }> {
  const session = await requireTasksRoomHubSession();
  const data = archiveSchema.parse(input);
  await assertRoomMember(data.roomId, session.user.id);
  const ids = [...new Set(data.itemIds)];
  const result = await prisma.roomContentPlanItem.updateMany({
    where: { id: { in: ids }, roomId: data.roomId },
    data: { archivedAt: data.archived ? new Date() : null },
  });
  revalidateContentPlanPaths(data.roomId);
  return { updated: result.count };
}

export async function deleteRoomContentPlanItem(roomId: string, itemId: string) {
  const session = await requireTasksRoomHubSession();
  await assertRoomMember(roomId, session.user.id);
  const item = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: {
      roomId: true,
      copywritingFilePath: true,
      designFilePaths: true,
      feedCoverPath: true,
    },
  });
  if (item.roomId !== roomId) {
    throw new Error("Item tidak termasuk ruangan ini.");
  }
  await unlinkIfSafe(item.copywritingFilePath);
  await unlinkIfSafe(item.feedCoverPath);
  for (const p of item.designFilePaths) {
    await unlinkIfSafe(p);
  }
  await prisma.roomContentPlanItem.delete({ where: { id: itemId } });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
}

export async function uploadContentPlanCopywritingFile(
  roomId: string,
  itemId: string,
  formData: FormData,
) {
  await assertItemRoom(roomId, itemId);
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    throw new Error("Pilih file copywriting.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`Ukuran file maksimal ${MAX_UPLOAD_LABEL}.`);
  }
  const mime = file.type || "application/octet-stream";
  if (!isAllowedMime(mime)) {
    throw new Error("Tipe file tidak diizinkan.");
  }
  const prev = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { copywritingFilePath: true },
  });
  await unlinkIfSafe(prev.copywritingFilePath);

  const buf = Buffer.from(await file.arrayBuffer());
  const base = sanitizeBaseName(file.name);
  const stored = `copywriting-${randomUUID()}-${base}`;
  const absDir = path.join(getUploadPublicDir(), "room-content-plan", itemId);
  await mkdir(absDir, { recursive: true });
  const absFile = path.join(absDir, stored);
  await writeFile(absFile, buf);
  const publicPath = `/uploads/room-content-plan/${itemId}/${stored}`;
  await prisma.roomContentPlanItem.update({
    where: { id: itemId },
    data: { copywritingFilePath: publicPath },
  });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
}

export async function uploadContentPlanDesignFile(
  roomId: string,
  itemId: string,
  formData: FormData,
) {
  await assertItemRoom(roomId, itemId);
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    throw new Error("Pilih file design.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`Ukuran file maksimal ${MAX_UPLOAD_LABEL}.`);
  }
  const mime = file.type || "application/octet-stream";
  if (!isAllowedMime(mime)) {
    throw new Error("Tipe file tidak diizinkan.");
  }

  const replaceSingle =
    formData.get("replaceSingle") === "true" || formData.get("replaceSingle") === "1";

  const current = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { designFilePaths: true },
  });

  if (!replaceSingle && current.designFilePaths.length >= MAX_DESIGN_SLIDES) {
    throw new Error(`Maksimal ${MAX_DESIGN_SLIDES} file design per baris.`);
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const base = sanitizeBaseName(file.name);
  const stored = `design-${randomUUID()}-${base}`;
  const absDir = path.join(getUploadPublicDir(), "room-content-plan", itemId);
  await mkdir(absDir, { recursive: true });
  const absFile = path.join(absDir, stored);
  await writeFile(absFile, buf);
  const publicPath = `/uploads/room-content-plan/${itemId}/${stored}`;

  let nextPaths: string[];
  if (replaceSingle) {
    for (const p of current.designFilePaths) {
      await unlinkIfSafe(p);
    }
    nextPaths = [publicPath];
  } else {
    nextPaths = [...current.designFilePaths, publicPath];
  }

  await prisma.roomContentPlanItem.update({
    where: { id: itemId },
    data: replaceSingle
      ? { designFilePaths: nextPaths, feedCoverIndex: 0 }
      : { designFilePaths: nextPaths },
  });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
  return { publicPath };
}

/**
 * Hapus satu slide design. `feedCoverIndex` digeser agar tetap menunjuk file
 * yang sama (atau slide berikutnya bila cover itu sendiri yang dihapus).
 */
export async function removeContentPlanDesignSlide(
  roomId: string,
  itemId: string,
  publicPath: string,
) {
  await assertItemRoom(roomId, itemId);
  const row = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { designFilePaths: true, feedCoverIndex: true },
  });
  const removedAt = row.designFilePaths.indexOf(publicPath);
  if (removedAt < 0) {
    throw new Error("File tidak ada dalam daftar slide.");
  }
  await unlinkIfSafe(publicPath);
  const nextPaths = row.designFilePaths.filter((p) => p !== publicPath);
  const cur = clampCoverIndex(row.feedCoverIndex, row.designFilePaths.length);
  const nextCover = clampCoverIndex(cur > removedAt ? cur - 1 : cur, nextPaths.length);
  await prisma.roomContentPlanItem.update({
    where: { id: itemId },
    data: { designFilePaths: nextPaths, feedCoverIndex: nextCover },
  });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
  return { designFilePaths: nextPaths, feedCoverIndex: nextCover };
}

const reorderSlidesSchema = z.array(z.string().min(1)).max(MAX_DESIGN_SLIDES);

/**
 * Simpan urutan baru slide design. `orderedPaths` harus berisi file yang persis
 * sama dengan daftar saat ini (hanya urutannya yang berubah). `feedCoverIndex`
 * ikut dipindahkan agar tetap menunjuk file yang sama.
 */
export async function reorderContentPlanDesignSlides(
  roomId: string,
  itemId: string,
  orderedPaths: string[],
) {
  await assertItemRoom(roomId, itemId);
  const next = reorderSlidesSchema.parse(orderedPaths);
  const row = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { designFilePaths: true, feedCoverIndex: true },
  });
  const current = row.designFilePaths;
  const mismatch =
    next.length !== current.length ||
    new Set(next).size !== next.length ||
    !next.every((p) => current.includes(p));
  if (mismatch) {
    throw new Error("Daftar slide tidak cocok. Muat ulang halaman lalu coba lagi.");
  }
  const curCover = clampCoverIndex(row.feedCoverIndex, current.length);
  if (next.every((p, i) => p === current[i])) {
    return { feedCoverIndex: curCover };
  }
  const coverPath = current[curCover];
  const nextCover = coverPath ? Math.max(0, next.indexOf(coverPath)) : 0;

  // Compare-and-set: tolak bila daftar berubah di antara baca & tulis (tab lain / upload paralel).
  const { count } = await prisma.roomContentPlanItem.updateMany({
    where: { id: itemId, designFilePaths: { equals: current } },
    data: { designFilePaths: next, feedCoverIndex: nextCover },
  });
  if (count === 0) {
    throw new Error("Slide berubah di tempat lain. Muat ulang halaman lalu coba lagi.");
  }
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
  return { feedCoverIndex: nextCover };
}

export async function clearContentPlanCopywritingFile(roomId: string, itemId: string) {
  await assertItemRoom(roomId, itemId);
  const prev = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { copywritingFilePath: true },
  });
  await unlinkIfSafe(prev.copywritingFilePath);
  await prisma.roomContentPlanItem.update({
    where: { id: itemId },
    data: { copywritingFilePath: null },
  });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
}

export async function clearContentPlanDesignFiles(roomId: string, itemId: string) {
  await assertItemRoom(roomId, itemId);
  const prev = await prisma.roomContentPlanItem.findUniqueOrThrow({
    where: { id: itemId },
    select: { designFilePaths: true },
  });
  for (const p of prev.designFilePaths) {
    await unlinkIfSafe(p);
  }
  await prisma.roomContentPlanItem.update({
    where: { id: itemId },
    data: { designFilePaths: [], feedCoverIndex: 0 },
  });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(roomId);
}

/**
 * Tugas Kanban dari Content Planning: saat tugas **Selesai**, salin lampiran file dari
 * tugas ke baris CP dan set status sisi pekerjaan itu ke Dipublikasikan.
 *
 * - Tugas **design**: lampiran gambar/video → `designFilePaths` (urutan = urutan
 *   unggah di tugas), `statusDesign` → Dipublikasikan.
 * - Tugas **copy**: lampiran dokumen pertama (PDF/Word/teks; fallback file apa pun)
 *   → `copywritingFilePath`, `statusCopywriting` → Dipublikasikan.
 *
 * File lama di folder CP (`/uploads/room-content-plan/...`) dihapus dari disk hanya
 * bila ada file pengganti dari tugas; tugas tanpa lampiran tidak menghapus file
 * yang sudah ada di baris. Path `/uploads/tasks/...` disimpan apa adanya agar
 * file tetap bisa dibuka dari CP.
 */
export async function syncContentPlanRowFromCompletedKanbanTask(params: {
  roomId: string;
  itemId: string;
  taskId: string;
  jenisKonten: ContentPlanJenis;
  kind: ContentPlanTaskKind;
}) {
  const attachments = await prisma.taskAttachment.findMany({
    where: { taskId: params.taskId, publicPath: { not: null } },
    orderBy: { createdAt: "asc" },
    select: { publicPath: true, mimeType: true },
  });
  const fileRows = attachments.filter((a) =>
    Boolean(a.publicPath?.startsWith("/uploads/tasks/")),
  );

  if (params.kind === ContentPlanTaskKind.COPYWRITING) {
    await syncCopywritingFromCompletedTask({
      roomId: params.roomId,
      itemId: params.itemId,
      fileRows,
    });
    return;
  }

  let nextPaths: string[] = [];
  switch (params.jenisKonten) {
    case ContentPlanJenis.CAROUSEL: {
      const media = fileRows.filter(
        (a) => a.mimeType.startsWith("image/") || a.mimeType.startsWith("video/"),
      );
      nextPaths = media.map((a) => a.publicPath!).slice(0, MAX_DESIGN_SLIDES);
      break;
    }
    case ContentPlanJenis.REELS: {
      const v =
        fileRows.find((a) => a.mimeType.startsWith("video/")) ??
        fileRows.find((a) => a.mimeType.startsWith("image/"));
      nextPaths = v?.publicPath ? [v.publicPath] : [];
      break;
    }
    case ContentPlanJenis.SINGLE_FEED:
    case ContentPlanJenis.STORY: {
      const f = fileRows.find(
        (a) => a.mimeType.startsWith("image/") || a.mimeType.startsWith("video/"),
      );
      nextPaths = f?.publicPath ? [f.publicPath] : [];
      break;
    }
    default:
      nextPaths = [];
  }

  const row = await prisma.roomContentPlanItem.findUnique({
    where: { id: params.itemId },
    select: { roomId: true, designFilePaths: true },
  });
  if (!row || row.roomId !== params.roomId) return;

  const replaceFiles = nextPaths.length > 0;
  if (replaceFiles) {
    for (const p of row.designFilePaths) {
      await unlinkIfSafe(p);
    }
  }

  await prisma.roomContentPlanItem.update({
    where: { id: params.itemId },
    data: {
      ...(replaceFiles ? { designFilePaths: nextPaths } : {}),
      statusDesign: ContentPlanStatusKerja.DIPUBLIKASIKAN,
    },
  });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(params.roomId);
}

function isDocumentMime(mime: string): boolean {
  const m = mime.toLowerCase();
  return (
    m.startsWith("application/pdf") ||
    m.startsWith("text/") ||
    m.startsWith("application/msword") ||
    m.startsWith("application/vnd.openxmlformats-officedocument")
  );
}

async function syncCopywritingFromCompletedTask(params: {
  roomId: string;
  itemId: string;
  fileRows: { publicPath: string | null; mimeType: string }[];
}) {
  const picked =
    params.fileRows.find((a) => isDocumentMime(a.mimeType)) ?? params.fileRows[0];
  const nextPath = picked?.publicPath ?? null;

  const row = await prisma.roomContentPlanItem.findUnique({
    where: { id: params.itemId },
    select: { roomId: true, copywritingFilePath: true },
  });
  if (!row || row.roomId !== params.roomId) return;

  if (nextPath) {
    await unlinkIfSafe(row.copywritingFilePath);
  }

  await prisma.roomContentPlanItem.update({
    where: { id: params.itemId },
    data: {
      ...(nextPath ? { copywritingFilePath: nextPath } : {}),
      statusCopywriting: ContentPlanStatusKerja.DIPUBLIKASIKAN,
    },
  });
  revalidateTasksAndRoomHub();
  revalidateContentPlan(params.roomId);
}
