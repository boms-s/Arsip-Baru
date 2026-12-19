"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { KeyRound, UserPlus, Users, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import PasswordInput from "@/components/auth/password-input";
import type { UserRole } from "@/lib/users";

interface Account {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  createdAt: string;
}

export default function AccountsView({
  currentUserId,
  onNotify,
}: {
  currentUserId: string;
  onNotify: (message: string) => void;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [edits, setEdits] = useState<Record<string, { displayName: string; role: UserRole; password: string }>>({});
  const [loading, setLoading] = useState(true);

  const loadAccounts = useCallback(async () => {
    const response = await fetch("/api/admin/users", { cache: "no-store" });
    const result = (await response.json()) as { users?: Account[]; error?: string };
    if (!response.ok) throw new Error(result.error || "Gagal memuat akun.");
    setAccounts(result.users ?? []);
    setEdits(
      Object.fromEntries(
        (result.users ?? []).map((account) => [
          account.id,
          { displayName: account.displayName, role: account.role, password: "" },
        ]),
      ),
    );
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/users", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as { users?: Account[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Gagal memuat akun.");
        if (!active) return;
        const users = result.users ?? [];
        setAccounts(users);
        setEdits(
          Object.fromEntries(
            users.map((account) => [
              account.id,
              { displayName: account.displayName, role: account.role, password: "" },
            ]),
          ),
        );
      })
      .catch((error: unknown) => {
        if (active) onNotify(error instanceof Error ? error.message : "Gagal memuat akun.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onNotify]);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: form.get("displayName"),
          username: form.get("username"),
          password: form.get("password"),
          role: form.get("role"),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Gagal membuat akun.");
      formElement.reset();
      await loadAccounts();
      onNotify("Akun berhasil dibuat.");
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Gagal membuat akun.");
    }
  }

  async function saveAccount(account: Account) {
    const edit = edits[account.id];
    if (!edit) return;
    try {
      const response = await fetch(`/api/admin/users/${account.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: edit.displayName,
          role: edit.role,
          ...(edit.password ? { password: edit.password } : {}),
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Gagal memperbarui akun.");
      await loadAccounts();
      onNotify("Perubahan akun berhasil disimpan.");
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Gagal memperbarui akun.");
    }
  }

  async function deleteAccount(account: Account) {
    if (!window.confirm(`Hapus akun ${account.username}?`)) return;
    try {
      const response = await fetch(`/api/admin/users/${account.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Gagal menghapus akun.");
      await loadAccounts();
      onNotify("Akun berhasil dihapus.");
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "Gagal menghapus akun.");
    }
  }

  return (
    <div className="animate-content-enter space-y-5">
      <PageHeader eyebrow="ADMINISTRASI" title="Kelola Akun" subtitle="Atur akun lokal dan hak akses ADMIN_UTAMA atau USER." />
      <Card className="p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2 text-[#0B2545]">
          <UserPlus className="h-5 w-5 text-[#C8A24A]" />
          <h2 className="font-bold">Tambah akun</h2>
        </div>
        <form onSubmit={createAccount} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input name="displayName" required placeholder="Nama lengkap" className={inputClass} />
          <input name="username" required minLength={3} maxLength={32} placeholder="Username" className={inputClass} />
          <PasswordInput name="password" required minLength={8} placeholder="Kata sandi (minimal 8 karakter)" className={inputClass} />
          <select name="role" defaultValue="USER" className={inputClass}>
            <option value="USER">USER</option>
            <option value="ADMIN_UTAMA">ADMIN_UTAMA</option>
          </select>
          <button className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0B2545] px-4 text-sm font-semibold text-white hover:bg-[#153A65]">
            <UserPlus className="h-4 w-4" /> Tambahkan
          </button>
        </form>
      </Card>
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-5 py-4">
          <Users className="h-5 w-5 text-[#C8A24A]" />
          <h2 className="font-bold text-[#0B2545]">Akun terdaftar</h2>
        </div>
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Memuat akun...</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {accounts.map((account) => {
              const edit = edits[account.id];
              return (
                <div key={account.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[1fr_1fr_180px_1fr_auto] lg:items-end">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0F172A]">{account.displayName}</p>
                    <p className="mt-1 text-xs text-[#475569]">{account.username}{account.id === currentUserId ? " · akun aktif" : ""}</p>
                  </div>
                  <label className="text-xs font-semibold text-slate-600">
                    Nama tampilan
                    <input
                      value={edit?.displayName ?? ""}
                      onChange={(event) => setEdits((current) => ({ ...current, [account.id]: { ...current[account.id], displayName: event.target.value } }))}
                      className={inputClass}
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    Role
                    <select
                      value={edit?.role ?? account.role}
                      onChange={(event) => setEdits((current) => ({ ...current, [account.id]: { ...current[account.id], role: event.target.value as UserRole } }))}
                      className={inputClass}
                    >
                      <option value="USER">USER</option>
                      <option value="ADMIN_UTAMA">ADMIN_UTAMA</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    Reset kata sandi
                    <PasswordInput
                      value={edit?.password ?? ""}
                      minLength={8}
                      placeholder="Baru, minimal 8 karakter"
                      onChange={(event) => setEdits((current) => ({ ...current, [account.id]: { ...current[account.id], password: event.target.value } }))}
                      className={inputClass}
                    />
                  </label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void saveAccount(account)} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 text-xs font-semibold text-[#0B2545] hover:bg-[#F4F7FB]">
                      <KeyRound className="h-3.5 w-3.5" /> Simpan
                    </button>
                    <button type="button" disabled={account.id === currentUserId} onClick={() => void deleteAccount(account)} aria-label={`Hapus ${account.username}`} className="inline-flex h-11 items-center rounded-lg border border-red-200 px-3 text-red-700 hover:bg-red-50 disabled:opacity-40">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

const inputClass = "mt-1 h-11 min-w-0 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#0F172A] outline-none focus:border-[#C8A24A]";
