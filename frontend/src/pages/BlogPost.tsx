import { useEffect, useMemo, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { type BlogPost } from "@/data/blogPosts";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Calendar, Clock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function renderContent(content: string) {
  const paragraphs = content.split("\n\n");
  return paragraphs.map((para, i) => {
    if (para.startsWith("**") && para.endsWith("**")) {
      return (
        <h3 key={i} className="font-display text-xl mt-8 mb-3 text-foreground">
          {para.slice(2, -2)}
        </h3>
      );
    }
    // inline bold
    const parts = para.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, j) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={j} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
    return (
      <p key={i} className="text-foreground/80 font-light leading-[1.9] mb-5">
        {rendered}
      </p>
    );
  });
}

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const [dbPosts, setDbPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin posts (with full content) merged with the built-in editorial posts.
  useEffect(() => {
    const fetchPosts = () => {
      api.get<BlogPost[]>("/blog")
        .then(r => setDbPosts(r ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    };
    fetchPosts();
    window.addEventListener("focus", fetchPosts);
    return () => window.removeEventListener("focus", fetchPosts);
  }, []);

  const all = useMemo(() => {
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

  const post = all.find(p => p.slug === slug);
  const related = all.filter(p => p.slug !== slug).slice(0, 3);

  if (loading && !post) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="container max-w-3xl py-32 text-center text-muted-foreground">Loading…</div>
        <SiteFooter />
      </div>
    );
  }
  if (!post) return <Navigate to="/blog" replace />;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title={post.title}
        description={post.excerpt}
        image={post.image}
        type="article"
        article={{ publishedTime: post.date, author: post.author }}
      />
      <SiteHeader />

      {/* Hero image */}
      <div className="w-full aspect-[21/9] overflow-hidden bg-secondary max-h-[520px]">
        <img
          src={post.image}
          alt={post.title}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Article */}
      <article className="container max-w-3xl py-14">

        {/* Back */}
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-muted-foreground hover:text-primary mb-10 transition-colors"
        >
          <ArrowLeft className="h-3 w-3" /> Journal
        </Link>

        {/* Meta */}
        <div className="text-[10px] uppercase tracking-[0.32em] text-accent mb-5">
          {post.category}
        </div>

        <h1 className="font-display text-3xl md:text-5xl leading-[1.1] text-balance mb-6">
          {post.title}
        </h1>

        <p className="text-lg md:text-xl text-muted-foreground font-light leading-relaxed mb-8">
          {post.excerpt}
        </p>

        <div className="flex items-center gap-5 text-[11px] uppercase tracking-[0.24em] text-muted-foreground pb-10 border-b border-border mb-10">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3 w-3" />
            {formatDate(post.date)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-3 w-3" />
            {post.readTime} min read
          </span>
          <span>{post.author}</span>
        </div>

        {/* Content */}
        <div className="prose-pickabuuu">
          {renderContent(post.content)}
        </div>

        {/* CTA */}
        <div className="bg-secondary/40 border border-border p-8 text-center">
          <div className="text-[11px] uppercase tracking-[0.32em] text-accent mb-3">Begin</div>
          <h3 className="font-display text-2xl mb-3">Ready to create your wishlist?</h3>
          <p className="text-muted-foreground font-light mb-6 max-w-sm mx-auto text-sm">
            Join thousands of people celebrating with grace. Free to start, always.
          </p>
          <Button
            asChild
            className="rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 h-11 px-8 text-xs font-medium tracking-[0.22em] uppercase"
          >
            <Link to="/auth?mode=signup">Begin Your Wishlist</Link>
          </Button>
        </div>
      </article>

      {/* Related */}
      {related.length > 0 && (
        <section className="container max-w-6xl pb-24">
          <div className="mb-8">
            <div className="text-[11px] uppercase tracking-[0.32em] text-accent mb-2">Continue Reading</div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
            {related.map(p => (
              <Link
                key={p.slug}
                to={`/blog/${p.slug}`}
                className="group bg-background flex flex-col hover:bg-secondary/20 transition-colors"
              >
                <div className="aspect-[16/9] overflow-hidden bg-secondary">
                  <img
                    src={p.image}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                  />
                </div>
                <div className="p-6">
                  <div className="text-[10px] uppercase tracking-[0.28em] text-accent mb-2">{p.category}</div>
                  <h4 className="font-display text-base leading-[1.3] group-hover:text-primary transition-colors">
                    {p.title}
                  </h4>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
