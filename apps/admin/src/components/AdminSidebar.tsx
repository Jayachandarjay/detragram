"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase, ChannelProfile } from "@/lib/supabase";
import { Ic } from "@/components/Icons";

const PUBLIC_URL = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL || "http://localhost:3000";

export type MediaTab = "all" | "photo" | "video" | "post";

interface AdminSidebarProps {
  profile: ChannelProfile;
  open: boolean;
  onClose: () => void;
  counts?: { all: number; photo: number; video: number; post: number };
  activeTab?: MediaTab;
  onTabChange?: (tab: MediaTab) => void;
  pendingReports?: number;
}

export default function AdminSidebar({
  profile,
  open,
  onClose,
  counts,
  activeTab,
  onTabChange,
  pendingReports = 0,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  const initial = (profile.channel_name || "D").trim().charAt(0).toUpperCase();

  return (
    <>
      {open && <div className="tg-drawer-backdrop" onClick={onClose} />}
      <aside className={`tg-sidebar ${open ? "is-open" : ""}`}>
        <div className="tg-brand-row">
          <div className="tg-brand-logo">
            <Ic.Brand size={22} />
            <span>Detragram</span>
          </div>
          <button type="button" className="tg-icon-btn tg-mobile-only" onClick={onClose} aria-label="Close sidebar">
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
          <Link href="/profile" className="tg-edit-profile-btn" onClick={onClose}>
            <Ic.Edit size={14} />
            <span>Edit Channel Profile</span>
          </Link>
        </div>

        {counts && onTabChange && (
          <div className="tg-filter-grid" role="tablist" aria-label="Filter channel updates">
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
                  onTabChange(tab.id);
                  onClose();
                }}
              >
                <span className="tg-filter-label">{tab.label}</span>
                <span className="tg-filter-count">{tab.count}</span>
              </button>
            ))}
          </div>
        )}

        <nav className="tg-nav" aria-label="Admin navigation">
          <Link
            href="/compose"
            className={`tg-nav-item ${pathname === "/compose" ? "is-active" : ""}`}
            onClick={onClose}
          >
            <Ic.Message size={18} />
            <span>Channel Stream</span>
          </Link>
          <Link
            href="/dashboard"
            className={`tg-nav-item ${pathname === "/dashboard" ? "is-active" : ""}`}
            onClick={onClose}
          >
            <Ic.Dashboard size={18} />
            <span>Dashboard & Reports</span>
            {pendingReports > 0 && <span className="tg-nav-pill">{pendingReports}</span>}
          </Link>
          <Link
            href="/profile"
            className={`tg-nav-item ${pathname === "/profile" ? "is-active" : ""}`}
            onClick={onClose}
          >
            <Ic.User size={18} />
            <span>Edit Profile</span>
          </Link>
        </nav>

        <div className="tg-sidebar-footer">
          <a href={PUBLIC_URL} target="_blank" rel="noreferrer" className="tg-nav-item">
            <Ic.External size={17} />
            <span>View Public Channel</span>
          </a>
          <button type="button" onClick={logout} className="tg-nav-item tg-logout-btn">
            <Ic.Logout size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
