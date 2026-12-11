import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ReportForm from "@/components/ReportForm";

export const revalidate = 20;

export default async function VideosPage() {
  const { data } = await supabase
    .from("videos")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: true });

  return (
    <main className="tg-subpage">
      <Link href="/" className="tg-back-link">
        ← Back to channel
      </Link>
      <h1 style={{ margin: "0 0 6px" }}>Shared Videos</h1>
      <p style={{ margin: 0, color: "var(--text-2)" }}>Oldest to newest video broadcasts</p>
      <div className="tg-card-grid">
        {(data || []).map((v) => (
          <article className="tg-card" key={v.id}>
            {v.video_url ? (
              <video
  src={v.video_url}
  controls
  controlsList="nodownload noplaybackrate"
  disablePictureInPicture
  preload="metadata"
  playsInline
/>
            ) : (
              v.thumbnail_url && <img src={v.thumbnail_url} alt={v.title} />
            )}
            <strong>
              <Link href={`/videos/${v.slug}`}>{v.title}</Link>
            </strong>
            {v.description && <p style={{ margin: 0, color: "var(--text-2)", fontSize: 13.5 }}>{v.description}</p>}
            <ReportForm contentId={v.id} contentType="video" contentTitle={v.title} />
          </article>
        ))}
      </div>
    </main>
  );
}
