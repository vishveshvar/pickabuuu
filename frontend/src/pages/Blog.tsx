import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { type BlogPost } from "@/data/blogPosts";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Calendar, Clock } from "lucide-react";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Blog() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [dbPosts, setDbPosts] = useState<BlogPost[]>([]);

  // Admin-authored posts from the API, merged with the built-in editorial posts.
  useEffect(() => {
    const fetchBlogPosts = () => {
      api.get<BlogPost[]>("/blog").then(r => setDbPosts(r ?? [])).catch(() => {});
    };
    fetchBlogPosts();
    window.addEventListener("focus", fetchBlogPosts);
    return () => window.removeEventListener("focus", fetchBlogPosts);
  }, []);

  const allSorted = useMemo(() => {
    const map = new Map<string, BlogPost>();
    dbPosts.forEach(p => {
      if (p && p.slug) {
        const existing = map.get(p.slug);
        map.set(p.slug, {
          ...existing,
          ...p,
          image: p.image || existing?.image || "https://images.unsplash.com/photo-1543589077-47d81606c1bf?auto=format&fit=crop&w=800&q=80"
        });
      }
    });
    return [...map.values()].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [dbPosts]);

  const CATEGORIES = useMemo(
    () => ["All", ...Array.from(new Set(allSorted.map(p => p.category).filter(Boolean)))],
    [allSorted]
  );

  const sorted = useMemo(
    () => activeCategory === "All" ? allSorted : allSorted.filter(p => p.category === activeCategory),
    [activeCategory, allSorted]
  );
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title="The Pickabuuu Journal"
        description="Guides to graceful gifting, Indian celebration traditions, and the art of receiving with joy."
      />
      <SiteHeader />

      {/* Hero */}
      <section className="relative bg-gradient-ink overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-20 md:py-24 text-center relative">
          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5">
            Stories &amp; Guides
          </p>
          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-3xl sm:text-5xl md:text-6xl block">The Pickabuuu</span>
            <span className="font-accent italic text-accent text-3xl sm:text-5xl md:text-6xl">Journal.</span>
          </h1>
          <p className="text-primary-foreground/60 font-light text-base max-w-lg mx-auto">
            Guides to graceful gifting, Indian celebration traditions, and the art of receiving with joy.
          </p>
          <div className="flex items-center justify-center gap-5 mt-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
        </div>
      </section>

      {/* Categories */}
      <div className="border-b border-border bg-background">
        <div className="container max-w-6xl">
          <div className="flex gap-0 overflow-x-auto scrollbar-hide">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 px-5 py-4 text-[11px] uppercase tracking-[0.28em] border-r border-border transition-colors ${
                  activeCategory === cat
                    ? "text-primary bg-secondary/60 font-semibold"
                    : "text-muted-foreground hover:text-primary hover:bg-secondary/40"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      {sorted.length > 0 && <section className="container max-w-6xl pb-24 pt-16">
        <div className="mb-10">
          <div className="text-[11px] uppercase tracking-[0.32em] text-accent mb-3">All Articles</div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
          {sorted.map(post => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              className="group bg-background flex flex-col hover:bg-secondary/20 transition-colors"
            >
              <div className="aspect-[16/9] overflow-hidden bg-secondary">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <div className="text-[10px] uppercase tracking-[0.28em] text-accent mb-3">
                  {post.category}
                </div>
                <h3 className="font-display text-lg leading-[1.25] mb-3 group-hover:text-primary transition-colors flex-1">
                  {post.title}
                </h3>
                <p className="text-muted-foreground text-sm font-light leading-relaxed mb-5 line-clamp-2">
                  {post.excerpt}
                </p>
                <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(post.date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {post.readTime} min
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>}

      <SiteFooter />
    </div>
  );
}
