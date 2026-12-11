import Link from "next/link";
import { supabase } from "@/lib/supabase";

export const revalidate = 20;

export default async function PostsPage() {
  const { data } = await supabase
    .from("posts")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: true });

  return (
    <main className="tg-subpage">
      <Link href="/" className="tg-back-link">
        ← Back to channel
      </Link>
      <h1 style={{ margin: "0 0 6px" }}>Posts & Updates</h1>
      <div className="tg-card-grid">
        {(data || []).map((p) => (
          <article className="tg-card" key={p.id}>
            <strong>
              <Link href={`/posts/${p.slug}`}>{p.title}</Link>
            </strong>
            <p style={{ margin: 0, color: "var(--text-2)", fontSize: 13.5 }}>{p.body.slice(0, 220)}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
