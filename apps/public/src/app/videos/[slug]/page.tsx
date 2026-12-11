import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import ReportForm from "@/components/ReportForm";

export const revalidate = 30;

export default async function VideoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data: v } = await supabase
    .from("videos")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (!v) notFound();

  const cfSubdomain = process.env.NEXT_PUBLIC_CF_STREAM_CUSTOMER_SUBDOMAIN;

  return (
    <main className="tg-subpage">
      <Link href="/videos" className="tg-back-link">
        ← Back to Videos
      </Link>
      <article className="tg-card">
        <h1 style={{ margin: 0 }}>{v.title}</h1>
        {v.description && <p style={{ margin: 0, color: "var(--text-2)" }}>{v.description}</p>}
        <div className="tg-bubble-media" style={{ borderRadius: 12 }}>
          {v.video_url ? (
            <video src={v.video_url} controls playsInline />
          ) : v.stream_uid && cfSubdomain ? (
            <iframe
              src={`https://${cfSubdomain}.cloudflarestream.com/${v.stream_uid}/iframe`}
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
              allowFullScreen
              title={v.title}
            />
          ) : (
            <div style={{ padding: 24, color: "var(--text-3)" }}>Video source unavailable.</div>
          )}
        </div>
        <ReportForm contentId={v.id} contentType="video" contentTitle={v.title} />
      </article>
    </main>
  );
}
