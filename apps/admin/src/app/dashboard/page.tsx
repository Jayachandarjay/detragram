"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase, ChannelProfile, DEFAULT_PROFILE, fetchChannelProfile } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";
import { Ic } from "@/components/Icons";

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ChannelProfile>(DEFAULT_PROFILE);
  const [reports, setReports] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [gallery, setGallery] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user || data.user.app_metadata?.role !== "admin") {
        router.replace("/");
        return;
      }
      const [prof, r, v, p, g] = await Promise.all([
        fetchChannelProfile(),
        supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("videos").select("*").order("created_at", { ascending: false }),
        supabase.from("posts").select("*").order("created_at", { ascending: false }),
        supabase.from("gallery").select("*").order("created_at", { ascending: false }),
      ]);
      setProfile(prof);
      setReports(r.data || []);
      setVideos(v.data || []);
      setPosts(p.data || []);
      setGallery(g.data || []);
    })();
  }, [router]);

  async function updateReportStatus(id: string, value: string) {
    const { error } = await supabase.from("reports").update({ status: value }).eq("id", id);
    if (error) {
      setMsg(error.message);
      return;
    }
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status: value } : r)));
  }

  async function removeItem(table: "videos" | "posts" | "gallery", id: string) {
    if (!confirm("Delete this item permanently?")) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) {
      setMsg(error.message);
      return;
    }
    if (table === "videos") setVideos((x) => x.filter((v) => v.id !== id));
    if (table === "posts") setPosts((x) => x.filter((p) => p.id !== id));
    if (table === "gallery") setGallery((x) => x.filter((g) => g.id !== id));
  }

  const pendingCount = reports.filter((r) => r.status === "pending").length;

  return (
    <main className="tg-shell">
      <AdminSidebar
        profile={profile}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingReports={pendingCount}
      />

      <section className="tg-main">
        <header className="tg-header">
          <div className="tg-header-left">
            <button
              type="button"
              className="tg-icon-btn tg-mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Ic.Menu size={20} />
            </button>
            <div className="tg-header-title">
              <strong>Dashboard & Reports</strong>
              <small>Overview of channel content and visitor reports</small>
            </div>
          </div>
          <Link href="/compose" className="tg-btn-primary" style={{ padding: "8px 14px", fontSize: 13.5 }}>
            Open Channel Stream
          </Link>
        </header>

        <div className="tg-page-scroll">
          <div className="tg-container">
            <div className="tg-stats-grid">
              <div className="tg-stat-card">
                <strong>{videos.length}</strong>
                <span>Videos</span>
              </div>
              <div className="tg-stat-card">
                <strong>{gallery.length}</strong>
                <span>Photos</span>
              </div>
              <div className="tg-stat-card">
                <strong>{posts.length}</strong>
                <span>Text Posts</span>
              </div>
              <div className="tg-stat-card">
                <strong style={{ color: pendingCount > 0 ? "var(--warn)" : "var(--ok)" }}>
                  {pendingCount}
                </strong>
                <span>Pending Reports</span>
              </div>
            </div>

            {msg && <div className="tg-status-toast bad">{msg}</div>}

            <section className="tg-card">
              <h2>Visitor Reports</h2>
              <p className="muted">Reporter details are private and visible to administrators only.</p>
              {reports.length === 0 ? (
                <p style={{ color: "var(--text-3)", margin: 0 }}>No reports submitted.</p>
              ) : (
                <div className="tg-list">
                  {reports.map((r) => (
                    <article className="tg-list-row" key={r.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <strong>{r.content_title || "Reported content"}</strong>
                        <span className="tg-badge">{r.status}</span>
                      </div>
                      <div style={{ fontSize: 13, color: "var(--text-2)" }}>
                        <b>Reporter:</b> {r.user_name} ({r.phone_number}) · <b>Reason:</b> {r.reason}
                      </div>
                      {r.details && <div style={{ fontSize: 13, color: "var(--text-3)" }}>{r.details}</div>}
                      <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                        <button
                          type="button"
                          className="tg-btn-secondary"
                          onClick={() => updateReportStatus(r.id, "reviewed")}
                        >
                          Mark Reviewed
                        </button>
                        <button
                          type="button"
                          className="tg-btn-primary"
                          style={{ padding: "8px 14px", fontSize: 13 }}
                          onClick={() => updateReportStatus(r.id, "resolved")}
                        >
                          Resolve
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="tg-card">
              <h2>Videos ({videos.length})</h2>
              <div className="tg-list">
                {videos.length === 0 ? (
                  <p style={{ color: "var(--text-3)", margin: 0 }}>No videos uploaded yet.</p>
                ) : (
                  videos.map((v) => (
                    <div className="tg-list-row" key={v.id}>
                      <div className="tg-list-row-info">
                        <strong>{v.title}</strong>
                        <small>{new Date(v.created_at).toLocaleString()}</small>
                      </div>
                      <button type="button" className="tg-btn-danger" onClick={() => removeItem("videos", v.id)}>
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="tg-card">
              <h2>Photos ({gallery.length})</h2>
              <div className="tg-list">
                {gallery.length === 0 ? (
                  <p style={{ color: "var(--text-3)", margin: 0 }}>No photos uploaded yet.</p>
                ) : (
                  gallery.map((g) => (
                    <div className="tg-list-row" key={g.id}>
                      <div className="tg-list-row-info">
                        <strong>{g.title || "Photo"}</strong>
                        <small>{new Date(g.created_at).toLocaleString()}</small>
                      </div>
                      <button type="button" className="tg-btn-danger" onClick={() => removeItem("gallery", g.id)}>
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="tg-card">
              <h2>Text Posts ({posts.length})</h2>
              <div className="tg-list">
                {posts.length === 0 ? (
                  <p style={{ color: "var(--text-3)", margin: 0 }}>No text posts yet.</p>
                ) : (
                  posts.map((p) => (
                    <div className="tg-list-row" key={p.id}>
                      <div className="tg-list-row-info">
                        <strong>{p.title}</strong>
                        <small>{new Date(p.created_at).toLocaleString()}</small>
                      </div>
                      <button type="button" className="tg-btn-danger" onClick={() => removeItem("posts", p.id)}>
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
