"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import PasswordInput from "@/components/password-input";

type AuthResponse = {
  error?: string;
  setupRequired?: boolean;
};

export default function LoginForm() {
  const router = useRouter();
  const [setupRequired, setSetupRequired] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/setup-status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Status autentikasi tidak dapat dimuat.");
        const result = (await response.json()) as AuthResponse;
        if (active) setSetupRequired(Boolean(result.setupRequired));
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Gagal memuat status login.");
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const formData = new FormData(event.currentTarget);
    const endpoint = setupRequired ? "/api/auth/setup" : "/api/auth/login";
    const payload = {
      username: String(formData.get("username") ?? ""),
      password: String(formData.get("password") ?? ""),
      ...(setupRequired ? { displayName: String(formData.get("displayName") ?? "") } : {}),
    };
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as AuthResponse;
      if (!response.ok) throw new Error(result.error || "Autentikasi gagal.");
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      let target: URL;
      try {
        target = new URL(requestedPath || "/", window.location.origin);
      } catch {
        target = new URL("/", window.location.origin);
      }
      const safePath =
        target.origin === window.location.origin
          ? `${target.pathname}${target.search}${target.hash}`
          : "/";
      router.replace(safePath);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Autentikasi gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F4F7FB] p-4 sm:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-xl shadow-[#0B2545]/5 sm:min-h-[calc(100vh-4rem)] lg:grid-cols-[0.9fr_1.1fr]">
        <section className="flex flex-col justify-between bg-[#0B2545] p-7 text-white sm:p-10 lg:p-12">
          <div className="flex items-center gap-4">
            <Image
              src="/logo-djpt.png"
              alt="Logo Direktorat Jenderal Perikanan Tangkap"
              width={56}
              height={56}
              priority
              className="h-14 w-14 rounded-xl bg-white object-contain p-1"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/75">
                Kementerian Kelautan dan Perikanan
              </p>
              <p className="mt-1 text-sm font-bold">Direktorat Jenderal Perikanan Tangkap</p>
            </div>
          </div>

          <div className="py-12 lg:py-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C8A24A]">
              Arsip Kepegawaian
            </p>
            <h1 className="mt-4 max-w-md text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              SIAP DJPT <span className="text-[#C8A24A]">2027</span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-blue-100/80">
              Sistem Informasi Arsip Pegawai untuk pengelolaan dan pencarian arsip
              kepegawaian yang tertib, akurat, dan terlindungi.
            </p>
          </div>

          <div className="flex items-center gap-2 border-t border-white/15 pt-5 text-xs text-blue-100/70">
            <ShieldCheck className="h-4 w-4 text-[#C8A24A]" />
            Akses sistem dibatasi sesuai peran pengguna
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
          <div className="w-full max-w-md">
            <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F4F7FB] text-[#0B2545]">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A78332]">
              Portal Internal
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0B2545]">
              {setupRequired ? "Buat akun admin utama" : "Masuk ke sistem"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              {setupRequired
                ? "Penyiapan awal satu kali. Akun ini memiliki akses ADMIN_UTAMA."
                : "Gunakan username dan kata sandi yang terdaftar."}
            </p>

            <form onSubmit={submit} className="mt-8 space-y-5">
              {setupRequired && (
                <label className="block text-sm font-semibold text-[#0F172A]">
                  Nama lengkap
                  <input
                    name="displayName"
                    required
                    autoComplete="name"
                    className={inputClass}
                    placeholder="Nama administrator"
                  />
                </label>
              )}
              <label className="block text-sm font-semibold text-[#0F172A]">
                Username
                <input
                  name="username"
                  required
                  autoComplete="username"
                  minLength={3}
                  maxLength={32}
                  className={inputClass}
                  placeholder="Username"
                />
              </label>
              <label className="block text-sm font-semibold text-[#0F172A]">
                Kata sandi
                <PasswordInput
                  name="password"
                  required
                  autoComplete={setupRequired ? "new-password" : "current-password"}
                  minLength={setupRequired ? 8 : undefined}
                  className={inputClass}
                  placeholder={setupRequired ? "Minimal 8 karakter" : "Kata sandi"}
                />
              </label>

              {error && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={checking || busy}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-4 text-sm font-bold text-white transition hover:bg-[#153A65] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {checking ? "Memeriksa sistem..." : busy ? "Memproses..." : setupRequired ? "Buat akun admin" : "Masuk"}
                {!checking && !busy && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-8 text-center text-xs text-[#64748B]">
              SIAP DJPT 2027 · Sistem pengelolaan arsip kepegawaian
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

const inputClass =
  "mt-2 h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-normal text-[#0F172A] outline-none transition placeholder:text-[#94A3B8] focus:border-[#C8A24A] focus:ring-4 focus:ring-[#C8A24A]/15";
