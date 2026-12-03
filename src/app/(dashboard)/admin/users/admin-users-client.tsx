"use client";
import { actionErrorMessage } from "@/lib/action-error-message";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRole } from "@prisma/client";
import { toast } from "sonner";
import {
  deactivateUserByCeo,
  deleteUserByCeo,
  reactivateUserByCeo,
  resetUserPasswordByCeo,
  updateUserDetailsByCeo,
} from "@/actions/users";
import { updateUserRoleByCeo } from "@/actions/user-roles";
import { setUserModeGrants } from "@/actions/account-modes";
import { effectiveRoleLabel, enumRoleLabel } from "@/lib/role-labels";
import { tierTone } from "@/lib/role-tier-tone";
import { hub } from "@/components/brand-hub/brand-hub-primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SelectItemDef } from "@/lib/select-option-items";
import {
  FlaskConical,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import type { EmploymentType } from "@prisma/client";
import {
  UserLabAccessDialog,
  type UserCapabilityOverride,
  type UserLabAccessTarget,
} from "./user-lab-access-dialog";
import { cn } from "@/lib/utils";

export type UserAdminRow = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: UserRole;
  employmentType: EmploymentType;
  createdAt: Date;
  /** Terisi = akun dinonaktifkan (tidak bisa login, semua sesi ditolak). */
  deactivatedAt: Date | null;
  /** Jumlah link publik dokumen/folder buatan akun ini — ikut mati saat nonaktif. */
  publicLinkCount: number;
  customRoleId: string | null;
  customRole: { id: string; name: string; isProtected: boolean } | null;
  /**
   * Peran utama — terisi HANYA selagi akun sedang berada di mode lain (saat itu
   * `role`/`customRole` berisi mode yang aktif). Null = peran aktif adalah
   * peran utamanya.
   */
  primaryRole: {
    id: string;
    name: string;
    isProtected: boolean;
    permissionTier: UserRole;
  } | null;
  /** Mode tambahan yang boleh dimasuki akun ini. */
  modeRoles: { id: string; name: string; permissionTier: UserRole }[];
  online: boolean;
  lastSeenLabel: string;
  /** Kapabilitas Lab yang datang dari peran — basis sebelum override. */
  inheritedCapabilities: string[];
  /** Pengecualian khusus orang ini (ALLOW/DENY). */
  capabilityOverrides: UserCapabilityOverride[];
};

export type CustomRoleOption = {
  id: string;
  name: string;
  permissionTier: UserRole;
  isProtected: boolean;
};

function personLabel(u: { name: string | null; email: string }): string {
  return u.name?.trim() || u.email;
}

function deactivatedLabel(at: Date): string {
  return `Dinonaktifkan ${new Date(at).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })}`;
}

function initialsOf(label: string): string {
  const parts = label.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

function UserAvatar({
  user,
  size = 36,
  showOnline = true,
}: {
  user: Pick<UserAdminRow, "name" | "email" | "image" | "online">;
  size?: number;
  showOnline?: boolean;
}) {
  const label = personLabel(user);
  return (
    <div className="relative shrink-0" title={label}>
      {user.image ? (
        <Image
          src={user.image}
          alt={label}
          width={size}
          height={size}
          unoptimized
          className="rounded-full border border-border object-cover"
          style={{ width: size, height: size }}
        />
      ) : (
        <div
          className="bg-muted text-muted-foreground flex items-center justify-center rounded-full border border-border text-[11px] font-semibold"
          style={{ width: size, height: size }}
          aria-hidden
        >
          {initialsOf(label)}
        </div>
      )}
      {showOnline && user.online ? (
        <span
          className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-background bg-emerald-500"
          title="Online sekarang"
        />
      ) : null}
    </div>
  );
}

/** Id peran utama: `primaryRole` bila sedang di mode lain, selain itu peran aktif. */
function primaryRoleIdOf(u: UserAdminRow): string | null {
  return u.primaryRole?.id ?? u.customRoleId;
}

/** Label peran UTAMA — dipakai tabel & filter agar tidak ikut berubah saat pindah mode. */
function primaryRoleLabel(u: UserAdminRow): string {
  return u.primaryRole?.name ?? effectiveRoleLabel(u);
}

function RoleBadge({ user }: { user: UserAdminRow }) {
  const tier = user.primaryRole?.permissionTier ?? user.role;
  const tone = tierTone(tier);
  const label = primaryRoleLabel(user);
  const locked =
    user.role === UserRole.CEO ||
    (user.primaryRole ?? user.customRole)?.isProtected;
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        tone.chip,
      )}
      title={`Tier permission: ${enumRoleLabel(tier)}`}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", tone.dot)} aria-hidden />
      <span className="truncate">{label}</span>
      {locked ? <Lock className="size-2.5 shrink-0" aria-hidden /> : null}
    </span>
  );
}

/** Peran utama + chip mode tambahan + penanda mode yang sedang dipakai. */
function RoleCell({ user }: { user: UserAdminRow }) {
  const activeModeName = user.primaryRole ? effectiveRoleLabel(user) : null;
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <div className="flex max-w-full flex-wrap items-center gap-1">
        <RoleBadge user={user} />
        {user.modeRoles.map((m) => (
          <span
            key={m.id}
            className="text-muted-foreground inline-flex max-w-full items-center gap-1 rounded-full border border-dashed border-border px-1.5 py-0.5 text-[10px] font-medium"
            title={`Mode tambahan: ${m.name} (tier ${enumRoleLabel(m.permissionTier)})`}
          >
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                tierTone(m.permissionTier).dot,
              )}
              aria-hidden
            />
            <span className="truncate">{m.name}</span>
          </span>
        ))}
      </div>
      {activeModeName ? (
        <span className="text-muted-foreground text-[10px]">
          Sedang di mode{" "}
          <span className="text-foreground font-medium">{activeModeName}</span>
        </span>
      ) : null}
    </div>
  );
}

export function AdminUsersClient({
  users,
  roles,
  currentUserId,
}: {
  users: UserAdminRow[];
  roles: CustomRoleOption[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [employmentFilter, setEmploymentFilter] = useState<
    "all" | EmploymentType
  >("all");
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<UserAdminRow | null>(null);
  const [draftEmail, setDraftEmail] = useState("");
  const [draftName, setDraftName] = useState("");
  const [draftCustomRoleId, setDraftCustomRoleId] = useState<string>("");
  const [draftModeIds, setDraftModeIds] = useState<string[]>([]);
  const [draftEmployment, setDraftEmployment] =
    useState<EmploymentType>("EMPLOYEE");
  const [draftPassword, setDraftPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [deletePendingId, setDeletePendingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  /** Akun yang sedang dikonfirmasi untuk dinonaktifkan / diaktifkan kembali. */
  const [statusTarget, setStatusTarget] = useState<UserAdminRow | null>(null);
  const [statusPending, setStatusPending] = useState(false);
  const [labAccessTarget, setLabAccessTarget] =
    useState<UserLabAccessTarget | null>(null);

  const roleSelectItems = useMemo((): SelectItemDef[] => {
    return roles.map((r) => ({
      value: r.id,
      label: r.name,
    }));
  }, [roles]);

  const fallbackRoleId = useMemo(() => {
    return roles.find((r) => r.permissionTier === UserRole.LOGISTICS)?.id ?? roles[0]?.id ?? "";
  }, [roles]);

  /** Chip filter per peran (label efektif) berikut jumlah penggunanya. */
  const roleChips = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of users) {
      const label = primaryRoleLabel(u);
      map.set(label, (map.get(label) ?? 0) + 1);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "id"))
      .map(([label, count]) => ({ label, count }));
  }, [users]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && primaryRoleLabel(u) !== roleFilter) {
        return false;
      }
      if (employmentFilter !== "all" && u.employmentType !== employmentFilter) {
        return false;
      }
      if (statusFilter === "active" && u.deactivatedAt) return false;
      if (statusFilter === "inactive" && !u.deactivatedAt) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter, employmentFilter, statusFilter]);

  function openEdit(row: UserAdminRow) {
    setEditing(row);
    setDraftEmail(row.email);
    setDraftName(row.name ?? "");
    setDraftCustomRoleId(primaryRoleIdOf(row) ?? fallbackRoleId);
    setDraftModeIds(row.modeRoles.map((m) => m.id));
    setDraftEmployment(row.employmentType);
    setDraftPassword("");
    setEditOpen(true);
  }

  function closeEdit() {
    setEditOpen(false);
    setEditing(null);
    setDraftPassword("");
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const pwd = draftPassword.trim();
    if (pwd && pwd.length < 8) {
      toast.error("Kata sandi baru minimal 8 karakter, atau kosongkan untuk tidak mengubah.");
      return;
    }
    setPending(true);
    try {
      await updateUserDetailsByCeo({
        userId: editing.id,
        email: draftEmail,
        name: draftName,
        employmentType: draftEmployment,
      });

      if (
        editing.role !== UserRole.CEO &&
        draftCustomRoleId &&
        draftCustomRoleId !== primaryRoleIdOf(editing)
      ) {
        await updateUserRoleByCeo({
          userId: editing.id,
          customRoleId: draftCustomRoleId,
        });
      }

      // Mode tambahan — peran utama tidak pernah ikut dihitung sebagai mode.
      if (canEditModes(editing)) {
        const nextModes = draftModeIds.filter((id) => id !== draftCustomRoleId);
        const prevModes = editing.modeRoles.map((m) => m.id);
        const changed =
          nextModes.length !== prevModes.length ||
          nextModes.some((id) => !prevModes.includes(id));
        if (changed) {
          await setUserModeGrants({
            userId: editing.id,
            customRoleIds: nextModes,
          });
        }
      }

      if (pwd) {
        await resetUserPasswordByCeo({ userId: editing.id, password: pwd });
      }

      toast.success("Pengguna diperbarui.");
      closeEdit();
      router.refresh();
    } catch (err) {
      toast.error(actionErrorMessage(err, "Gagal menyimpan."));
    } finally {
      setPending(false);
    }
  }

  /** Mode tambahan tidak bisa diatur untuk akun sendiri maupun akun CEO. */
  function canEditModes(row: UserAdminRow): boolean {
    return row.id !== currentUserId && row.role !== UserRole.CEO;
  }

  /** Peran yang boleh jadi mode tambahan: non-Admin, selain peran utama terpilih. */
  const modeOptions = roles.filter(
    (r) =>
      r.permissionTier !== UserRole.ADMINISTRATOR &&
      r.permissionTier !== UserRole.CEO &&
      r.id !== draftCustomRoleId,
  );

  function toggleDraftMode(id: string, checked: boolean) {
    setDraftModeIds((prev) =>
      checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id),
    );
  }

  async function onDelete(row: UserAdminRow) {
    if (row.id === currentUserId) return;
    if (row.role === UserRole.CEO) return;
    if (!confirm(`Hapus pengguna ${row.email}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    setDeletePendingId(row.id);
    try {
      await deleteUserByCeo({ userId: row.id });
      toast.success("Pengguna dihapus.");
      router.refresh();
    } catch (err) {
      toast.error(actionErrorMessage(err, "Gagal menghapus."));
    } finally {
      setDeletePendingId(null);
    }
  }

  async function onConfirmStatusChange() {
    const row = statusTarget;
    if (!row) return;
    setStatusPending(true);
    try {
      if (row.deactivatedAt) {
        await reactivateUserByCeo({ userId: row.id });
        toast.success("Akun diaktifkan kembali.");
      } else {
        await deactivateUserByCeo({ userId: row.id });
        toast.success("Akun dinonaktifkan. Semua sesinya sudah diputus.");
      }
      setStatusTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(actionErrorMessage(err, "Gagal mengubah status akun."));
    } finally {
      setStatusPending(false);
    }
  }

  function openLabAccess(u: UserAdminRow) {
    setLabAccessTarget({
      id: u.id,
      label: personLabel(u),
      roleLabel: effectiveRoleLabel(u),
      inherited: u.inheritedCapabilities,
      overrides: u.capabilityOverrides,
    });
  }

  function rowActions(u: UserAdminRow) {
    const selfOrCeo = u.id === currentUserId || u.role === UserRole.CEO;
    return (
      <div className="flex shrink-0 items-center justify-end gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="relative size-8"
          disabled={selfOrCeo}
          aria-label={`Atur akses Dominatus Lab untuk ${u.email}`}
          title={
            u.id === currentUserId
              ? "Tidak bisa mengubah akses akun sendiri"
              : u.role === UserRole.CEO
                ? "Akses akun CEO tidak dapat diubah"
                : "Akses Dominatus Lab"
          }
          onClick={() => openLabAccess(u)}
        >
          <FlaskConical className="size-3.5" />
          {u.capabilityOverrides.length > 0 ? (
            <span
              className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary"
              aria-label={`${u.capabilityOverrides.length} pengecualian akses`}
            />
          ) : null}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-8"
          aria-label={`Edit ${u.email}`}
          title="Edit pengguna"
          onClick={() => openEdit(u)}
        >
          <Pencil className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className={cn(
            "size-8",
            u.deactivatedAt
              ? "text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
              : "text-amber-700 hover:bg-amber-500/10 dark:text-amber-300",
            "disabled:text-muted-foreground disabled:hover:bg-transparent",
          )}
          disabled={selfOrCeo}
          aria-label={
            u.deactivatedAt
              ? `Aktifkan kembali ${u.email}`
              : `Nonaktifkan ${u.email}`
          }
          title={
            u.id === currentUserId
              ? "Tidak bisa menonaktifkan akun sendiri"
              : u.role === UserRole.CEO
                ? "Akun CEO tidak dapat dinonaktifkan"
                : u.deactivatedAt
                  ? "Aktifkan kembali akun"
                  : "Nonaktifkan akun"
          }
          onClick={() => setStatusTarget(u)}
        >
          {u.deactivatedAt ? (
            <UserCheck className="size-3.5" />
          ) : (
            <UserX className="size-3.5" />
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-destructive hover:bg-destructive/10 size-8 disabled:text-muted-foreground disabled:hover:bg-transparent"
          disabled={
            u.id === currentUserId ||
            u.role === UserRole.CEO ||
            deletePendingId === u.id
          }
          aria-label={`Hapus ${u.email}`}
          title={
            u.id === currentUserId
              ? "Tidak bisa menghapus akun sendiri"
              : u.role === UserRole.CEO
                ? "Akun CEO tidak dapat dihapus"
                : "Hapus pengguna"
          }
          onClick={() => void onDelete(u)}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    );
  }

  function identityCell(u: UserAdminRow) {
    return (
      <div
        className={cn(
          "flex min-w-0 items-center gap-3",
          u.deactivatedAt && "opacity-60",
        )}
      >
        <UserAvatar user={u} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/profile/${u.id}`}
              className="truncate text-sm font-medium text-foreground underline-offset-4 hover:underline"
            >
              {u.name?.trim() || "Tanpa nama"}
            </Link>
            {u.id === currentUserId ? (
              <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">
                Kamu
              </span>
            ) : null}
            {u.employmentType === "FREELANCE" ? (
              <span className="shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                Freelance
              </span>
            ) : null}
            {u.deactivatedAt ? (
              <span className="shrink-0 rounded-full border border-border bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
                Nonaktif
              </span>
            ) : null}
          </div>
          <p className="text-muted-foreground truncate font-mono text-xs">
            {u.email}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar: cari, filter peran, tambah pengguna */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau email…"
              className="pl-9"
              aria-label="Cari pengguna"
            />
          </div>
          <Link
            href="/admin/users/new"
            className={cn(buttonVariants({ size: "sm" }), "inline-flex shrink-0 gap-2")}
          >
            <Plus className="size-4" />
            Tambah pengguna
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRoleFilter("all")}
            aria-pressed={roleFilter === "all"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              roleFilter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            Semua
            <span className="tabular-nums opacity-70">{users.length}</span>
          </button>
          {roleChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() =>
                setRoleFilter((prev) => (prev === chip.label ? "all" : chip.label))
              }
              aria-pressed={roleFilter === chip.label}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                roleFilter === chip.label
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {chip.label}
              <span className="tabular-nums opacity-70">{chip.count}</span>
            </button>
          ))}
          <span
            className="bg-border mx-1 hidden h-4 w-px self-center sm:block"
            aria-hidden
          />
          {(
            [
              ["EMPLOYEE", "Employee"],
              ["FREELANCE", "Freelance"],
            ] as const
          ).map(([value, label]) => {
            const count = users.filter(
              (u) => u.employmentType === value,
            ).length;
            return (
              <button
                key={value}
                type="button"
                onClick={() =>
                  setEmploymentFilter((prev) => (prev === value ? "all" : value))
                }
                aria-pressed={employmentFilter === value}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  employmentFilter === value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {label}
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
          <span
            className="bg-border mx-1 hidden h-4 w-px self-center sm:block"
            aria-hidden
          />
          {(
            [
              ["active", "Aktif"],
              ["inactive", "Nonaktif"],
            ] as const
          ).map(([value, label]) => {
            const count = users.filter((u) =>
              value === "inactive" ? !!u.deactivatedAt : !u.deactivatedAt,
            ).length;
            return (
              <button
                key={value}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === value ? "all" : value))
                }
                aria-pressed={statusFilter === value}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  statusFilter === value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {label}
                <span className="tabular-nums opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
        <p className="text-muted-foreground text-xs">
          Untuk membuat peran baru, buka{" "}
          <Link
            href="/admin/roles"
            className="text-foreground underline-offset-4 hover:underline"
          >
            Peran (role)
          </Link>
          .
        </p>
      </div>

      {users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Belum ada pengguna"
          description="Tambahkan akun internal pertama untuk tim kamu."
          action={
            <Link href="/admin/users/new" className={cn(buttonVariants({ size: "sm" }))}>
              <Plus className="size-4" />
              Tambah pengguna
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Tidak ada pengguna yang cocok"
          description="Coba ubah kata kunci atau filter peran."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setQuery("");
                setRoleFilter("all");
                setEmploymentFilter("all");
                setStatusFilter("all");
              }}
            >
              <X className="size-4" />
              Bersihkan filter
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile: kartu per pengguna */}
          <div className={cn("space-y-3 md:hidden", hub.entrance)}>
            {filtered.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl border border-border/60 bg-card p-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  {identityCell(u)}
                  {rowActions(u)}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-border/50 pt-2.5">
                  <RoleCell user={u} />
                  <span className="text-muted-foreground text-xs">
                    {u.deactivatedAt ? (
                      deactivatedLabel(u.deactivatedAt)
                    ) : u.online ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300">
                        <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                        Online
                      </span>
                    ) : (
                      u.lastSeenLabel
                    )}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    Terdaftar{" "}
                    {new Date(u.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: tabel */}
          <div
            className={cn(
              "hidden overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm md:block",
              hub.entrance,
            )}
          >
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40 text-left text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <th className="px-4 py-3">Pengguna</th>
                  <th className="px-4 py-3">Peran</th>
                  <th className="px-4 py-3">Aktivitas</th>
                  <th className="px-4 py-3">Terdaftar</th>
                  <th className="w-[176px] px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-border/40 transition-colors last:border-0 hover:bg-muted/30"
                  >
                    <td className="px-4 py-3">{identityCell(u)}</td>
                    <td className="px-4 py-3">
                      <RoleCell user={u} />
                    </td>
                    <td className="px-4 py-3">
                      {u.deactivatedAt ? (
                        <span className="text-muted-foreground text-xs">
                          {deactivatedLabel(u.deactivatedAt)}
                        </span>
                      ) : u.online ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                          Online sekarang
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">
                          {u.lastSeenLabel}
                        </span>
                      )}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {new Date(u.createdAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">{rowActions(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {query.trim() ||
          roleFilter !== "all" ||
          employmentFilter !== "all" ||
          statusFilter !== "all" ? (
            <p className="text-muted-foreground -mt-1 text-xs">
              Menampilkan{" "}
              <span className="text-foreground font-medium tabular-nums">
                {filtered.length}
              </span>{" "}
              dari {users.length} pengguna
            </p>
          ) : null}
        </>
      )}

      <Dialog open={editOpen} onOpenChange={(o) => !o && closeEdit()}>
        <DialogContent className="max-w-md" showCloseButton>
          <form onSubmit={onSaveEdit}>
            <DialogHeader>
              <DialogTitle>Edit pengguna</DialogTitle>
              <DialogDescription>
                {editing?.role === UserRole.CEO
                  ? "Peran CEO tidak dapat diubah. Anda dapat memperbarui nama, email, dan kata sandi."
                  : "Ubah data, peran, atau setel kata sandi baru (opsional)."}
              </DialogDescription>
            </DialogHeader>
            {editing ? (
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-border/40 bg-muted/20 p-3">
                <UserAvatar user={editing} size={40} showOnline={false} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {personLabel(editing)}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <RoleBadge user={editing} />
                  </div>
                </div>
              </div>
            ) : null}
            <div className="grid gap-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="eu-email">Email</Label>
                <Input
                  id="eu-email"
                  type="email"
                  required
                  value={draftEmail}
                  onChange={(e) => setDraftEmail(e.target.value)}
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eu-name">Nama tampilan</Label>
                <Input
                  id="eu-name"
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={120}
                  placeholder="Opsional"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eu-role">Peran</Label>
                {editing?.role === UserRole.CEO ? (
                  <Input value={enumRoleLabel(UserRole.CEO)} disabled />
                ) : (
                  <Select
                    value={draftCustomRoleId}
                    items={roleSelectItems}
                    onValueChange={(v) => v && setDraftCustomRoleId(v)}
                  >
                    <SelectTrigger id="eu-role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              {editing && canEditModes(editing) ? (
                <div className="space-y-2">
                  <Label>Mode tambahan</Label>
                  {modeOptions.length === 0 ? (
                    <p className="text-muted-foreground text-[11px]">
                      Belum ada peran lain yang bisa dijadikan mode.
                    </p>
                  ) : (
                    <div className="max-h-40 space-y-0.5 overflow-y-auto rounded-lg border border-border p-1.5">
                      {modeOptions.map((r) => (
                        <label
                          key={r.id}
                          className="hover:bg-muted/50 flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm"
                        >
                          <Checkbox
                            checked={draftModeIds.includes(r.id)}
                            onCheckedChange={(c) =>
                              toggleDraftMode(r.id, c === true)
                            }
                          />
                          <span
                            className={cn(
                              "size-1.5 shrink-0 rounded-full",
                              tierTone(r.permissionTier).dot,
                            )}
                            aria-hidden
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {r.name}
                          </span>
                          <span className="text-muted-foreground shrink-0 text-[10px]">
                            {enumRoleLabel(r.permissionTier)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                  <p className="text-muted-foreground text-[11px]">
                    Akun ini bisa berpindah ke peran yang dicentang lewat kartu
                    profil di sidebar. Peran Administrator tidak bisa dijadikan
                    mode.
                  </p>
                </div>
              ) : null}
              <div className="space-y-2">
                <Label>Status kepegawaian</Label>
                <div className="border-border bg-background inline-flex rounded-lg border p-0.5">
                  {(["EMPLOYEE", "FREELANCE"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={draftEmployment === v}
                      onClick={() => setDraftEmployment(v)}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                        draftEmployment === v
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {v === "EMPLOYEE" ? "Employee" : "Freelance"}
                    </button>
                  ))}
                </div>
                <p className="text-muted-foreground text-[11px]">
                  {draftEmployment === "FREELANCE"
                    ? "Freelance tidak ikut absensi & tidak melihat menu Absensi."
                    : "Employee masuk daftar absensi."}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="eu-password">Kata sandi baru (opsional)</Label>
                <Input
                  id="eu-password"
                  type="password"
                  autoComplete="new-password"
                  value={draftPassword}
                  onChange={(e) => setDraftPassword(e.target.value)}
                  placeholder="Kosongkan jika tidak diubah"
                />
                <p className="text-muted-foreground text-[11px]">
                  Minimal 8 karakter jika diisi.
                </p>
              </div>
            </div>
            <div className="flex flex-col-reverse justify-end gap-2 pt-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={closeEdit}>
                Batal
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={statusTarget !== null}
        onOpenChange={(o) => {
          if (!o && !statusPending) setStatusTarget(null);
        }}
        title={
          statusTarget?.deactivatedAt
            ? "Aktifkan kembali akun ini?"
            : "Nonaktifkan akun ini?"
        }
        description={
          statusTarget ? (
            statusTarget.deactivatedAt ? (
              <>
                <span className="text-foreground font-medium">
                  {personLabel(statusTarget)}
                </span>{" "}
                bisa login lagi dengan kata sandinya yang sekarang. Sesi lama
                tetap tidak berlaku — ia harus login ulang. Kalau akun ini akan
                dipakai orang lain, setel kata sandi baru lebih dulu.
                {statusTarget.publicLinkCount > 0
                  ? ` ${statusTarget.publicLinkCount} link publik dokumen buatannya akan hidup kembali.`
                  : ""}
              </>
            ) : (
              <>
                <span className="text-foreground font-medium">
                  {personLabel(statusTarget)}
                </span>{" "}
                langsung dikeluarkan dari semua perangkat dan tidak bisa login
                lagi. Tugas, komentar, chat, dan datanya tetap utuh, dan akun
                bisa diaktifkan kembali kapan saja.
                {statusTarget.publicLinkCount > 0
                  ? ` ${statusTarget.publicLinkCount} link publik dokumen buatannya ikut tidak bisa dibuka selama akun nonaktif.`
                  : ""}
              </>
            )
          ) : undefined
        }
        confirmLabel={
          statusTarget?.deactivatedAt ? "Aktifkan kembali" : "Nonaktifkan"
        }
        destructive={!statusTarget?.deactivatedAt}
        pending={statusPending}
        onConfirm={() => void onConfirmStatusChange()}
      />

      <UserLabAccessDialog
        target={labAccessTarget}
        onClose={() => setLabAccessTarget(null)}
      />
    </div>
  );
}
