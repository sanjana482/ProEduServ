"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, UserRound } from "lucide-react";
import { API_URL } from "../../lib/api";

export default function BlogDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    fetch(`${API_URL}/blogs/${slug}/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPost(d))
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm font-bold text-primary">Loading article...</div>;
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-primary">Article Not Found</h1>
        <Link href="/blog" className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>
      </div>
    );
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.seo_title || post.title,
    description: post.seo_description || post.excerpt,
    author: { "@type": "Person", name: post.author_name || "ProEduServ Editorial" },
    datePublished: post.created_at,
  };

  return (
    <article className="max-w-4xl mx-auto px-4 md:px-6 py-10 space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <Link href="/blog" className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to All Articles
      </Link>

      <header className="space-y-3">
        {post.category && (
          <span className="inline-block rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-primary">
            {post.category}
          </span>
        )}
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-primary leading-tight">{post.title}</h1>
        <div className="flex flex-wrap items-center gap-4 text-xs text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5 text-primary" /> {post.author_name || "ProEduServ Editorial"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-primary" /> {new Date(post.created_at).toLocaleDateString("en-IN")}
          </span>
        </div>
      </header>

      {post.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image_url} alt={post.title} className="w-full max-h-[420px] object-cover rounded-3xl border border-outline-variant/40" />
      )}

      <div className="rounded-3xl border border-outline-variant/50 bg-white p-6 sm:p-8 text-sm sm:text-base leading-relaxed text-on-surface whitespace-pre-line">
        {post.body}
      </div>

      <div className="rounded-3xl bg-gradient-to-r from-primary to-primary-container p-6 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-2xl font-bold">Need help shortlisting schools or colleges?</h3>
          <p className="text-xs text-primary-fixed-dim">Speak with a ProEduServ admission counselor for free guidance.</p>
        </div>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("proeduserv-counsellor"))}
          className="rounded-xl bg-secondary-container px-5 py-3 text-xs font-bold text-white shadow-md"
        >
          Talk to Counselor
        </button>
      </div>
    </article>
  );
}
