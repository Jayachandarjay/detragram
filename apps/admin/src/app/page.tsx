"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { Ic } from "@/components/Icons";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user && data.user.app_metadata?.role === "admin") {
        router.replace("/compose");
      }
    });
  }, [router]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    if (data.user.app_metadata?.role !== "admin") {
      await supabase.auth.signOut();
      setError("This account is not authorized as an administrator.");
      setBusy(false);
      return;
    }
    router.push("/compose");
  }

  return (
    <main className="tg-login-wrap">
      <section className="tg-login-card">
        <div className="tg-brand-logo" style={{ marginBottom: 14 }}>
          <Ic.Brand size={26} />
          <span>Detragram Admin</span>
        </div>
        <h1 style={{ margin: "0 0 6px", fontSize: 22 }}>Sign in to your channel</h1>
        <p style={{ margin: "0 0 22px", color: "var(--text-2)", fontSize: 13.5 }}>
          Broadcast updates, manage media, and edit your channel profile.
        </p>

        <form onSubmit={signIn}>
          <div className="tg-field">
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              className="tg-input"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="tg-field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              className="tg-input"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <div className="tg-status-toast bad" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}
          <button type="submit" className="tg-btn-primary" style={{ width: "100%" }} disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
