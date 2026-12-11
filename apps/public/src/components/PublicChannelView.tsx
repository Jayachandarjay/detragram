"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChannelProfile } from "@/lib/supabase";
import { Ic } from "@/components/Icons";
import PostBody from "@/components/PostBody";
import ReportForm from "@/components/ReportForm";
import LocalTime from "@/components/LocalTime";

export type PublicEntry = {
  id: string;
  type: "video" | "post" | "photo";
  title: string;
  description: string;
  date: string;
  video_url?: string;
  stream_uid?: string;
  image_url?: string;
  slug?: string;
};

type MediaTab = "all" | "photo" | "video" | "post";

function dateGroupLabel(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const itemDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((today - itemDay) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function PublicChannelView({
  entries,
  profile,
  cfSubdomain,
}: {
  entries: PublicEntry[];
  profile: ChannelProfile;
  cfSubdomain?: string;
}) {
  const [activeTab, setActiveTab] = useState<MediaTab>("all");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showJumpBtn, setShowJumpBtn] = useState(false);

  const streamRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const savedMute = window.localStorage.getItem("detragram_muted");
    if (savedMute === "1") setMuted(true);
  }, []);

  function toggleMute() {
    setMuted((prev) => {
      const next = !prev;
      window.localStorage.setItem("detragram_muted", next ? "1" : "0");
      return next;
    });
  }

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    bottomRef.current?.scrollIntoView({ behavior });
  }

  function handleScroll() {
    const el = streamRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowJumpBtn(distance > 220);
  }

  const counts = useMemo(
    () => ({
      all: entries.length,
      photo: entries.filter((x) => x.type === "photo").length,
      video: entries.filter((x) => x.type === "video").length,
      post: entries.filter((x) => x.type === "post").length,
    }),
    [entries]
  );

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (activeTab !== "all" && item.type !== activeTab) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [entries, activeTab, search]);

  // Auto-scroll to latest (bottom) on initial load and tab switches
  useEffect(() => {
    requestAnimationFrame(() => scrollToBottom("auto"));
  }, [activeTab]);

  const initial = (profile.channel_name || "D").trim().charAt(0).toUpperCase();

  return (
    <main className="tg-shell">
      {sidebarOpen && <div className="tg-drawer-backdrop" onClick={() => setSidebarOpen(false)} />}

      <aside className={`tg-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="tg-brand-row">
          <div className="tg-brand-logo">
            <Ic.Brand size={22} />
            <span>Detragram</span>
          </div>
          <button
            type="button"
            className="tg-icon-btn tg-mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <Ic.Close size={18} />
          </button>
        </div>

        <div className="tg-profile-card">
          <div className="tg-profile-top">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.channel_name} className="tg-avatar-lg" />
            ) : (
              <div className="tg-avatar-lg tg-avatar-fallback">{initial}</div>
            )}
            <div className="tg-profile-meta">
              <div className="tg-profile-name">
                <span>{profile.channel_name}</span>
                {profile.verified && <Ic.Verified size={15} />}
              </div>
              <span className="tg-profile-handle">{profile.handle}</span>
              <span className="tg-badge">{profile.badge_text || "Broadcast Channel"}</span>
            </div>
          </div>
          {profile.bio && <p className="tg-profile-bio">{profile.bio}</p>}
        </div>

        <div className="tg-filter-grid" role="tablist" aria-label="Filter channel media">
          {(
            [
              { id: "all", label: "All", count: counts.all },
              { id: "photo", label: "Photos", count: counts.photo },
              { id: "video", label: "Videos", count: counts.video },
              { id: "post", label: "Posts", count: counts.post },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tg-filter-tab ${activeTab === tab.id ? "is-active" : ""}`}
              onClick={() => {
                setActiveTab(tab.id);
                setSidebarOpen(false);
              }}
            >
              <span className="tg-filter-label">{tab.label}</span>
              <span className="tg-filter-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <nav className="tg-nav" aria-label="Public channel navigation">
          <Link href="/about" className="tg-nav-item" onClick={() => setSidebarOpen(false)}>
            <Ic.Info size={18} />
            <span>About Channel</span>
          </Link>
          <Link href="/gallery" className="tg-nav-item" onClick={() => setSidebarOpen(false)}>
            <Ic.Image size={18} />
            <span>Shared Photos</span>
          </Link>
          <Link href="/videos" className="tg-nav-item" onClick={() => setSidebarOpen(false)}>
            <Ic.Video size={18} />
            <span>Shared Videos</span>
          </Link>
        </nav>

        <div className="tg-sidebar-footer">
          <p className="tg-side-note">
            Official read-only broadcast feed. Older updates appear at the top; latest updates appear at
            the bottom.
          </p>
        </div>
      </aside>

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
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.channel_name} className="tg-avatar-sm" />
            ) : (
              <div className="tg-avatar-sm tg-avatar-fallback">{initial}</div>
            )}
            <div className="tg-header-title">
              <strong>
                <span>{profile.channel_name}</span>
                {profile.verified && <Ic.Verified size={15} />}
              </strong>
              <small>
                {counts.all} {counts.all === 1 ? "update" : "updates"} · {profile.badge_text || "Broadcast Channel"}
              </small>
            </div>
          </div>

          <label className="tg-search-box" aria-label="Search channel messages">
            <Ic.Search size={15} />
            <input
              type="search"
              placeholder="Search messages, media..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </header>

        <div className="tg-stream" ref={streamRef} onScroll={handleScroll}>
          <div className="tg-stream-inner">
            {visibleEntries.length === 0 ? (
              <div className="tg-empty">
                <h3>No updates yet</h3>
                <p>New broadcasts published by {profile.channel_name} will appear here.</p>
              </div>
            ) : (
              visibleEntries.map((item, idx) => {
                const currentDay = dateGroupLabel(item.date);
                const prevDay = idx > 0 ? dateGroupLabel(visibleEntries[idx - 1].date) : null;
                const showDate = currentDay !== prevDay;
                const isLatest = idx === visibleEntries.length - 1;

                return (
                  <div key={`${item.type}-${item.id}`} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {showDate && <div className="tg-date-pill">{currentDay}</div>}

                    <article className="tg-bubble">
                      <div className="tg-bubble-head">
                        <div className="tg-bubble-author">
                          <span>{profile.channel_name}</span>
                          {profile.verified && <Ic.Verified size={13} />}
                        </div>
                        <span className="tg-type-tag">
                          {item.type === "video" ? "Video" : item.type === "photo" ? "Photo" : "Post"}
                        </span>
                      </div>

                      {item.type === "photo" && item.image_url && (
                        <div className="tg-bubble-media">
                          <img src={item.image_url} alt={item.description || item.title} loading="lazy" />
                        </div>
                      )}

                      {item.type === "video" && (
                        <div className="tg-bubble-media">
                          {item.video_url ? (
<video
  src={item.video_url}
  controls
  controlsList="nodownload noplaybackrate"
  disablePictureInPicture
  onContextMenu={(e) => e.preventDefault()}
  preload="metadata"
  playsInline
/>                          ) : item.stream_uid && cfSubdomain ? (
                            <iframe
                              loading="lazy"
                              src={`https://${cfSubdomain}.cloudflarestream.com/${item.stream_uid}/iframe`}
                              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                              allowFullScreen
                              title={item.title}
                            />
                          ) : (
                            <div style={{ padding: 24, color: "var(--text-3)", fontSize: 13 }}>
                              Video playback is not configured yet.
                            </div>
                          )}
                        </div>
                      )}

                      <div className="tg-bubble-body">
                        {item.type === "post" && item.description !== item.title && (
                          <h3 className="tg-bubble-title">{item.title}</h3>
                        )}
                        <PostBody text={item.description || (item.type !== "photo" ? item.title : "")} />
                      </div>

                      <div className="tg-bubble-foot">
                        <ReportForm contentId={item.id} contentType={item.type} contentTitle={item.title} />
                        <span className="tg-time-stamp">
                          <LocalTime iso={item.date} timeOnly />
                          {isLatest && <span style={{ color: "var(--accent)", fontWeight: 600 }}> · Latest</span>}
                        </span>
                      </div>
                    </article>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {showJumpBtn && (
          <button type="button" className="tg-jump-latest" onClick={() => scrollToBottom("smooth")}>
            <Ic.ArrowDown size={15} />
            <span>Latest</span>
          </button>
        )}

        {/* Read-only public channel footer (NO Share Channel button) */}
        <footer className="tg-public-footer">
          <div className="tg-public-footer-inner">
            <div className="tg-footer-info">
              <strong>{profile.channel_name}</strong>
              <span>
                Public broadcast channel · {counts.all} {counts.all === 1 ? "update" : "updates"}
              </span>
            </div>

            <button
              type="button"
              className={`tg-mute-btn ${muted ? "is-muted" : ""}`}
              onClick={toggleMute}
              aria-pressed={muted}
            >
              {muted ? <Ic.BellOff size={16} /> : <Ic.Bell size={16} />}
              <span>{muted ? "Unmute Notifications" : "Mute Notifications"}</span>
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}
