"use client";

import Image from "next/image";
import { useEffect, useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import PasswordInput from "@/components/auth/password-input";

type AuthResponse = {
  error?: string;
  setupRequired?: boolean;
};

const REMEMBER_USERNAME_KEY = "siap_djpt_remembered_username";

export default function LoginForm() {
  const [setupRequired, setSetupRequired] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(REMEMBER_USERNAME_KEY);
        if (saved) {
          setUsername(saved);
          setRememberMe(true);
        }
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/setup-status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Status autentikasi tidak dapat dimuat.");
        }
        const result = (await response.json()) as AuthResponse;
        if (active) setSetupRequired(Boolean(result.setupRequired));
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Gagal memuat status login.",
          );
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
    const submittedUsername = String(formData.get("username") ?? "").trim();
    const endpoint = setupRequired ? "/api/auth/setup" : "/api/auth/login";
    const payload = {
      username: submittedUsername,
      password: String(formData.get("password") ?? ""),
      ...(setupRequired
        ? { displayName: String(formData.get("displayName") ?? "") }
        : {}),
    };
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response
        .json()
        .catch(() => null)) as AuthResponse | null;
      if (!response.ok) {
        throw new Error(
          result?.error || `Autentikasi gagal (HTTP ${response.status}).`,
        );
      }

      try {
        if (rememberMe && submittedUsername) {
          window.localStorage.setItem(REMEMBER_USERNAME_KEY, submittedUsername);
        } else {
          window.localStorage.removeItem(REMEMBER_USERNAME_KEY);
        }
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }

      const requestedPath = new URLSearchParams(window.location.search).get(
        "next",
      );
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
      window.location.assign(safePath);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Autentikasi gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAFBFD] px-4 py-10">
      <div className="w-full max-w-[460px]">
        <header className="mb-7 flex items-center justify-center gap-3.5">
          <Image
            src="/logo-djpt.png"
            alt="Logo Direktorat Jenderal Perikanan Tangkap"
            width={48}
            height={48}
            priority
            className="h-12 w-12 shrink-0 object-contain"
          />
          <p className="text-[17px] font-bold leading-snug tracking-tight text-[#0B2447] sm:text-[18px]">
            DIREKTORAT JENDERAL PERIKANAN TANGKAP
          </p>
        </header>

        <section className="rounded-[28px] border border-[#E5EAF2] bg-white px-7 py-9 shadow-[0_14px_40px_rgba(11,36,71,0.06)] sm:px-10 sm:py-10">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#0B2447] sm:text-[32px]">
            {setupRequired ? "Buat akun admin utama" : "Masuk ke akun Anda"}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#6B7A90]">
            {setupRequired
              ? "Penyiapan awal satu kali. Akun ini memiliki akses ADMIN_UTAMA."
              : "Gunakan username dan kata sandi yang terdaftar."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-5">
            {setupRequired && (
              <div>
                <label
                  htmlFor="login-display-name"
                  className="block text-[14px] font-semibold text-[#0B2447]"
                >
                  Nama lengkap
                </label>
                <input
                  id="login-display-name"
                  name="displayName"
                  required
                  autoComplete="name"
                  className={`mt-2 ${inputClass}`}
                  placeholder="Nama administrator"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="login-username"
                className="block text-[14px] font-semibold text-[#0B2447]"
              >
                Username
              </label>
              <input
                id="login-username"
                name="username"
                required
                autoComplete="username"
                minLength={3}
                maxLength={32}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className={`mt-2 ${inputClass}`}
                placeholder="Masukkan username"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[14px] font-semibold text-[#0B2447]"
              >
                Kata sandi
              </label>
              <div className="mt-2">
                <PasswordInput
                  id="login-password"
                  name="password"
                  required
                  autoComplete={
                    setupRequired ? "new-password" : "current-password"
                  }
                  minLength={setupRequired ? 8 : undefined}
                  className={inputClass}
                  placeholder={
                    setupRequired
                      ? "Minimal 8 karakter"
                      : "Masukkan kata sandi"
                  }
                />
              </div>
            </div>

            {!setupRequired && (
              <label className="inline-flex cursor-pointer select-none items-center gap-2.5 text-sm text-[#475569]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-[18px] w-[18px] rounded border-[#CBD5E1] accent-[#0B2447] focus:ring-2 focus:ring-[#1D5FE0]/30"
                />
                <span>Ingat saya di perangkat ini</span>
              </label>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#F8B4B4] bg-[#FDE8E8] px-4 py-3 text-sm font-medium text-[#C81E1E]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={checking || busy}
              className="flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0B2447] px-5 text-[15px] font-bold text-white shadow-xs transition duration-150 hover:bg-[#123463] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B2447] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {(checking || busy) && (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              )}
              <span>
                {checking
                  ? "Memeriksa sistem..."
                  : busy
                    ? "Memproses..."
                    : setupRequired
                      ? "Buat akun admin"
                      : "Masuk"}
              </span>
            </button>
          </form>

          {!setupRequired && (
            <p className="mt-6 text-center text-[13px] text-[#6B7A90]">
              Lupa kata sandi? Hubungi admin kepegawaian unit Anda.
            </p>
          )}
        </section>

        <footer className="mt-7 text-center text-sm font-medium text-[#6B7A90]">
          Kementerian Kelautan dan Perikanan
        </footer>
      </div>
    </main>
  );
}

const inputClass =
  "h-[52px] w-full rounded-2xl border border-[#DCE3EE] bg-[#F5F8FC] px-4 text-[15px] font-normal text-[#0B2447] outline-none transition duration-150 placeholder:text-[#94A3B8] focus:border-[#1D5FE0] focus:bg-white focus:ring-4 focus:ring-[#1D5FE0]/10";
