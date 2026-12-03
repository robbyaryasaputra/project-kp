import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { generateApprovalPDF } from "@/lib/pdfGenerator";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Search,
  Loader2,
  Clock,
  CheckCircle2,
  XCircle,
  Download,
  User,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";

const STATUS_CHECK_STORAGE_KEY = "bpjs_status_check_draft";

function loadSavedStatusCheck() {
  try {
    const raw = sessionStorage.getItem(STATUS_CHECK_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export default function StatusCheck() {
  const [savedInitial] = useState(loadSavedStatusCheck);
  const [nik, setNik] = useState(savedInitial.nik || "");
  const [code, setCode] = useState(savedInitial.code || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(savedInitial.result || null);
  const [notFound, setNotFound] = useState(Boolean(savedInitial.notFound));

  // Simpan input dan hasil pencarian agar tidak ter-reset saat pindah halaman
  useEffect(() => {
    try {
      sessionStorage.setItem(
        STATUS_CHECK_STORAGE_KEY,
        JSON.stringify({ nik, code, result, notFound }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [nik, code, result, notFound]);

  const handleReset = () => {
    setNik("");
    setCode("");
    setResult(null);
    setNotFound(false);
    try {
      sessionStorage.removeItem(STATUS_CHECK_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const cleanNik = nik.replace(/\D/g, "").trim();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanNik || !cleanCode) {
      toast.error("NIK dan Kode Pendaftaran wajib diisi.");
      return;
    }
    if (cleanNik.length !== 16) {
      toast.error("NIK harus terdiri dari 16 digit angka.");
      return;
    }

    setLoading(true);
    setResult(null);
    setNotFound(false);

    try {
      const { data, error } = await supabase
        .from("applicants")
        .select("*")
        .eq("nik", cleanNik)
        .eq("registration_code", cleanCode)
        .single();

      if (error || !data) {
        setNotFound(true);
      } else {
        setResult(data);
      }
    } catch (err) {
      console.error(err);
      toast.error("Terjadi kesalahan saat mencari data.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!result || result.status !== "approved") {
      toast.error("Bukti pendaftaran hanya dapat diunduh setelah pendaftaran disetujui.");
      return;
    }
    try {
      // Hitung jumlah orang yang mendaftar pada akun tersebut saja (bukan seluruh database)
      let countQuery = supabase
        .from("applicants")
        .select("id", { count: "exact", head: true });

      const safeEmail =
        result.email && /^[^\s,()]+@[^\s,()]+$/.test(result.email)
          ? result.email
          : null;

      if (result.user_id && safeEmail) {
        countQuery = countQuery.or(
          `user_id.eq.${result.user_id},and(user_id.is.null,email.eq.${safeEmail})`,
        );
      } else if (result.user_id) {
        countQuery = countQuery.eq("user_id", result.user_id);
      } else if (result.family_card_number) {
        countQuery = countQuery.eq("family_card_number", result.family_card_number);
      } else if (result.email) {
        countQuery = countQuery.eq("email", result.email);
      } else {
        countQuery = countQuery.eq("id", result.id);
      }

      const { count, error } = await countQuery;
      if (error) throw error;

      generateApprovalPDF(result, Math.max(1, count ?? 1));
      toast.success("Bukti pendaftaran berhasil diunduh!");
    } catch (err) {
      console.error(err);
      generateApprovalPDF(result, 1);
      toast.success("Bukti pendaftaran berhasil diunduh!");
    }
  };

  const statusConfig = {
    pending: {
      variant: "warning",
      icon: Clock,
      label: "Sedang Diverifikasi",
      color: "text-amber-600",
      bgColor: "bg-amber-50 border-amber-200",
      description:
        "Pendaftaran Anda sedang dalam proses verifikasi oleh petugas. Silakan cek kembali secara berkala.",
    },
    approved: {
      variant: "success",
      icon: CheckCircle2,
      label: "Pendaftaran Disetujui",
      color: "text-emerald-600",
      bgColor: "bg-emerald-50 border-emerald-200",
      description:
        "Selamat! Pendaftaran BPJS Kesehatan Anda telah disetujui.",
    },
    rejected: {
      variant: "danger",
      icon: XCircle,
      label: "Pendaftaran Ditolak",
      color: "text-red-600",
      bgColor: "bg-red-50 border-red-200",
      description:
        "Maaf, pendaftaran Anda ditolak. Silakan lihat alasan di bawah.",
    },
  };

  const getGenderLabel = (g) => (g === 1 ? "Laki-laki" : "Perempuan");
  const getMaritalLabel = (m) =>
    ({
      0: "Tidak Diketahui",
      1: "Belum Kawin",
      2: "Kawin Tercatat",
      3: "Kawin Belum Tercatat",
      4: "Cerai Hidup",
      5: "Cerai Mati",
    }[m] || "-");
  const getPisatLabel = (p) =>
    ({
      1: "Peserta",
      2: "Suami",
      3: "Istri",
      4: "Anak",
      5: "Keluarga Lainnya",
    }[p] || "-");

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 animate-fade-in">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-2">
          Cek Status Pendaftaran
        </h1>
        <p className="text-neutral-500">
          Masukkan NIK dan Kode Pendaftaran untuk melihat status pendaftaran BPJS Anda.
        </p>
      </div>

      {/* Search Form */}
      <Card className="mb-8">
        <CardContent className="p-6">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search-nik">NIK (16 Digit)</Label>
                <Input
                  id="search-nik"
                  inputMode="numeric"
                  placeholder="3201234567890001"
                  value={nik}
                  onChange={(e) => {
                    setNik(e.target.value.replace(/\D/g, ""));
                    if (notFound) setNotFound(false);
                  }}
                  maxLength={16}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="search-code">Kode Pendaftaran</Label>
                <Input
                  id="search-code"
                  placeholder="BPJS-202609-12345"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (notFound) setNotFound(false);
                  }}
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <Button type="submit" className="flex-1" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Mencari...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    Cek Status
                  </>
                )}
              </Button>
              {(nik || code || result || notFound) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  disabled={loading}
                  className="sm:w-auto"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Not Found */}
      {notFound && (
        <Card className="border-amber-200 bg-amber-50 animate-slide-up">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-amber-800 mb-1">
              Data Tidak Ditemukan
            </h3>
            <p className="text-sm text-amber-700">
              Pastikan NIK dan Kode Pendaftaran yang Anda masukkan sudah benar.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Result */}
      {result && (
        <div className="space-y-6 animate-slide-up">
          {/* Status Banner */}
          {(() => {
            const cfg = statusConfig[result.status];
            const StatusIcon = cfg.icon;
            return (
              <Card className={`border ${cfg.bgColor}`}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl ${cfg.bgColor} flex items-center justify-center shrink-0`}
                    >
                      <StatusIcon className={`w-6 h-6 ${cfg.color}`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className={`text-lg font-bold ${cfg.color}`}>
                          {cfg.label}
                        </h3>
                        <Badge variant={cfg.variant}>{result.status.toUpperCase()}</Badge>
                      </div>
                      <p className="text-sm text-neutral-600">
                        {cfg.description}
                      </p>

                      {/* Approved: show card number */}
                      {result.status === "approved" && result.card_number && (
                        <div className="mt-4 bg-white rounded-xl border border-emerald-200 p-4">
                          <p className="text-xs text-neutral-500 mb-1">
                            Nomor Kartu BPJS
                          </p>
                          <p className="text-2xl font-bold text-primary-600 tracking-wider font-mono">
                            {result.card_number}
                          </p>
                        </div>
                      )}

                      {/* Rejected: show reason */}
                      {result.status === "rejected" &&
                        result.rejection_reason && (
                          <div className="mt-4 bg-white rounded-xl border border-red-200 p-4">
                            <p className="text-xs text-neutral-500 mb-1">
                              Alasan Penolakan
                            </p>
                            <p className="text-sm text-red-700 font-medium">
                              {result.rejection_reason}
                            </p>
                          </div>
                        )}

                      {/* Download Bukti Pendaftaran — hanya tersedia jika sudah disetujui (ACC) */}
                      {result.status === "approved" && (
                        <Button
                          className="mt-4"
                          variant="success"
                          onClick={handleDownloadPDF}
                        >
                          <Download className="w-4 h-4" />
                          Download Bukti Pendaftaran
                        </Button>
                      )}
                      {result.status === "pending" && (
                        <p className="mt-3 text-xs font-medium text-amber-700">
                          Bukti pendaftaran (PDF) akan tersedia setelah pengajuan disetujui petugas.
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* Detail Data */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User className="w-4 h-4 text-primary-500" />
                Detail Data Pendaftar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                {[
                  ["Kode Pendaftaran", result.registration_code],
                  ["NIK", result.nik],
                  ["No. KK", result.family_card_number],
                  ["Nama Lengkap", result.full_name],
                  ["PISAT", getPisatLabel(result.pisat_code)],
                  [
                    "Tempat, Tgl Lahir",
                    `${result.birth_place}, ${result.birth_date}`,
                  ],
                  ["Jenis Kelamin", getGenderLabel(result.gender)],
                  ["Status Kawin", getMaritalLabel(result.marital_status)],
                  ["No. Telepon", result.phone_number || "-"],
                  ["Email", result.email || "-"],
                  [
                    "Alamat",
                    `${result.address}, RT ${result.rt || "-"}/RW ${result.rw || "-"}`,
                  ],
                  ["Kecamatan", result.district],
                  ["Kelurahan/Desa", result.village],
                  ["Kode Pos", result.postal_code || "-"],
                  ["Faskes Tk. I", result.facility_name],
                  [
                    "Tanggal Daftar",
                    new Date(result.created_at).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    }),
                  ],
                  ...(result.approved_by
                    ? [["Di-ACC Oleh", result.approved_by]]
                    : []),
                ].map(([label, value], i) => (
                  <div key={i}>
                    <p className="text-neutral-400 text-xs mb-0.5">{label}</p>
                    <p className="font-medium text-neutral-800">{value}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
