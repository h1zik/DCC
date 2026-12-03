import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { isSessionStillValid } from "./user-access-state";

const active = { deactivatedAt: null, sessionVersion: 0 };

describe("isSessionStillValid", () => {
  it("menerima akun aktif dengan versi sesi yang cocok", () => {
    expect(isSessionStillValid(active, 0)).toBe(true);
    expect(isSessionStillValid({ deactivatedAt: null, sessionVersion: 3 }, 3)).toBe(
      true,
    );
  });

  it("menolak bila baris user sudah tidak ada (akun dihapus)", () => {
    expect(isSessionStillValid(null, 0)).toBe(false);
    expect(isSessionStillValid(undefined, 0)).toBe(false);
  });

  it("menolak akun yang dinonaktifkan walau versi sesinya cocok", () => {
    expect(
      isSessionStillValid({ deactivatedAt: new Date(), sessionVersion: 1 }, 1),
    ).toBe(false);
  });

  it("menolak token dengan versi sesi lama", () => {
    expect(isSessionStillValid({ deactivatedAt: null, sessionVersion: 1 }, 0)).toBe(
      false,
    );
  });

  it("menolak token lama setelah akun diaktifkan kembali", () => {
    // Nonaktifkan menaikkan versi 0 → 1; aktifkan kembali tidak menurunkannya.
    const reactivated = { deactivatedAt: null, sessionVersion: 1 };
    expect(isSessionStillValid(reactivated, 0)).toBe(false);
    expect(isSessionStillValid(reactivated, undefined)).toBe(false);
  });

  it("menganggap token tanpa versi (dibuat sebelum fitur ini) sebagai versi 0", () => {
    expect(isSessionStillValid(active, undefined)).toBe(true);
  });

  it("tidak tertipu versi bertipe salah", () => {
    expect(isSessionStillValid({ deactivatedAt: null, sessionVersion: 1 }, "1")).toBe(
      false,
    );
  });
});
