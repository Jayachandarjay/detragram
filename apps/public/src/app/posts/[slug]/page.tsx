import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ReportForm from "@/components/ReportForm";

export const revalidate = 30;

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: p } = await supabase
    .from("posts")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (!p) notFound();

  return (
    <main className="tg-subpage">
      <Link href="/posts" className="tg-back-link">
        ← Back to Posts
      </Link>
      <article className="tg-card">
        <h1 style={{ margin: 0 }}>{p.title}</h1>
        <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{p.body}</p>
        <ReportForm contentId={p.id} contentType="post" contentTitle={p.title} />
      </article>
    </main>
  );
}
