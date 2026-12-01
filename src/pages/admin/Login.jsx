
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { resolveUserRole } from "@/lib/authRole";
import logoDinkes from "@/assets/logo-dinkes.jpg";
import komitmenBg from "@/assets/komitmen-bg.jpg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState(null);

  const accessDenied = Boolean(location.state?.accessDenied);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [authLoading, user, isAdmin, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Email dan password wajib diisi.");
      return;
    }

    setLoading(true);
    setLoginError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;

      const { role, profileMissing } = await resolveUserRole(data.user);
      if (role !== "admin") {
        await supabase.auth.signOut();
        const msg = profileMissing
          ? "Tabel 'profiles' belum dibuat di Supabase atau akun ini belum memiliki status admin. Jalankan migrasi SQL terlebih dahulu."
          : "Akses ditolak! Akun ini berstatus Publik, bukan Administrator. Hanya admin yang dapat masuk ke dashboard.";
        setLoginError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Login berhasil!");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      console.error(err);
      const msg = err.message || "Login gagal. Periksa email dan password.";
      setLoginError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-screen w-full max-w-[100vw] items-center justify-center overflow-hidden px-4 py-8 sm:px-8">
      {/* ── Cinematic Moving Background (Ken Burns Drift) ── */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <motion.div
          animate={
            reduceMotion
              ? undefined
              : {
                scale: [1, 1.08, 1.04, 1],
                x: ["0%", "-2%", "1.5%", "0%"],
                y: ["0%", "1.5%", "-1%", "0%"],
              }
          }
          transition={{ duration: 32, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -inset-14 bg-cover bg-center"
          style={{ backgroundImage: `url(${komitmenBg})` }}
        />

        {/* Multi-layered Executive Indigo-Teal Atmospheric Scrim */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#02181d]/92 via-[#062430]/84 to-[#0a1a2c]/94 backdrop-blur-[3px]" />

        {/* Subtle Ambient Radial Dots Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_0.65px,transparent_1px)] [background-size:26px_26px] opacity-[0.10]" />

        {/* Ambient Luminous Orbs */}
        <div className="absolute -left-28 top-1/4 h-96 w-96 rounded-full bg-primary-500/20 blur-3xl" />
        <div className="absolute -right-28 bottom-1/4 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
      </div>

      <div className="relative z-10 w-full min-w-0 max-w-6xl animate-slide-up">
        {/* ── Top Floating Navigation & Portal Tag ── */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1 sm:mb-6">



        </div>

        {/* ── Floating Master Card ── */}
        <div className="grid min-w-0 overflow-hidden rounded-[2rem] border border-white/30 bg-white shadow-[0_32px_100px_-20px_rgba(2,18,30,0.65),0_12px_40px_-15px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:min-h-[680px] lg:grid-cols-[1.03fr_0.97fr]">
          <section className="relative isolate flex min-h-[300px] min-w-0 flex-col overflow-hidden bg-[linear-gradient(145deg,#094f4f_0%,#176e93_52%,#51418f_100%)] p-7 text-white sm:min-h-[340px] sm:p-10 lg:min-h-0 lg:p-12">
            <div
              aria-hidden="true"
              className="bg-grid-dots-dark pointer-events-none absolute inset-0 opacity-30"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-36 -top-40 h-[28rem] w-[28rem] rounded-full border border-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 h-[20rem] w-[20rem] rounded-full border border-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl"
            />

            <div className="relative flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg shadow-slate-950/20 ring-2 ring-white/30">
                <img
                  src={logoDinkes}
                  alt="Logo Dinas Kesehatan Kota Dumai"
                  className="h-full w-full rounded-xl object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-bold tracking-wide">DINKES KOTA DUMAI</p>
                <p className="text-xs text-white/75">Layanan BPJS Kesehatan</p>
              </div>
            </div>

            <div className="relative mt-10 max-w-lg sm:mt-12 lg:my-auto lg:py-14">
              <h1 className="max-w-[13ch] text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.045em] sm:text-5xl">
                Mengelola layanan,{" "}
                <span className="text-cyan-200">menguatkan kesehatan.</span>
              </h1>
              <p className="mt-5 max-w-md text-sm leading-7 text-white/80 sm:text-base">
                Akses ruang kerja petugas untuk memverifikasi pendaftaran BPJS
                Kesehatan warga Kota Dumai dengan lebih mudah dan teratur.
              </p>
            </div>

            <p className="relative mt-8 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-white/60 lg:mt-0">
              Dinas Kesehatan Kota Dumai · Indonesia
            </p>
          </section>

          <section className="flex min-w-0 flex-col justify-center bg-white p-7 sm:p-10 lg:p-14">
            <div className="mb-8">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary-600">
                Ruang kerja petugas
              </p>
              <h2 className="text-3xl font-semibold tracking-[-0.04em] text-neutral-900 sm:text-4xl">
                Selamat datang
                <br className="hidden sm:block" /> kembali.
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-6 text-neutral-500">
                Masuk menggunakan akun administrator untuk melanjutkan.
              </p>
            </div>

            {(loginError || (!authLoading && user && !isAdmin)) && (
              <div
                role="alert"
                className={`mb-5 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-5 ${
                  loginError || accessDenied
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <ShieldAlert
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    loginError || accessDenied ? "text-red-600" : "text-amber-600"
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {loginError
                      ? loginError
                      : accessDenied
                        ? `Akses ditolak! Akun ${user.email} berstatus Publik. Hanya Administrator yang dapat mengakses dashboard.`
                        : `Anda sedang masuk sebagai akun Publik (${user.email}). Gunakan akun Administrator untuk mengakses dashboard.`}
                  </p>
                  {!loginError && user && !isAdmin && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={signOut}
                        className="cursor-pointer font-semibold underline underline-offset-2 hover:opacity-80"
                      >
                        Keluar akun publik
                      </button>
                      <Link
                        to="/"
                        className="font-semibold underline underline-offset-2 hover:opacity-80"
                      >
                        Kembali ke Beranda
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-sm font-semibold text-neutral-700"
                >
                  Alamat email
                </Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-neutral-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    inputMode="email"
                    required
                    placeholder="nama@dinkes.go.id"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 rounded-xl border-neutral-200 bg-neutral-50/70 pl-11 text-sm focus:bg-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <Label
                    htmlFor="password"
                    className="text-sm font-semibold text-neutral-700"
                  >
                    Kata sandi
                  </Label>
                  <span className="text-xs text-neutral-400">
                    Akses khusus petugas
                  </span>
                </div>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-4 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-neutral-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 rounded-xl border-neutral-200 bg-neutral-50/70 pl-11 pr-12 text-sm focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={
                      showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                    }
                    aria-pressed={showPassword}
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="mt-2 h-12 w-full rounded-xl bg-gradient-to-r from-primary-600 via-blue-600 to-violet-600 text-sm font-bold shadow-lg shadow-blue-900/15 transition-all duration-300 hover:-translate-y-0.5 hover:from-primary-700 hover:via-blue-700 hover:to-violet-700 hover:shadow-xl"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Memproses...
                  </>
                ) : (
                  "Login"
                )}
              </Button>
            </form>

            <div className="mt-7 flex items-start gap-2.5 border-t border-neutral-100 pt-5 text-xs leading-5 text-neutral-500">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-primary-600"
                aria-hidden="true"
              />
              <p>
                Gunakan akun resmi Anda. Jangan bagikan kata sandi kepada siapa
                pun.
              </p>
            </div>
          </section>
        </div>

        <p className="mt-5 text-center text-xs text-white/60">
          © 2026 Dinas Kesehatan Kota Dumai · Layanan Pendaftaran BPJS Pemerintah Kota Dumai
        </p>
      </div>
    </main>
  );
}
