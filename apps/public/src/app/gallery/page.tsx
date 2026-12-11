import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ReportForm from "@/components/ReportForm";

export const revalidate = 20;

export default async function GalleryPage() {
  const { data } = await supabase
    .from("gallery")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: true });

  return (
    <main className="tg-subpage">
      <Link href="/" className="tg-back-link">
        ← Back to channel
      </Link>
      <h1 style={{ margin: "0 0 6px" }}>Shared Photos</h1>
      <p style={{ margin: 0, color: "var(--text-2)" }}>Oldest to newest photo updates</p>
      <div className="tg-card-grid">
        {(data || []).map((p) => (
          <article className="tg-card" key={p.id}>
            {p.image_url && <img src={p.image_url} alt={p.title || "Photo"} loading="lazy" />}
            <strong>{p.title || "Photo"}</strong>
            {p.description && <p style={{ margin: 0, color: "var(--text-2)", fontSize: 13.5 }}>{p.description}</p>}
            <ReportForm contentId={p.id} contentType="photo" contentTitle={p.title || "Photo"} />
          </article>
        ))}
      </div>
    </main>
  );
}
