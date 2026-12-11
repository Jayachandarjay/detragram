"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, ChannelProfile, DEFAULT_PROFILE, fetchChannelProfile } from "@/lib/supabase";
import AdminSidebar from "@/components/AdminSidebar";
import { Ic } from "@/components/Icons";

export default function AdminProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ChannelProfile>(DEFAULT_PROFILE);
  const [channelName, setChannelName] = useState(DEFAULT_PROFILE.channel_name);
  const [handle, setHandle] = useState(DEFAULT_PROFILE.handle);
  const [bio, setBio] = useState(DEFAULT_PROFILE.bio);
  const [badgeText, setBadgeText] = useState(DEFAULT_PROFILE.badge_text);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [verified, setVerified] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "bad"; text: string } | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user || data.user.app_metadata?.role !== "admin") {
        router.replace("/");
        return;
      }
      const p = await fetchChannelProfile();
      setProfile(p);
      setChannelName(p.channel_name);
      setHandle(p.handle);
      setBio(p.bio);
      setBadgeText(p.badge_text);
      setAvatarUrl(p.avatar_url || "");
      setVerified(p.verified);
    })();
  }, [router]);

  async function handleAvatarUpload(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "bad", text: "Please select an image file for the avatar." });
      return;
    }
    setUploadingAvatar(true);
    setStatus(null);
    try {
      const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
      const path = `avatars/${Date.now()}-${cleanName}`;
      const { error } = await supabase.storage
        .from("creator-images")
        .upload(path, file, { cacheControl: "3600", upsert: true });
      if (error) throw error;
      const publicUrl = supabase.storage.from("creator-images").getPublicUrl(path).data.publicUrl;
      setAvatarUrl(publicUrl);
      setStatus({ type: "ok", text: "Avatar uploaded. Click Save Changes to update your channel." });
    } catch (err) {
      setStatus({
        type: "bad",
        text: err instanceof Error ? err.message : "Could not upload avatar.",
      });
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const normalizedHandle = handle.trim().startsWith("@")
        ? handle.trim()
        : `@${handle.trim().replace(/^@+/, "")}`;

      const payload: ChannelProfile = {
        id: 1,
        channel_name: channelName.trim() || "Detragram",
        handle: normalizedHandle || "@detragram",
        bio: bio.trim(),
        avatar_url: avatarUrl.trim(),
        verified,
        badge_text: badgeText.trim() || "Broadcast Channel",
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase.from("channel_profile").upsert(payload, { onConflict: "id" });
      if (error) throw error;

      setProfile(payload);
      setHandle(payload.handle);
      setStatus({ type: "ok", text: "Channel profile saved and synced to the public channel." });
    } catch (err) {
      setStatus({
        type: "bad",
        text: err instanceof Error ? err.message : "Failed to save channel profile.",
      });
    } finally {
      setSaving(false);
    }
  }

  const previewInitial = (channelName || "D").trim().charAt(0).toUpperCase();

  return (
    <main className="tg-shell">
      <AdminSidebar profile={profile} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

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
              <strong>Edit Channel Profile</strong>
              <small>Customize how your channel appears on both Admin and Public pages</small>
            </div>
          </div>
        </header>

        <div className="tg-page-scroll">
          <div className="tg-container">
            {/* Live preview card */}
            <section className="tg-card">
              <h2>Live Channel Preview</h2>
              <p className="muted">This is how visitors see your channel identity in the sidebar and header.</p>
              <div className="tg-profile-card" style={{ maxWidth: 420 }}>
                <div className="tg-profile-top">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={channelName} className="tg-avatar-lg" />
                  ) : (
                    <div className="tg-avatar-lg tg-avatar-fallback">{previewInitial}</div>
                  )}
                  <div className="tg-profile-meta">
                    <div className="tg-profile-name">
                      <span>{channelName || "Detragram"}</span>
                      {verified && <Ic.Verified size={15} />}
                    </div>
                    <span className="tg-profile-handle">{handle || "@detragram"}</span>
                    <span className="tg-badge">{badgeText || "Broadcast Channel"}</span>
                  </div>
                </div>
                {bio && <p className="tg-profile-bio">{bio}</p>}
              </div>
            </section>

            {/* Profile editor form */}
            <form className="tg-card" onSubmit={saveProfile}>
              <h2>Channel Identity</h2>
              <p className="muted">Update your channel name, avatar, handle, and bio.</p>

              <div className="tg-field">
                <label>Channel Avatar</label>
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => handleAvatarUpload(e.target.files?.[0] || null)}
                  />
                  <button
                    type="button"
                    className="tg-btn-secondary"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    <Ic.Upload size={15} />
                    <span>{uploadingAvatar ? "Uploading..." : "Upload Avatar Image"}</span>
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      className="tg-btn-danger"
                      onClick={() => setAvatarUrl("")}
                    >
                      Remove Avatar
                    </button>
                  )}
                </div>
              </div>

              <div className="tg-field">
                <label htmlFor="prof-avatar-url">Or Avatar Image URL</label>
                <input
                  id="prof-avatar-url"
                  className="tg-input"
                  type="url"
                  placeholder="https://..."
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                />
              </div>

              <div className="tg-field">
                <label htmlFor="prof-name">Channel Name</label>
                <input
                  id="prof-name"
                  className="tg-input"
                  required
                  maxLength={80}
                  value={channelName}
                  onChange={(e) => setChannelName(e.target.value)}
                />
              </div>

              <div className="tg-field">
                <label htmlFor="prof-handle">Channel Handle</label>
                <input
                  id="prof-handle"
                  className="tg-input"
                  required
                  maxLength={50}
                  placeholder="@detragram"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                />
              </div>

              <div className="tg-field">
                <label htmlFor="prof-badge">Channel Badge Label</label>
                <input
                  id="prof-badge"
                  className="tg-input"
                  maxLength={40}
                  placeholder="Broadcast Channel"
                  value={badgeText}
                  onChange={(e) => setBadgeText(e.target.value)}
                />
              </div>

              <div className="tg-field">
                <label htmlFor="prof-bio">Channel Bio / Description</label>
                <textarea
                  id="prof-bio"
                  className="tg-textarea"
                  maxLength={400}
                  placeholder="Tell visitors what this channel shares..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <div className="tg-switch-row">
                <div>
                  <strong style={{ display: "block", fontSize: 14 }}>Verified Checkmark Badge</strong>
                  <small style={{ color: "var(--text-3)" }}>
                    Display the sky-blue verified badge next to your channel name
                  </small>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={verified}
                  className={`tg-switch ${verified ? "is-on" : ""}`}
                  onClick={() => setVerified(!verified)}
                />
              </div>

              {status && (
                <div className={`tg-status-toast ${status.type}`} style={{ marginBottom: 16 }}>
                  {status.text}
                </div>
              )}

              <button type="submit" className="tg-btn-primary" disabled={saving}>
                {saving ? "Saving changes..." : "Save Profile Changes"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
