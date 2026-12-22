import { useEffect, useState } from "react";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ArrowRight, Star, MessageSquareQuote, LogIn } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";

const EVENT_TYPES = [
  "Birthday", "Wedding", "Baby Shower", "Anniversary", "Engagement",
  "Housewarming", "Graduation", "Diwali", "Naamkaran", "Other",
];

interface Review {
  id: string;
  rating: number;
  body: string;
  event_type: string | null;
  created_at: string;
  name: string | null;
  city: string | null;
  profile_photo_url: string | null;
}

function Stars({ count }: { count: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn("h-3.5 w-3.5", i < count ? "fill-accent text-accent" : "fill-border text-border")} />
      ))}
    </div>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
          className="transition-transform hover:scale-110">
          <Star className={cn("h-7 w-7 transition-colors", (hover || value) >= n ? "fill-accent text-accent" : "text-border fill-border")} />
        </button>
      ))}
    </div>
  );
}

function Avatar({ name, photo }: { name: string | null; photo: string | null }) {
  if (photo) return <img src={photo} alt={name ?? ""} referrerPolicy="no-referrer" className="h-10 w-10 rounded-full object-cover border border-border flex-shrink-0" />;
  return (
    <div className="h-10 w-10 rounded-full bg-secondary border border-border grid place-items-center flex-shrink-0 text-sm font-semibold text-primary">
      {(name ?? "U")[0].toUpperCase()}
    </div>
  );
}

// ── Review form (logged-in users only) ──────────────────────────────────────
function ReviewForm({ onSaved }: { onSaved: () => void }) {
  const [rating, setRating] = useState(0);
  const [event, setEvent] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [existing, setExisting] = useState(false);

  useEffect(() => {
    api.get<{ rating: number; body: string; event_type: string | null } | null>("/reviews/mine")
      .then(r => {
        if (r) { setRating(r.rating); setBody(r.body); setEvent(r.event_type ?? ""); setExisting(true); }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return toast.error("Please select a rating");
    if (body.trim().length < 20) return toast.error("Please write at least 20 characters");
    setSaving(true);
    try {
      await api.post("/reviews", { rating, body: body.trim(), event_type: event || undefined });
      toast.success(existing ? "Your review was updated" : "Thanks for your review!");
      setExisting(true);
      onSaved();
    } catch (err: any) {
      toast.error(err.message ?? "Couldn't save your review");
    } finally { setSaving(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-xl mx-auto">
      <div>
        <Label className="mb-2 block">Event type</Label>
        <select value={event} onChange={e => setEvent(e.target.value)}
          className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
          <option value="">Select event (optional)</option>
          {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div>
        <Label className="mb-3 block">Your rating <span className="text-destructive">*</span></Label>
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <div>
        <Label className="mb-2 block">Your experience <span className="text-destructive">*</span></Label>
        <textarea required minLength={20} value={body} onChange={e => setBody(e.target.value)} rows={5}
          placeholder="Tell us what made your experience memorable — what worked, what surprised you, how Pickabuuu changed gifting for your celebration."
          className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
        <p className="text-xs text-muted-foreground mt-1">{body.length} / 20 minimum characters</p>
      </div>
      <Button type="submit" disabled={saving}
        className={cn(
          "h-11 px-8 rounded-sm bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.2em] uppercase gap-2 shadow-none transition duration-300",
          !(rating > 0 && body.trim().length >= 20) ? "opacity-50 grayscale cursor-not-allowed hover:bg-accent" : ""
        )}>
        {saving ? "Saving…" : existing ? "Update my review" : "Submit review"} <ArrowRight className="h-3.5 w-3.5" />
      </Button>
      <p className="text-[11px] text-muted-foreground">Posting as your Pickabuuu account name. You can edit your review anytime.</p>
    </form>
  );
}

export default function Reviews() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.get<Review[]>("/reviews")
      .then(r => setReviews(r ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Reviews" description="See what real Pickabuuu users say about their gifting experience." />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-16 md:py-24 text-center relative">
          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5">Real people · Real celebrations</p>
          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-5xl md:text-6xl block">What people</span>
            <span className="font-accent italic text-accent text-5xl md:text-6xl">say.</span>
          </h1>
          <p className="text-primary-foreground/60 font-light text-base max-w-lg mx-auto">
            Honest reviews from real Pickabuuu users across India.
          </p>
        </div>
      </section>

      {/* Reviews grid */}
      <section className="container max-w-6xl py-12 md:py-20">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-48 rounded-2xl bg-secondary/40 animate-pulse" />)}
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-16">
            <MessageSquareQuote className="h-10 w-10 text-primary/40 mx-auto mb-4" strokeWidth={1.5} />
            <h3 className="font-display text-2xl mb-2">No reviews yet</h3>
            <p className="text-muted-foreground">Be the first to share your Pickabuuu experience below.</p>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 [column-gap:1.5rem]">
            {reviews.map(r => (
              <div key={r.id} className="break-inside-avoid mb-6 bg-card border border-border rounded-2xl p-6 flex flex-col gap-4">
                <Stars count={r.rating} />
                <p className="text-sm text-foreground/80 leading-relaxed font-light">"{r.body}"</p>
                <div className="flex items-center gap-3 pt-2 border-t border-border/60">
                  <Avatar name={r.name} photo={r.profile_photo_url} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{r.name || "Pickabuuu user"}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {[r.city, r.event_type].filter(Boolean).join(" · ")}
                      {(r.city || r.event_type) && " · "}{fmt(r.created_at)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Submit a review — only for logged-in users */}
      <section className="border-t border-border bg-card">
        <div className="container max-w-3xl py-16 md:py-20">
          <div className="text-center mb-10">
            <p className="text-[10px] uppercase tracking-[0.38em] text-muted-foreground mb-3">Share your story</p>
            <h2 className="font-display text-3xl text-primary mb-3">Used Pickabuuu?</h2>
            <p className="text-muted-foreground font-light max-w-sm mx-auto">
              Tell us how it went. Your story helps others gift better.
            </p>
          </div>

          {user ? (
            <ReviewForm onSaved={load} />
          ) : (
            <div className="max-w-md mx-auto text-center bg-background border border-border rounded-2xl p-8">
              <LogIn className="h-8 w-8 text-primary mx-auto mb-3" strokeWidth={1.5} />
              <p className="font-medium text-foreground mb-1">Sign in to write a review</p>
              <p className="text-sm text-muted-foreground mb-5">Only Pickabuuu account holders can post reviews.</p>
              <Link to="/auth?mode=signin&redirect=/reviews">
                <Button className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5">
                  Sign in <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border">
        <div className="container max-w-2xl py-16 text-center">
          <h2 className="font-display text-3xl text-primary mb-3">Your turn.</h2>
          <p className="text-muted-foreground font-light mb-8">Create your wishlist in under two minutes. Free to start.</p>
          <Link to="/auth?mode=signup">
            <Button className="h-12 px-10 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.24em] uppercase gap-2 shadow-none">
              Create a wishlist <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
