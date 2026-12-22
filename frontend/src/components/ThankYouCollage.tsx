import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Download, Gift, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface Gift {
  id: string;
  item_name: string;
  item_image: string | null;
  gifter_name: string;
  reveal_name: boolean;
}

export function ThankYouCollage({ wishlistId, eventName }: { wishlistId: string; eventName: string }) {
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get<Gift[]>(`/commitments?wishlist_id=${wishlistId}`);
        setGifts(data ?? []);
      } catch { /* ignore */ }
      setLoading(false);
    })();
  }, [wishlistId]);

  const downloadPng = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(cardRef.current, { backgroundColor: "#FBF7EE", scale: 2, useCORS: true });
      const link = document.createElement("a");
      link.download = `thank-you-${eventName.replace(/\s+/g, "-").toLowerCase()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast.success("Collage downloaded");
    } catch (e: any) {
      toast.error(e.message ?? "Could not generate image");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Preparing your collage…</div>;
  if (gifts.length === 0) return <p className="text-sm text-muted-foreground">No gifts to celebrate yet.</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-sm text-muted-foreground">A keepsake collage of every gift received.</p>
        <Button onClick={downloadPng} disabled={downloading} className="rounded-md">
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Download PNG
        </Button>
      </div>

      <div ref={cardRef} className="mx-auto bg-[hsl(var(--background))] p-8 max-w-[640px] border-2 border-primary/30">
        <div className="text-center mb-6">
          <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-2">Chapter Final</div>
          <div className="font-display text-3xl text-primary">Thank You</div>
          <div className="font-accent italic text-muted-foreground mt-1">for making {eventName} unforgettable</div>
          <div className="mt-3 inline-flex items-center gap-2 text-primary">
            <span className="h-px w-12 bg-primary/40" />
            <Sparkles className="h-3 w-3" />
            <span className="h-px w-12 bg-primary/40" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {gifts.slice(0, 9).map((g) => (
            <div key={g.id} className="aspect-square bg-secondary border border-primary/20 overflow-hidden relative">
              {g.item_image ? (
                <img src={g.item_image} alt={g.item_name} className="w-full h-full object-cover" crossOrigin="anonymous" />
              ) : (
                <div className="w-full h-full grid place-items-center text-primary/40"><Gift className="h-8 w-8" strokeWidth={1.25} /></div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-1.5">
                <div className="text-[9px] text-white truncate">{g.reveal_name ? g.gifter_name : "A friend"}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-6 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          {gifts.length} thoughtful {gifts.length === 1 ? "gift" : "gifts"} · pickabuuu.app
        </div>
      </div>
    </div>
  );
}
