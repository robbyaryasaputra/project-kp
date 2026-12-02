import { createContext, useContext, useEffect, useState } from "react";
import { supabase, supabaseAdmin } from "@/lib/supabaseClient";
import { resolveUserRole } from "@/lib/authRole";

const PublicAuthContext = createContext(null);
const AdminAuthContext = createContext(null);

function useScopedAuth(client) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [roleResolvedForId, setRoleResolvedForId] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    // Get initial session for this isolated client
    client.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (!active) return;
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      setAuthLoading(false);
    });

    // Listen for auth state changes (keep callback synchronous to avoid Supabase lock deadlocks)
    const { data: { subscription } } = client.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!active) return;
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        if (!nextSession?.user) {
          setRole(null);
          setRoleResolvedForId(null);
        }
        setAuthLoading(false);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [client]);

  // Resolve user role whenever authenticated user changes
  useEffect(() => {
    let active = true;
    if (!user) return;

    const targetUserId = user.id;
    resolveUserRole(user, client).then(({ role: resolvedRole }) => {
      if (!active) return;
      setRole(resolvedRole);
      setRoleResolvedForId(targetUserId);
    });

    return () => {
      active = false;
    };
  }, [user, client]);

  const signOut = async () => {
    setRole(null);
    setRoleResolvedForId(null);
    await client.auth.signOut();
  };

  const isCheckingRole = Boolean(user) && roleResolvedForId !== user.id;
  const loading = authLoading || isCheckingRole;
  const effectiveRole = user ? role : null;
  const isAdmin = effectiveRole === "admin";

  return { user, session, role: effectiveRole, isAdmin, loading, signOut };
}

export function AuthProvider({ children }) {
  const publicAuth = useScopedAuth(supabase);
  const adminAuth = useScopedAuth(supabaseAdmin);

  return (
    <PublicAuthContext.Provider value={publicAuth}>
      <AdminAuthContext.Provider value={adminAuth}>
        {children}
      </AdminAuthContext.Provider>
    </PublicAuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(PublicAuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AuthProvider");
  return ctx;
}

