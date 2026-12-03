import NextAuth from "next-auth";
import { UserRole } from "@/lib/user-role";
import { authConfig } from "@/auth.config";
import {
  isAdministratorAppRoute,
  isCeoAppRoute,
  isChangelogRoute,
  isFinanceAppRoute,
  isLabPathname,
  isLogisticsAppRoute,
  isMarketAnalystAppRoute,
  isPersonalRoute,
  isProfileRoute,
  isStudioWorkspaceRoute,
} from "@/lib/routes";
import { isMarketAnalyst, isStudioOrProjectManager } from "@/lib/roles";
import { NextResponse } from "next/server";

// Instance NextAuth ringan khusus proxy: cukup verifikasi JWT, tanpa
// provider Credentials (yang menyeret Prisma + bcrypt ke bundle proxy).
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isLoggedIn = !!req.auth;
  const role = req.auth?.user?.role as UserRole | undefined;

  /**
   * `/login` selalu dilewatkan. Memulangkan user yang sudah login ke beranda
   * dikerjakan halaman login sendiri (`src/app/login/page.tsx`) dengan sesi
   * yang sudah dicek ke database.
   *
   * Proxy hanya memegang JWT: cookie akun yang dinonaktifkan/dihapus masih
   * terlihat "login" di sini, padahal layout sudah menolaknya dan melempar ke
   * `/login`. Kalau proxy ikut me-redirect dari `/login`, hasilnya redirect
   * loop tanpa akhir.
   */
  if (pathname.startsWith("/login")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/shared/documents/")) {
    return NextResponse.next();
  }

  if (!isLoggedIn) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  if (
    isProfileRoute(pathname) ||
    isChangelogRoute(pathname) ||
    isPersonalRoute(pathname)
  ) {
    return NextResponse.next();
  }

  /**
   * Dominatus Lab dilewatkan untuk semua peran yang sudah login — otorisasinya
   * bukan urusan proxy.
   *
   * Akses Lab kini per-kapabilitas dan bisa diberikan ke siapa saja (lihat
   * `src/lib/lab-access.ts`), sementara proxy cuma memegang JWT berumur 7 hari
   * yang tidak bisa dipaksa refresh oleh admin. Menggate di sini berarti
   * pencabutan akses tertunda sampai token kedaluwarsa — persis yang
   * diperingatkan dokumentasi Next: proxy untuk "optimistic check", bukan
   * otorisasi. Yang menolak adalah layout & guard server tiap modul, dan
   * keputusannya berlaku di navigasi berikutnya.
   */
  if (isLabPathname(pathname)) {
    return NextResponse.next();
  }

  if (role === UserRole.CEO) {
    if (!isCeoAppRoute(pathname)) {
      return NextResponse.redirect(new URL("/", req.nextUrl));
    }
  }

  if (role === UserRole.ADMINISTRATOR) {
    if (
      pathname === "/" ||
      pathname === "/rooms" ||
      pathname.startsWith("/rooms/")
    ) {
      return NextResponse.redirect(new URL("/home", req.nextUrl));
    }
    if (!isAdministratorAppRoute(pathname)) {
      return NextResponse.redirect(new URL("/home", req.nextUrl));
    }
    return NextResponse.next();
  }

  if (role === UserRole.LOGISTICS) {
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/inventory", req.nextUrl));
    }
    if (!isLogisticsAppRoute(pathname)) {
      return NextResponse.redirect(new URL("/inventory", req.nextUrl));
    }
    return NextResponse.next();
  }

  if (role === UserRole.FINANCE) {
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/finance", req.nextUrl));
    }
    if (!isFinanceAppRoute(pathname)) {
      return NextResponse.redirect(new URL("/finance", req.nextUrl));
    }
  }

  if (isMarketAnalyst(role)) {
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/dominatus-lab", req.nextUrl));
    }
    if (!isMarketAnalystAppRoute(pathname)) {
      return NextResponse.redirect(new URL("/dominatus-lab", req.nextUrl));
    }
    return NextResponse.next();
  }

  if (isStudioOrProjectManager(role)) {
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/home", req.nextUrl));
    }
    if (!isStudioWorkspaceRoute(pathname)) {
      return NextResponse.redirect(new URL("/home", req.nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  /**
   * `uploads/` diserahkan ke route handler (bukan file statis build-time).
   * `models/` = bobot model face-api di /public (sebagian file tanpa
   * ekstensi, mis. `tiny_face_detector_model-shard1`) — harus dilewati
   * middleware agar tidak terkena redirect auth saat dimuat browser.
   */
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|uploads/|models/|.*\\..*).*)",
  ],
};
