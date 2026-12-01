-- ============================================================
-- Migrasi Pemisahan Role / Status Akun ('public' vs 'admin')
-- Jalankan SQL ini di Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. Pastikan kolom user_id tersedia pada tabel applicants
ALTER TABLE public.applicants
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- 2. Buat tabel profiles untuk menyimpan status/role tiap akun
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'public' CHECK (role IN ('public', 'admin')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Aktifkan RLS & batasi hak akses agar user tidak bisa mengubah role sendiri
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

-- 4. Trigger otomatis: setiap akun baru yang mendaftar selalu mendapat role 'public'
--    (kecuali dibuat via server/SQL dengan app_metadata role = 'admin')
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

-- 5. Backfill seluruh akun lama yang sudah ada di auth.users ke tabel profiles
INSERT INTO public.profiles (id, email, full_name, role)
SELECT
  id,
  email,
  COALESCE(raw_user_meta_data->>'full_name', ''),
  CASE
    WHEN raw_app_meta_data->>'role' = 'admin' THEN 'admin'
    ELSE 'public'
  END
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- 6. Fungsi helper untuk memverifikasi apakah user saat ini adalah admin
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

-- 7. Perketat RLS tabel applicants & storage agar hanya admin yang bisa UPDATE / DELETE
DROP POLICY IF EXISTS "Allow authenticated update" ON public.applicants;
DROP POLICY IF EXISTS "Allow admin update" ON public.applicants;
CREATE POLICY "Allow admin update" ON public.applicants
  FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Allow authenticated delete" ON public.applicants;
DROP POLICY IF EXISTS "Allow admin delete" ON public.applicants;
CREATE POLICY "Allow admin delete" ON public.applicants
  FOR DELETE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Allow authenticated update storage" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin update storage" ON storage.objects;
CREATE POLICY "Allow admin update storage" ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'applicant-documents' AND public.is_admin());

DROP POLICY IF EXISTS "Allow authenticated delete storage" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin delete storage" ON storage.objects;
CREATE POLICY "Allow admin delete storage" ON storage.objects
  FOR DELETE
  USING (bucket_id = 'applicant-documents' AND public.is_admin());

-- ============================================================
-- WAJIB DILAKUKAN SETELAH MENJALANKAN SQL DI ATAS:
-- Jadikan akun admin Anda berstatus 'admin' (ganti dengan email admin Anda):
--
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE email = 'EMAIL_ADMIN_ANDA@contoh.com';
-- ============================================================
