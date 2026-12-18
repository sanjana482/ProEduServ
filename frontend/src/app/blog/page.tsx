"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import JsonLd from "../components/JsonLd";
import { API_URL } from "../lib/api";
import { formatViews } from "../lib/formatViews";
import { ArrowRight, BookOpen, Calendar, Eye, Search } from "lucide-react";

export default function BlogListPage() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/blogs/${category ? `?category=${encodeURIComponent(category)}` : ""}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { results: [] }))
      .then((d) => setBlogs(d.results || []))
      .catch(() => setBlogs([]))
      .finally(() => setLoading(false));
  }, [category]);

  const filtered = q.trim()
    ? blogs.filter((b) => `${b.title} ${b.excerpt} ${b.category}`.toLowerCase().includes(q.toLowerCase()))
    : blogs;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 space-y-8">
      <JsonLd
        pageSchema={{
          type: "Blog",
          name: "ProEduServ Admissions Blog & Guides",
          url: "/blog",
          description: "Expert insights on Boarding Schools, Engineering entrance exams, MBA cutoffs, and campus comparisons.",
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" },
        ]}
      />
      <div className="rounded-3xl bg-gradient-to-r from-on-primary-fixed via-primary to-primary-container p-8 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase text-primary-fixed">
          <BookOpen className="h-3.5 w-3.5 text-secondary-container" /> ProEduServ Editorial
        </span>
        <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-bold">Admissions Blog &amp; Guides</h1>
        <p className="mt-2 text-sm text-primary-fixed/85 max-w-2xl">
          Expert insights on Boarding Schools, Engineering entrance exams, MBA cutoffs, and campus comparisons.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {["", "Boarding Schools", "Engineering", "Management"].map((cat) => (
            <button
              key={cat || "all"}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                category === cat
                  ? "bg-primary text-white shadow-sm"
                  : "bg-surface-container-low text-primary hover:bg-surface-container"
              }`}
            >
              {cat || "All Articles"}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search articles..."
            className="h-10 w-full rounded-xl border border-outline-variant bg-white pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-surface-container animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-outline-variant/50 bg-white p-12 text-center text-sm text-on-surface-variant">
          No published blog posts yet. Super Admin can publish or schedule posts from the Admin Panel.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <Link
              key={b.id}
              href={`/blog/${b.slug}`}
              className="hover-lift flex flex-col justify-between rounded-2xl border border-outline-variant/50 bg-white overflow-hidden shadow-sm"
            >
              <div>
                {b.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.image_url} alt={b.title} className="h-44 w-full object-cover" />
                ) : (
                  <div className="h-36 bg-gradient-to-br from-surface-container to-surface-container-highest flex items-center justify-center text-primary/30">
                    <BookOpen className="h-10 w-10" />
                  </div>
                )}
                <div className="p-5">
                  {b.category && (
                    <span className="inline-block rounded-full bg-primary-fixed px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                      {b.category}
                    </span>
                  )}
                  <h2 className="mt-2 font-serif text-xl font-bold text-primary line-clamp-2">{b.title}</h2>
                  {b.excerpt && <p className="mt-2 text-xs text-on-surface-variant line-clamp-3">{b.excerpt}</p>}
                </div>
              </div>
              <div className="px-5 py-3 border-t border-outline-variant/40 flex items-center justify-between gap-2 text-xs text-on-surface-variant">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(b.created_at).toLocaleDateString("en-IN")}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-semibold text-primary"
                    title={`${Number(b.views || 0).toLocaleString("en-IN")} views`}
                  >
                    <Eye className="h-3.5 w-3.5 text-secondary" />
                    {Number(b.views || 0) === 1 ? "1 view" : `${formatViews(Number(b.views || 0))} views`}
                  </span>
                </div>
                <span className="font-bold text-secondary inline-flex items-center gap-1">
                  Read <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
