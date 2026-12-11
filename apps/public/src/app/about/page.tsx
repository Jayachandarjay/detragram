import Link from "next/link";
import { fetchChannelProfile } from "@/lib/supabase";
import { Ic } from "@/components/Icons";

export const revalidate = 30;

export default async function AboutPage() {
  const profile = await fetchChannelProfile();
  const initial = (profile.channel_name || "D").trim().charAt(0).toUpperCase();

  return (
    <main className="tg-subpage">
      <Link href="/" className="tg-back-link">
        ← Back to {profile.channel_name}
      </Link>
      <section className="tg-card" style={{ maxWidth: 640 }}>
        <div className="tg-profile-top">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.channel_name} className="tg-avatar-lg" />
          ) : (
            <div className="tg-avatar-lg tg-avatar-fallback">{initial}</div>
          )}
          <div className="tg-profile-meta">
            <div className="tg-profile-name" style={{ fontSize: 20 }}>
              <span>{profile.channel_name}</span>
              {profile.verified && <Ic.Verified size={18} />}
            </div>
            <span className="tg-profile-handle">{profile.handle}</span>
            <span className="tg-badge">{profile.badge_text}</span>
          </div>
        </div>
        <p style={{ margin: "12px 0 0", color: "var(--text-2)", whiteSpace: "pre-wrap" }}>
          {profile.bio || "Official creator broadcast channel."}
        </p>
      </section>
    </main>
  );
}
