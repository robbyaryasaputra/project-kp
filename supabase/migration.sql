-- ============================================================
-- BPJS Registration App — Supabase Migration Script
-- Jalankan SQL ini di Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. Buat tabel applicants
CREATE TABLE IF NOT EXISTS applicants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  registration_code TEXT UNIQUE NOT NULL,
  family_card_number TEXT NOT NULL CHECK (length(family_card_number) = 16),
  nik TEXT NOT NULL CHECK (length(nik) = 16),
  full_name TEXT NOT NULL,
  pisat_code INTEGER NOT NULL CHECK (pisat_code BETWEEN 1 AND 5),
  birth_place TEXT NOT NULL,
  birth_date DATE NOT NULL,
  gender INTEGER NOT NULL CHECK (gender IN (1, 2)),
  marital_status INTEGER NOT NULL CHECK (marital_status BETWEEN 0 AND 5),
  phone_number TEXT,
  email TEXT,
  address TEXT NOT NULL,
  rt TEXT,
  rw TEXT,
  postal_code TEXT,
  district TEXT NOT NULL,
  village TEXT NOT NULL,
  facility_name TEXT NOT NULL,
  ktp_url TEXT,
  kk_url TEXT,
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  card_number TEXT,
  rejection_reason TEXT,
  notes TEXT,
  approved_by TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Index untuk pencarian cepat
CREATE INDEX IF NOT EXISTS idx_applicants_nik ON applicants(nik);
CREATE INDEX IF NOT EXISTS idx_applicants_registration_code ON applicants(registration_code);
CREATE INDEX IF NOT EXISTS idx_applicants_status ON applicants(status);

-- 3. Tabel profiles untuk membedakan status/role akun ('public' vs 'admin')
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'public' CHECK (role IN ('public', 'admin')),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    CASE
      WHEN NEW.raw_app_meta_data->>'role' = 'admin' THEN 'admin'
      ELSE 'public'
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
  OR COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- 4. Enable Row Level Security
ALTER TABLE applicants ENABLE ROW LEVEL SECURITY;

-- 5. Policy: Allow anonymous INSERT (public registration)
CREATE POLICY "Allow public insert" ON applicants
  FOR INSERT
  WITH CHECK (true);

-- 6. Policy: Allow anonymous SELECT (public status check)
CREATE POLICY "Allow public select" ON applicants
  FOR SELECT
  USING (true);

-- 7. Policy: Allow admin UPDATE (admin verification)
CREATE POLICY "Allow admin update" ON applicants
  FOR UPDATE
  USING (public.is_admin());

-- 8. Policy: Allow admin DELETE (admin management)
CREATE POLICY "Allow admin delete" ON applicants
  FOR DELETE
  USING (public.is_admin());

-- ============================================================
-- STORAGE BUCKET SETUP
-- Buat bucket ini secara manual di Supabase Dashboard:
-- Dashboard > Storage > New Bucket
-- Nama: applicant-documents
-- Public: ON (agar URL bisa diakses langsung)
--
-- Atau jalankan SQL berikut:
-- ============================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('applicant-documents', 'applicant-documents', true)
ON CONFLICT (id) DO NOTHING;

-- Policy: Allow public upload to applicant-documents bucket
CREATE POLICY "Allow public upload" ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'applicant-documents');

-- Policy: Allow public read from applicant-documents bucket
CREATE POLICY "Allow public read" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'applicant-documents');

-- Policy: Allow admin update to applicant-documents bucket
CREATE POLICY "Allow admin update storage" ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'applicant-documents' AND public.is_admin());

-- Policy: Allow admin delete from applicant-documents bucket
CREATE POLICY "Allow admin delete storage" ON storage.objects
  FOR DELETE
  USING (bucket_id = 'applicant-documents' AND public.is_admin());

