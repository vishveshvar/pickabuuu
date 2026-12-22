import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { shareOrCopy } from "@/lib/share";
import { Copy, Check, Share2, Users } from "lucide-react";
import { toast } from "sonner";

const inviteText = (link: string) =>
  `Join me on Pickabuuu — make a wishlist for any occasion and let friends gift what you actually want. ` +
  `Sign up and create your first wishlist with my link: ${link}`;

/** Self-contained "Refer a friend" card: referral link + copy / share / WhatsApp. */
export function ReferralCard({ className = "" }: { className?: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [stats, setStats] = useState<{ total: number; pending: number; completed: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    api.get<any>("/credits/summary")
      .then(r => {
        if (r?.referral_link) setLink(r.referral_link);
        if (r?.referrals) setStats(r.referrals);
        if (r?.referral_code) setCode(r.referral_code);
      })
      .catch(() => { });
  }, []);

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success("Referral link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const copyCode = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success("Referral code copied!");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const share = async () => {
    if (!link) return;
    const text = inviteText(link);
    await shareOrCopy({ url: link, title: "Join me on Pickabuuu", text, copyText: text, copiedToast: "Invite copied!" });
  };

  if (!link) return null;

  return (
    <section className={`bg-card border border-border rounded-3xl p-6 space-y-4 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="h-10 w-10 rounded-2xl bg-primary/10 text-primary grid place-items-center flex-shrink-0">
          <Users className="h-5 w-5" />
        </span>
        <div>
          <p className="font-display text-lg leading-tight">Refer a Friend</p>
          <p className="text-xs text-muted-foreground mt-0.5">You get +1 credit when they create their first wishlist</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-muted-foreground">Your referral link</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 text-xs bg-secondary rounded-lg px-3 py-2 truncate border border-border text-foreground">{link}</code>
          <button onClick={copy}
            className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition flex-shrink-0">
            {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        {code && (
          <div className="pt-1">
            <p className="text-xs text-muted-foreground mb-1.5">Or share just your code</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs bg-secondary rounded-lg px-3 py-2 truncate border border-border text-foreground uppercase tracking-wider font-semibold">{code}</code>
              <button onClick={copyCode}
                className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition flex-shrink-0">
                {copiedCode ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button onClick={share}
            className="flex-1 h-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition inline-flex items-center justify-center gap-1.5 text-sm font-medium">
            <Share2 className="h-4 w-4" /> Share invite
          </button>
          <a href={`https://wa.me/?text=${encodeURIComponent(inviteText(link))}`} target="_blank" rel="noreferrer"
            className="h-9 px-4 rounded-full border border-border inline-flex items-center justify-center gap-1.5 text-sm text-foreground hover:border-primary hover:text-primary transition">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
              <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.045zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
            </svg>
            WhatsApp
          </a>
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            { label: "Sent", value: stats.total },
            { label: "Pending", value: stats.pending },
            { label: "Rewarded", value: stats.completed },
          ].map(s => (
            <div key={s.label} className="text-center bg-secondary/50 rounded-xl py-2">
              <div className="font-semibold tracking-tight text-xl slashed-zero" style={{ fontFamily: '"Inter", sans-serif' }}>{s.value ?? 0}</div>
              <div className="text-[10px] text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
