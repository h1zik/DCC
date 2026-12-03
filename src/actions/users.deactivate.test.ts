import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn((args: unknown) => args) },
    pushSubscription: { deleteMany: vi.fn((args: unknown) => args) },
    $transaction: vi.fn(async (ops: unknown[]) => ops),
  },
  session: {
    value: { user: { id: "admin1", email: "admin@x.id", role: "ADMINISTRATOR" } } as {
      user: { id: string; email: string; role: string };
    } | null,
  },
  removeUserFromVoiceRooms: vi.fn(async () => 0),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn(async () => mocks.session.value) }));
vi.mock("@/lib/custom-roles", () => ({ ensureCustomRolesSeeded: vi.fn() }));
vi.mock("@/lib/voice-server", () => ({
  removeUserFromVoiceRooms: mocks.removeUserFromVoiceRooms,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("bcryptjs", () => ({ default: { hash: vi.fn(async () => "hash") } }));

import {
  deactivateUserByCeo,
  reactivateUserByCeo,
  resetUserPasswordByCeo,
} from "./users";

const activeTarget = {
  id: "u2",
  email: "staf@x.id",
  role: "LOGISTICS",
  deactivatedAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.session.value = {
    user: { id: "admin1", email: "admin@x.id", role: "ADMINISTRATOR" },
  };
  mocks.prisma.user.findUnique.mockResolvedValue(activeTarget);
  mocks.removeUserFromVoiceRooms.mockResolvedValue(0);
});

describe("deactivateUserByCeo", () => {
  it("menonaktifkan akun, mencabut sesi, dan menghapus langganan push dalam satu transaksi", async () => {
    await deactivateUserByCeo({ userId: "u2" });

    expect(mocks.prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({
      where: { id: "u2" },
      data: {
        deactivatedAt: expect.any(Date),
        deactivatedById: "admin1",
        sessionVersion: { increment: 1 },
      },
    });
    expect(mocks.prisma.pushSubscription.deleteMany).toHaveBeenCalledWith({
      where: { userId: "u2" },
    });
    expect(mocks.removeUserFromVoiceRooms).toHaveBeenCalledWith("u2");
  });

  it("menolak pemanggil yang bukan CEO/Administrator", async () => {
    mocks.session.value = {
      user: { id: "u9", email: "staf2@x.id", role: "LOGISTICS" },
    };
    await expect(deactivateUserByCeo({ userId: "u2" })).rejects.toThrow();
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("menolak pemanggil tanpa sesi", async () => {
    mocks.session.value = null;
    await expect(deactivateUserByCeo({ userId: "u2" })).rejects.toThrow();
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("menolak menonaktifkan akun sendiri", async () => {
    await expect(deactivateUserByCeo({ userId: "admin1" })).rejects.toThrow(
      /akun Anda sendiri/,
    );
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("menolak menonaktifkan akun CEO", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ ...activeTarget, role: "CEO" });
    await expect(deactivateUserByCeo({ userId: "u2" })).rejects.toThrow(/CEO/);
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("tidak menaikkan versi sesi lagi bila akun sudah nonaktif", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      ...activeTarget,
      deactivatedAt: new Date(),
    });
    await deactivateUserByCeo({ userId: "u2" });
    expect(mocks.prisma.$transaction).not.toHaveBeenCalled();
  });

  it("tetap berhasil walau LiveKit gagal dihubungi", async () => {
    mocks.removeUserFromVoiceRooms.mockRejectedValue(new Error("livekit down"));
    await expect(deactivateUserByCeo({ userId: "u2" })).resolves.toBeUndefined();
    expect(mocks.prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});

describe("reactivateUserByCeo", () => {
  it("mengaktifkan kembali tanpa menurunkan versi sesi", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      ...activeTarget,
      deactivatedAt: new Date(),
    });
    await reactivateUserByCeo({ userId: "u2" });
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({
      where: { id: "u2" },
      data: { deactivatedAt: null, deactivatedById: null },
    });
  });

  it("menolak pemanggil yang bukan CEO/Administrator", async () => {
    mocks.session.value = {
      user: { id: "u9", email: "staf2@x.id", role: "LOGISTICS" },
    };
    await expect(reactivateUserByCeo({ userId: "u2" })).rejects.toThrow();
    expect(mocks.prisma.user.update).not.toHaveBeenCalled();
  });
});

describe("resetUserPasswordByCeo", () => {
  it("memutus sesi lama akun yang kata sandinya direset", async () => {
    await resetUserPasswordByCeo({ userId: "u2", password: "rahasia-baru" });
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({
      where: { id: "u2" },
      data: { passwordHash: "hash", sessionVersion: { increment: 1 } },
    });
  });

  it("tidak me-logout admin yang mereset kata sandinya sendiri", async () => {
    await resetUserPasswordByCeo({ userId: "admin1", password: "rahasia-baru" });
    expect(mocks.prisma.user.update).toHaveBeenCalledWith({
      where: { id: "admin1" },
      data: { passwordHash: "hash" },
    });
  });
});
