-- ============================================================
-- Tambahkan kolom nama petugas yang menyetujui (approved_by)
-- Jalankan SQL ini di Supabase Dashboard > SQL Editor
-- ============================================================

ALTER TABLE public.applicants
  ADD COLUMN IF NOT EXISTS approved_by TEXT;
