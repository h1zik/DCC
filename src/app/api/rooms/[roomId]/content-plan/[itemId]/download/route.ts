import { createReadStream } from "node:fs";
import { access, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { Zip, ZipPassThrough } from "fflate";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTasksRoomHubSession } from "@/lib/auth-helpers";
import { assertRoomMember } from "@/lib/room-access";
import {
  listContentPlanStoredFilePaths,
  sanitizeContentPlanDownloadLabel,
  zipEntryNameForContentPlanFile,
} from "@/lib/content-plan-files";
import { absolutePathFromStoredPublicPath } from "@/lib/upload-storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Ctx = { params: Promise<{ roomId: string; itemId: string }> };

function attachmentDisposition(filename: string): string {
  return `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function guessContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".zip": "application/zip",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".m4v": "video/x-m4v",
    ".doc": "application/msword",
    ".docx":
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };
  return map[ext] ?? "application/octet-stream";
}

/** fflate tidak menulis ZIP64, jadi arsip harus tetap di bawah 4 GB. */
const MAX_ZIP_TOTAL_BYTES = 3.9 * 1024 * 1024 * 1024;

/**
 * Zip streaming tanpa kompresi ulang (gambar/video sudah terkompresi). File
 * dibaca per chunk dari disk supaya carousel berisi banyak video tidak memuat
 * semuanya ke memori sekaligus.
 */
async function* streamZip(
  entries: { abs: string; zipName: string }[],
): AsyncGenerator<Uint8Array> {
  const pending: Uint8Array[] = [];
  const failures: Error[] = [];
  const zip = new Zip((err, chunk) => {
    if (err) failures.push(err);
    else pending.push(chunk);
  });
  for (const entry of entries) {
    const file = new ZipPassThrough(entry.zipName);
    zip.add(file);
    for await (const chunk of createReadStream(entry.abs)) {
      file.push(chunk as Buffer);
      if (failures.length > 0) throw failures[0];
      yield* pending.splice(0);
    }
    file.push(new Uint8Array(0), true);
    if (failures.length > 0) throw failures[0];
    yield* pending.splice(0);
  }
  zip.end();
  if (failures.length > 0) throw failures[0];
  yield* pending.splice(0);
}

async function fileExists(absPath: string): Promise<boolean> {
  try {
    await access(absPath);
    const st = await stat(absPath);
    return st.isFile();
  } catch {
    return false;
  }
}

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const session = await requireTasksRoomHubSession();
    const { roomId, itemId } = await params;
    await assertRoomMember(roomId, session.user.id);

    const row = await prisma.roomContentPlanItem.findUnique({
      where: { id: itemId },
      select: {
        roomId: true,
        konten: true,
        copywritingFilePath: true,
        designFilePaths: true,
      },
    });
    if (!row || row.roomId !== roomId) {
      return new NextResponse("Baris tidak ditemukan.", { status: 404 });
    }

    const publicPaths = listContentPlanStoredFilePaths(row);
    if (publicPaths.length === 0) {
      return new NextResponse("Tidak ada file untuk diunduh.", { status: 404 });
    }

    const label = sanitizeContentPlanDownloadLabel(row.konten, itemId);
    const resolved: { abs: string; zipName: string }[] = [];
    let designIdx = 0;
    for (const publicPath of publicPaths) {
      const abs = absolutePathFromStoredPublicPath(publicPath);
      if (!abs || !(await fileExists(abs))) continue;
      const isCopy = publicPath === row.copywritingFilePath?.trim();
      resolved.push({
        abs,
        zipName: isCopy
          ? zipEntryNameForContentPlanFile(publicPath, "copywriting")
          : zipEntryNameForContentPlanFile(publicPath, "design", designIdx++),
      });
    }

    if (resolved.length === 0) {
      return new NextResponse("File fisik tidak ditemukan.", { status: 410 });
    }

    if (resolved.length === 1) {
      const { abs } = resolved[0]!;
      const filename = path.basename(abs);
      const st = await stat(abs);
      const stream = createReadStream(abs);
      const webStream = Readable.toWeb(stream) as unknown as ReadableStream;
      return new NextResponse(webStream, {
        status: 200,
        headers: {
          "Content-Type": guessContentType(abs),
          "Content-Length": String(st.size),
          "Content-Disposition": attachmentDisposition(filename),
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const zipFilename = `${label}.zip`;
    let totalBytes = 0;
    for (const entry of resolved) {
      totalBytes += (await stat(entry.abs)).size;
    }
    if (totalBytes > MAX_ZIP_TOTAL_BYTES) {
      return new NextResponse(
        "Total file terlalu besar untuk dijadikan satu zip. Unduh slide satu per satu.",
        { status: 413 },
      );
    }

    const zipStream = Readable.toWeb(
      Readable.from(streamZip(resolved), { objectMode: false }),
    ) as unknown as ReadableStream;

    return new NextResponse(zipStream, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": attachmentDisposition(zipFilename),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Gagal mengunduh.";
    const status = message.includes("Unauthorized") || message.includes("autentikasi")
      ? 401
      : message.includes("anggota")
        ? 403
        : 500;
    return new NextResponse(message, { status });
  }
}
