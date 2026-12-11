"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, ChannelProfile, DEFAULT_PROFILE, fetchChannelProfile } from "@/lib/supabase";
import AdminSidebar, { MediaTab } from "@/components/AdminSidebar";
import { Ic } from "@/components/Icons";

type FeedItem = {
  id: string;
  rawId: string;
  table: "videos" | "posts" | "gallery";
  kind: "video" | "post" | "photo";
  title: string;
  body: string;
  created: string;
  imageUrl?: string;
  videoUrl?: string;
  streamUid?: string;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function AdminChannelComposer() {
  const router = useRouter();
  const [profile, setProfile] = useState<ChannelProfile>(DEFAULT_PROFILE);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [pendingReports, setPendingReports] = useState(0);
  const [activeTab, setActiveTab] = useState<MediaTab>("all");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Inline composer state (zero popups!)
  const [text, setText] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "bad"; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [showJumpBtn, setShowJumpBtn] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const cfSubdomain = process.env.NEXT_PUBLIC_CF_STREAM_CUSTOMER_SUBDOMAIN;

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user || data.user.app_metadata?.role !== "admin") {
        router.replace("/");
        return;
      }
      const [prof] = await Promise.all([fetchChannelProfile(), loadFeed(), loadPendingCount()]);
      setProfile(prof);
    })();
  }, [router]);

  // Clean up object URL when attachment changes
  useEffect(() => {
    if (!attachedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(attachedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [attachedFile]);

  async function loadPendingCount() {
    const { count } = await supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    setPendingReports(count || 0);
  }

  async function loadFeed(shouldScroll = true) {
    const [v, p, g] = await Promise.all([
      supabase
        .from("videos")
        .select("id,title,description,video_url,stream_uid,published_at,created_at")
        .order("created_at", { ascending: true }),
      supabase
        .from("posts")
        .select("id,title,body,published_at,created_at")
        .order("created_at", { ascending: true }),
      supabase
        .from("gallery")
        .select("id,title,image_url,description,created_at")
        .order("created_at", { ascending: true }),
    ]);

    // Strict chronological order: oldest first (top), latest last (bottom)
    const combined: FeedItem[] = [
      ...(v.data || []).map((x) => ({
        id: `v-${x.id}`,
        rawId: x.id,
        table: "videos" as const,
        kind: "video" as const,
        title: x.title,
        body: x.description || "",
        created: x.published_at || x.created_at,
        videoUrl: x.video_url || "",
        streamUid: x.stream_uid || "",
      })),
      ...(p.data || []).map((x) => ({
        id: `p-${x.id}`,
        rawId: x.id,
        table: "posts" as const,
        kind: "post" as const,
        title: x.title,
        body: x.body || "",
        created: x.published_at || x.created_at,
      })),
      ...(g.data || []).map((x) => ({
        id: `g-${x.id}`,
        rawId: x.id,
        table: "gallery" as const,
        kind: "photo" as const,
        title: x.title || "Photo",
        body: x.description || "",
        created: x.created_at,
        imageUrl: x.image_url,
      })),
    ].sort((a, b) => new Date(a.created).getTime() - new Date(b.created).getTime());

    setFeed(combined);
    if (shouldScroll) {
      requestAnimationFrame(() => scrollToBottom("auto"));
    }
  }

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    bottomRef.current?.scrollIntoView({ behavior });
  }

  function handleScroll() {
    const el = streamRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowJumpBtn(distanceFromBottom > 220);
  }

  function triggerFilePicker(accept: string) {
    if (!fileInputRef.current) return;
    fileInputRef.current.accept = accept;
    fileInputRef.current.value = "";
    fileInputRef.current.click();
  }

  function selectFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setStatus({ type: "bad", text: "Please select a photo or video file." });
      return;
    }
    setStatus(null);
    setAttachedFile(file);
    setUploadProgress(0);
  }

  function removeAttachment() {
    setAttachedFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function publishBroadcast() {
    const trimmed = text.trim();
    if (!trimmed && !attachedFile) return;

    setBusy(true);
    setStatus(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("Session expired. Please sign in again.");

      if (attachedFile) {
        const cleanName = attachedFile.name.replace(/[^a-zA-Z0-9.-]/g, "-");
        const baseTitle = attachedFile.name.replace(/\.[^/.]+$/, "") || "Media Update";
        const isVideo = attachedFile.type.startsWith("video/");
        const folder = isVideo ? "videos" : "photos";
        const path = `${folder}/${Date.now()}-${cleanName}`;

        setUploadProgress(25);
        const { error: uploadErr } = await supabase.storage
          .from("creator-images")
          .upload(path, attachedFile, { cacheControl: "3600", upsert: false });

        if (uploadErr) throw uploadErr;
        setUploadProgress(75);

        const publicUrl = supabase.storage.from("creator-images").getPublicUrl(path).data.publicUrl;

        if (isVideo) {
          const slug =
            baseTitle
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "") +
            "-" +
            Date.now().toString().slice(-6);

          const { error: dbErr } = await supabase.from("videos").insert({
            title: trimmed ? trimmed.split("\n")[0].slice(0, 80) : baseTitle,
            slug,
            description: trimmed,
            video_url: publicUrl,
            stream_uid: "",
            status: "published",
            published_at: new Date().toISOString(),
          });
          if (dbErr) throw dbErr;
        } else {
          const { error: dbErr } = await supabase.from("gallery").insert({
            title: trimmed ? trimmed.split("\n")[0].slice(0, 80) : baseTitle,
            image_url: publicUrl,
            description: trimmed,
            status: "published",
          });
          if (dbErr) throw dbErr;
        }
        setUploadProgress(100);
      } else {
        const postTitle = trimmed.split("\n")[0].slice(0, 80);
        const slug =
          postTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") +
          "-" +
          Date.now().toString().slice(-6);

        const { error: dbErr } = await supabase.from("posts").insert({
          title: postTitle || "Update",
          slug,
          body: trimmed,
          status: "published",
          published_at: new Date().toISOString(),
        });
        if (dbErr) throw dbErr;
      }

      setText("");
      removeAttachment();
      await loadFeed(true);
      setStatus({ type: "ok", text: "Broadcast published to channel." });
      setTimeout(() => setStatus(null), 3000);
    } catch (err) {
      setStatus({
        type: "bad",
        text: err instanceof Error ? err.message : "Could not publish update.",
      });
    } finally {
      setBusy(false);
      setUploadProgress(0);
    }
  }

  async function deleteItem(item: FeedItem) {
    if (!confirm("Delete this broadcast from the channel?")) return;
    const { error } = await supabase.from(item.table).delete().eq("id", item.rawId);
    if (error) {
      setStatus({ type: "bad", text: error.message });
      return;
    }
    setFeed((prev) => prev.filter((x) => x.id !== item.id));
  }

  const counts = useMemo(
    () => ({
      all: feed.length,
      photo: feed.filter((x) => x.kind === "photo").length,
      video: feed.filter((x) => x.kind === "video").length,
      post: feed.filter((x) => x.kind === "post").length,
    }),
    [feed]
  );

  const visibleFeed = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feed.filter((item) => {
      if (activeTab !== "all" && item.kind !== activeTab) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.kind.toLowerCase().includes(q)
      );
    });
  }, [feed, activeTab, search]);

  useEffect(() => {
    requestAnimationFrame(() => scrollToBottom("auto"));
  }, [activeTab]);

  const initial = (profile.channel_name || "D").trim().charAt(0).toUpperCase();

  return (
    <main
      className="tg-shell"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) selectFile(dropped);
      }}
    >
      <AdminSidebar
        profile={profile}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        counts={counts}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingReports={pendingReports}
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
                {counts.all} {counts.all === 1 ? "broadcast" : "broadcasts"} · Oldest to newest
              </small>
            </div>
          </div>

          <label className="tg-search-box" aria-label="Search broadcasts">
            <Ic.Search size={15} />
            <input
              type="search"
              placeholder="Search messages, media..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </header>

        {dragging && <div className="tg-drop-banner">Drop photo or video to attach inline</div>}

        <div className="tg-stream" ref={streamRef} onScroll={handleScroll}>
          <div className="tg-stream-inner">
            {visibleFeed.length === 0 ? (
              <div className="tg-empty">
                <h3>No broadcasts yet</h3>
                <p>
                  Type a message or click the paperclip icon below to attach a photo or video inline.
                  New updates will appear here at the bottom.
                </p>
              </div>
            ) : (
              visibleFeed.map((item, idx) => {
                const currentDay = dateGroupLabel(item.created);
                const prevDay = idx > 0 ? dateGroupLabel(visibleFeed[idx - 1].created) : null;
                const showDate = currentDay !== prevDay;
                const isLatest = idx === visibleFeed.length - 1;

                return (
                  <div key={item.id} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {showDate && <div className="tg-date-pill">{currentDay}</div>}
                    <article className="tg-bubble">
                      <div className="tg-bubble-head">
                        <div className="tg-bubble-author">
                          <span>{profile.channel_name}</span>
                          <span className="tg-type-tag">
                            {item.kind === "video" ? "Video" : item.kind === "photo" ? "Photo" : "Post"}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="tg-bubble-delete"
                          onClick={() => deleteItem(item)}
                          title="Delete broadcast"
                        >
                          <Ic.Trash size={14} />
                          <span>Delete</span>
                        </button>
                      </div>

                      {item.kind === "photo" && item.imageUrl && (
                        <div className="tg-bubble-media">
                          <img src={item.imageUrl} alt={item.body || item.title} loading="lazy" />
                        </div>
                      )}

                      {item.kind === "video" && (
                        <div className="tg-bubble-media">
                          {item.videoUrl ? (
                            <video src={item.videoUrl} controls preload="metadata" playsInline />
                          ) : item.streamUid && cfSubdomain ? (
                            <iframe
                              src={`https://${cfSubdomain}.cloudflarestream.com/${item.streamUid}/iframe`}
                              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                              allowFullScreen
                              title={item.title}
                            />
                          ) : (
                            <div style={{ padding: 24, color: "var(--text-3)", fontSize: 13 }}>
                              Video source unavailable.
                            </div>
                          )}
                        </div>
                      )}

                      <div className="tg-bubble-body">
                        {item.kind === "post" && item.body !== item.title && (
                          <h3 className="tg-bubble-title">{item.title}</h3>
                        )}
                        {item.body ? (
                          <p className="tg-bubble-text">{item.body}</p>
                        ) : (
                          item.kind !== "photo" && <p className="tg-bubble-text">{item.title}</p>
                        )}
                      </div>

                      <div className="tg-bubble-foot">
                        <span>{formatTime(item.created)}</span>
                        {isLatest && <span style={{ color: "var(--accent)", fontWeight: 600 }}>· Latest</span>}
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

        {/* ZERO-POPUP INLINE COMPOSER */}
        <footer className="tg-composer-wrap">
          <div className="tg-composer-inner">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              style={{ display: "none" }}
              onChange={(e) => selectFile(e.target.files?.[0] || null)}
            />

            {status && (
              <div className={`tg-status-toast ${status.type}`}>
                <span>{status.text}</span>
                <button
                  type="button"
                  onClick={() => setStatus(null)}
                  style={{ border: 0, background: "transparent", cursor: "pointer", color: "inherit" }}
                >
                  <Ic.Close size={14} />
                </button>
              </div>
            )}

            {attachedFile && (
              <div className="tg-attach-strip">
                {previewUrl ? (
                  attachedFile.type.startsWith("video/") ? (
                    <video src={previewUrl} className="tg-attach-thumb" muted playsInline />
                  ) : (
                    <img src={previewUrl} alt="Attachment preview" className="tg-attach-thumb" />
                  )
                ) : (
                  <div className="tg-attach-thumb" />
                )}
                <div className="tg-attach-info">
                  <span className="tg-attach-name">{attachedFile.name}</span>
                  <span className="tg-attach-meta">
                    {attachedFile.type.startsWith("video/") ? "Video" : "Photo"} ·{" "}
                    {formatFileSize(attachedFile.size)}
                    {busy && uploadProgress > 0 ? ` · Uploading ${uploadProgress}%...` : " · Ready to broadcast"}
                  </span>
                  {busy && (
                    <div className="tg-progress-track">
                      <div className="tg-progress-fill" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="tg-icon-btn"
                  onClick={removeAttachment}
                  disabled={busy}
                  aria-label="Remove attachment"
                >
                  <Ic.Close size={16} />
                </button>
              </div>
            )}

            <div className="tg-composer-bar">
              <div className="tg-composer-tools">
                <button
                  type="button"
                  className="tg-icon-btn"
                  title="Attach photo or video"
                  aria-label="Attach photo or video"
                  disabled={busy}
                  onClick={() => triggerFilePicker("image/*,video/*")}
                >
                  <Ic.Clip size={19} />
                </button>
                <button
                  type="button"
                  className="tg-icon-btn"
                  title="Attach photo"
                  aria-label="Attach photo"
                  disabled={busy}
                  onClick={() => triggerFilePicker("image/*")}
                >
                  <Ic.Image size={19} />
                </button>
                <button
                  type="button"
                  className="tg-icon-btn"
                  title="Attach video"
                  aria-label="Attach video"
                  disabled={busy}
                  onClick={() => triggerFilePicker("video/*")}
                >
                  <Ic.Video size={19} />
                </button>
              </div>

              <textarea
                className="tg-composer-input"
                rows={1}
                placeholder={
                  attachedFile
                    ? "Add an optional caption..."
                    : `Broadcast a message to ${profile.channel_name}...`
                }
                value={text}
                disabled={busy}
                onChange={(e) => setText(e.target.value)}
                onPaste={(e) => {
                  const file = e.clipboardData.files?.[0];
                  if (file && (file.type.startsWith("image/") || file.type.startsWith("video/"))) {
                    selectFile(file);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    publishBroadcast();
                  }
                }}
              />

              <button
                type="button"
                className="tg-send-btn"
                aria-label="Broadcast update"
                disabled={busy || (!text.trim() && !attachedFile)}
                onClick={publishBroadcast}
              >
                <Ic.Send size={18} />
              </button>
            </div>
          </div>
        </footer>
      </section>
    </main>
  );
}
