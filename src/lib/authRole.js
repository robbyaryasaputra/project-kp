import { supabase } from "@/lib/supabaseClient";

/**
 * Resolves the authoritative role ("admin" | "public") for a Supabase user.
 * Never trusts client-editable user_metadata for admin privileges; checks
 * server-controlled app_metadata first and then the RLS-protected profiles table.
 *
 * @param {import("@supabase/supabase-js").User | null} user
 * @returns {Promise<{ role: "admin" | "public" | null, profileMissing: boolean, error: any }>}
 */
export async function resolveUserRole(user, client = supabase) {
  if (!user) {
    return { role: null, profileMissing: false, error: null };
  }

  // Server-controlled JWT metadata (cannot be changed via client updateUser)
  if (user.app_metadata?.role === "admin") {
    return { role: "admin", profileMissing: false, error: null };
  }

  try {
    const { data, error } = await client
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      const msg = (error.message || "").toLowerCase();
      const profileMissing =
        error.code === "42P01" ||
        error.code === "PGRST205" ||
        msg.includes("profiles");
      return { role: "public", profileMissing, error };
    }

    if (data?.role === "admin") {
      return { role: "admin", profileMissing: false, error: null };
    }

    return { role: "public", profileMissing: false, error: null };
  } catch (err) {
    return { role: "public", profileMissing: false, error: err };
  }
}
