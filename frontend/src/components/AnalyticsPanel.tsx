import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Eye, HandHeart, Loader2, Flame } from "lucide-react";

interface Analytics {
  total_views: number;
  unique_views: number;
  commitments: number;
  items: number;
  fulfilled: number;
  top_referrer: string | null;
  trending_score: number;
  global_rank: number | null;
  visibility: "public" | "unlisted" | "private";
  is_public: boolean;
}

export function AnalyticsPanel({ wishlistId }: { wishlistId: string }) {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const r = await api.get<Analytics>(`/analytics/wishlist/${wishlistId}`);
      if (r && typeof r === "object") {
        setData(r);
      }
    } catch {
      if (!isBackground) setData(null);
    }
    if (!isBackground) setLoading(false);
  }, [wishlistId]);

  useEffect(() => {
    fetchAnalytics(false);

    // Live auto-refresh: update data in background every 10 seconds without page refresh
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchAnalytics(true);
      }
    }, 10000);

    const handleFocus = () => fetchAnalytics(true);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchAnalytics(true);
      }
    };
    const handleNotification = () => fetchAnalytics(true);

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("new-notification", handleNotification);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("new-notification", handleNotification);
    };
  }, [fetchAnalytics]);

  if (loading) return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading analytics…</div>;
  if (!data) return <div className="text-sm text-muted-foreground">Analytics unavailable.</div>;

  // Use unique visitors count as Total Views so 1 person refreshing 10 times counts as 1 view
  const displayViews = data.unique_views ?? data.total_views ?? 0;

  const badgeText = data.global_rank
    ? `#${data.global_rank} Discover`
    : data.visibility === "unlisted"
    ? "Unlisted"
    : data.visibility === "private"
    ? "Private"
    : "Public";

  const cards = [
    { 
      label: "Trending Score", 
      value: (data.trending_score ?? 0) > 0 ? Number(data.trending_score).toFixed(1) : "0.0", 
      icon: Flame, 
      badge: badgeText,
      hint: "Live Discover & Explore score"
    },
    { 
      label: "Total views", 
      value: displayViews.toLocaleString("en-IN"), 
      icon: Eye,
      hint: "Unique people who viewed your wishlist"
    },
    { 
      label: "Gifts claimed", 
      value: `${data.fulfilled ?? data.commitments ?? 0} / ${data.items ?? 0}`, 
      icon: HandHeart,
      hint: "Gifts reserved by friends & family"
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {cards.map(({ label, value, icon: Icon, badge, hint }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1 mb-2">
              <Icon className="h-4 w-4 text-primary" strokeWidth={1.5} />
              {badge && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                  {badge}
                </span>
              )}
            </div>
            <div>
              <div className="text-2xl font-semibold tracking-tight slashed-zero" style={{ fontFamily: '"Inter", sans-serif' }}>{value}</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mt-1">{label}</div>
              {hint && <div className="text-[10px] text-muted-foreground/70 mt-0.5">{hint}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

