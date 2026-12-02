import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "⚠️ Supabase credentials missing! Copy .env.example to .env and fill in your keys."
  );
}

const url = supabaseUrl || "https://placeholder.supabase.co";
const anonKey = supabaseAnonKey || "placeholder-key";

/** Client sesi publik (portal warga: Beranda, Daftar BPJS, Cek Status) */
export const supabase = createClient(url, anonKey, {
  auth: {
    storageKey: "bpjs-public-auth",
  },
});

/** Client sesi admin terpisah agar login admin & publik tidak saling memengaruhi */
export const supabaseAdmin = createClient(url, anonKey, {
  auth: {
    storageKey: "bpjs-admin-auth",
  },
});
