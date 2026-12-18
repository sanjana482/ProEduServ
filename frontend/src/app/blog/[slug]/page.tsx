"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Calendar, Eye, UserRound } from "lucide-react";
import { API_URL } from "../../lib/api";
import { formatViews } from "../../lib/formatViews";
import JsonLd from "../../components/JsonLd";

export default function BlogDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || "");
  const [post, setPost] = useState<any>(null);
  const [views, setViews] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    fetch(`${API_URL}/blogs/${slug}/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setPost(d);
        if (d && typeof d.views === "number") setViews(d.views);
        if (d && typeof document !== "undefined") {
          document.title = d.seo_title || d.title || "Blog | ProEduServ";
          if (d.seo_description || d.excerpt) {
            let meta = document.querySelector('meta[name="description"]');
            if (!meta) {
              meta = document.createElement("meta");
              meta.setAttribute("name", "description");
              document.head.appendChild(meta);
            }
            meta.setAttribute("content", d.seo_description || d.excerpt);
          }
        }
      })
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!slug || !post) return;
    const w = window as unknown as { __pesViewTracked?: Set<string> };
    w.__pesViewTracked = w.__pesViewTracked || new Set<string>();
    const loadKey = `blog:${slug}`;
    if (w.__pesViewTracked.has(loadKey)) return;
    w.__pesViewTracked.add(loadKey);

    let cancelled = false;
    fetch("/api/track-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "blog", slug }),
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        if (typeof d.views === "number") {
          setViews(d.views);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug, post?.id]);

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
    ...(post.image_url ? { image: post.image_url } : {}),
    author: { "@type": "Person", name: post.author_name || "ProEduServ Editorial" },
    publisher: {
      "@type": "Organization",
      name: "ProEduServ",
      url: "https://www.proeduserv.com",
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.proeduserv.com/blog/${slug}`,
    },
    datePublished: post.created_at,
    dateModified: post.updated_at || post.created_at,
  };

  return (
    <article className="max-w-4xl mx-auto px-4 md:px-6 py-10 space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <JsonLd
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" },
          { name: post.title, url: `/blog/${slug}` },
        ]}
      />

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
        {post.excerpt && (
          <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">{post.excerpt}</p>
        )}
        <div className="flex flex-wrap items-center gap-4 text-xs text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5 text-primary" /> {post.author_name || "ProEduServ Editorial"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-primary" /> {new Date(post.created_at).toLocaleDateString("en-IN")}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-0.5 font-bold text-primary"
            title={`${views.toLocaleString("en-IN")} views`}
          >
            <Eye className="h-3.5 w-3.5 text-secondary" />
            {views === 1 ? "1 view" : `${formatViews(views)} views`}
          </span>
        </div>
      </header>

      {post.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image_url} alt={post.title} className="w-full max-h-[420px] object-cover rounded-3xl border border-outline-variant/40" />
      )}

      <div
        className="rounded-3xl border border-outline-variant/50 bg-white p-6 sm:p-8 text-sm sm:text-base leading-relaxed text-on-surface space-y-4 [&_h1]:font-serif [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-primary [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-primary [&_h2]:pt-3 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-primary [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-secondary [&_a]:font-semibold [&_a]:underline [&_img]:rounded-2xl [&_img]:max-w-full [&_img]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:my-4 [&_table]:text-xs sm:[&_table]:text-sm [&_th]:bg-primary [&_th]:text-white [&_th]:p-3 [&_th]:text-left [&_td]:border [&_td]:border-purple-100 [&_td]:p-3"
        dangerouslySetInnerHTML={{
          __html: /<[a-z][\s\S]*>/i.test(String(post.body || ""))
            ? String(post.body || "")
            : String(post.body || "").replace(/\n/g, "<br />"),
        }}
      />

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
