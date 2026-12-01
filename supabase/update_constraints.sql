-- ============================================================
-- Perbarui CHECK constraint untuk PISAT (1-5) & Status Perkawinan (0-5)
-- Jalankan SQL ini di Supabase Dashboard > SQL Editor
-- ============================================================

ALTER TABLE public.applicants
  DROP CONSTRAINT IF EXISTS applicants_pisat_code_check;

ALTER TABLE public.applicants
  ADD CONSTRAINT applicants_pisat_code_check CHECK (pisat_code BETWEEN 1 AND 5);

ALTER TABLE public.applicants
  DROP CONSTRAINT IF EXISTS applicants_marital_status_check;

ALTER TABLE public.applicants
  ADD CONSTRAINT applicants_marital_status_check CHECK (marital_status BETWEEN 0 AND 5);
