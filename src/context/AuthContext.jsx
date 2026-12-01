import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { resolveUserRole } from "@/lib/authRole";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [roleResolvedForId, setRoleResolvedForId] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (!active) return;
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      setAuthLoading(false);
    });

    // Listen for auth state changes (keep callback synchronous to avoid Supabase lock deadlocks)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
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
  }, []);

  // Resolve user role whenever authenticated user changes
  useEffect(() => {
    let active = true;
    if (!user) return;

    const targetUserId = user.id;
    resolveUserRole(user).then(({ role: resolvedRole }) => {
      if (!active) return;
      setRole(resolvedRole);
      setRoleResolvedForId(targetUserId);
    });

    return () => {
      active = false;
    };
  }, [user]);

  const signOut = async () => {
    setRole(null);
    setRoleResolvedForId(null);
    await supabase.auth.signOut();
  };

  const isCheckingRole = Boolean(user) && roleResolvedForId !== user.id;
  const loading = authLoading || isCheckingRole;
  const effectiveRole = user ? role : null;
  const isAdmin = effectiveRole === "admin";

  return (
    <AuthContext.Provider value={{ user, session, role: effectiveRole, isAdmin, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

