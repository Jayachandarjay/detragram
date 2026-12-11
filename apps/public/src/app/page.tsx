import { supabase, fetchChannelProfile } from "@/lib/supabase";
import PublicChannelView, { PublicEntry } from "@/components/PublicChannelView";

export const revalidate = 15;

export default async function HomePage() {
  const [profile, v, p, g] = await Promise.all([
    fetchChannelProfile(),
    supabase
      .from("videos")
      .select("id,title,slug,description,video_url,stream_uid,published_at,created_at")
      .eq("status", "published")
      .order("created_at", { ascending: true }),
    supabase
      .from("posts")
      .select("id,title,slug,body,published_at,created_at")
      .eq("status", "published")
      .order("created_at", { ascending: true }),
    supabase
      .from("gallery")
      .select("id,title,image_url,description,created_at")
      .eq("status", "published")
      .order("created_at", { ascending: true }),
  ]);

  // Strict chronological order: oldest first (top), latest last (bottom)
  const entries: PublicEntry[] = [
    ...(v.data || []).map((x) => ({
      id: x.id,
      type: "video" as const,
      title: x.title,
      description: x.description || "",
      date: x.published_at || x.created_at,
      video_url: x.video_url || "",
      stream_uid: x.stream_uid || "",
      slug: x.slug,
    })),
    ...(p.data || []).map((x) => ({
      id: x.id,
      type: "post" as const,
      title: x.title,
      description: x.body || "",
      date: x.published_at || x.created_at,
      slug: x.slug,
    })),
    ...(g.data || []).map((x) => ({
      id: x.id,
      type: "photo" as const,
      title: x.title || "Photo",
      description: x.description || "",
      date: x.created_at,
      image_url: x.image_url,
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const cfSubdomain = process.env.NEXT_PUBLIC_CF_STREAM_CUSTOMER_SUBDOMAIN;

  return <PublicChannelView entries={entries} profile={profile} cfSubdomain={cfSubdomain} />;
}
