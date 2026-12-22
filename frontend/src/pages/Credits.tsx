import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { shareOrCopy } from "@/lib/share";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import type { ReactNode } from "react";
import {
  CheckCircle2, Sparkles, Gift, Star, ChevronDown,
  Zap, Loader2, Coins, Copy, Check, Users, Share2,
  ArrowUpRight, ArrowDownLeft, Infinity as InfinityIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CREDIT_PLANS } from "@/lib/constants";

const PACKS = CREDIT_PLANS.filter(p => p.id !== "free");

interface CreditSummary {
  free: number;
  paid: number;
  total: number;
  is_unlimited: boolean;
  unlimited_expires_at: string | null;
  wishlists_marked_complete: number;
  next_bonus_in: number;
  referral_code: string;
  referral_link: string;
  referrals: { total: number; pending: number; completed: number };
  recent_transactions: Transaction[];
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  free_balance_after: number;
  paid_balance_after: number;
  reason: string;
  created_at: string;
}

const TX_LABEL: Record<string, string> = {
  free_deduction: "Wishlist created (free credit)",
  paid_deduction: "Wishlist created (paid credit)",
  completion_reward: "Completion reward",
  completion_bonus: "Milestone bonus",
  referral_reward: "Referral reward",
  admin_grant: "Admin grant",
  admin_free_grant: "Admin grant (free)",
  purchase: "Credit purchase",
};

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function Credits() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<CreditSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [copied, setCopied] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState<typeof CREDIT_PLANS[0] | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [fullHistory, setFullHistory] = useState<Transaction[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    if (!user) { setLoadingSummary(false); return; }
    api.get<CreditSummary>("/credits/summary")
      .then(r => setSummary(r))
      .catch(() => { })
      .finally(() => setLoadingSummary(false));
  }, [user]);

  const copyLink = async () => {
    if (!summary?.referral_link) return;
    await navigator.clipboard.writeText(summary.referral_link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Referral link copied!");
  };

  const inviteText = (link: string) =>
    `Join me on Pickabuuu — make a wishlist for any occasion and let friends gift what you actually want. ` +
    `Sign up and create your first wishlist with my link: ${link}`;

  const shareInvite = async () => {
    if (!summary?.referral_link) return;
    const text = inviteText(summary.referral_link);
    await shareOrCopy({
      url: summary.referral_link, title: "Join me on Pickabuuu", text,
      copyText: text, copiedToast: "Invite copied — paste it anywhere!",
    });
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    setHistoryOpen(true);
    try {
      const res = await api.get<any>("/credits/history?limit=50");
      setFullHistory((res as any).transactions ?? []);
    } catch { toast.error("Failed to load history"); }
    finally { setLoadingHistory(false); }
  };

  const handleBuy = (pack: typeof PACKS[0]) => { setSelectedPack(pack); setPurchaseOpen(true); };

  const handleConfirmPurchase = async () => {
    if (!selectedPack) return;
    setPurchaseOpen(false);
    toast.info("Payment gateway coming soon! We'll notify you when it's ready.");
  };

  const free = summary?.free ?? user?.free_uses_remaining ?? 0;
  const paid = summary?.paid ?? user?.credits_balance ?? 0;
  const total = summary?.total ?? (free + paid);
  const isUnlimited = summary?.is_unlimited ?? false;

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Credits & Plans"
        description="How Pickabuuu credits work. Earn free credits through referrals, or buy a pack whenever you need more wishlists."
      />
      <SiteHeader />

      {/* Hero */}
      <section className="bg-gradient-ink relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-motif opacity-[0.06]" />
        <div className="container max-w-3xl py-20 md:py-24 text-center relative">
          <div className="flex items-center justify-center gap-5 mb-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
          <p className="text-[10px] uppercase tracking-[0.38em] text-primary-foreground/50 mb-5">
            Pickabuuu · Credits
          </p>
          <h1 className="text-primary-foreground leading-tight mb-5">
            <span className="font-display text-4xl sm:text-5xl md:text-6xl block">One credit,</span>
            <span className="font-accent italic text-accent text-4xl sm:text-5xl md:text-6xl">one wishlist.</span>
          </h1>
          <p className="text-primary-foreground/60 font-light text-base max-w-md mx-auto">
            Start free. Earn more by completing wishlists or referring friends. Top up anytime — credits never expire.
          </p>
          <div className="flex items-center justify-center gap-5 mt-8">
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
            <span className="text-accent text-[10px]">♦</span>
            <div className="h-px w-16 md:w-24" style={{ background: "hsl(var(--accent)/0.55)" }} />
          </div>
        </div>
      </section>

      <div className="container max-w-4xl py-10 space-y-10">

        {/* Personal balance — only when logged in */}
        {user ? (
          loadingSummary ? (
            <div className="h-48 bg-secondary rounded-3xl animate-pulse" />
          ) : (
            <div className="relative overflow-hidden rounded-3xl bg-gradient-hero text-primary-foreground p-8 md:p-10 shadow-pop animate-rise">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
              <div className="pointer-events-none absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-white/8 blur-2xl" />

              <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-1 text-center md:text-left">
                  <p className="text-white/60 text-xs uppercase tracking-widest mb-2">Your balance</p>
                  <div className="font-body font-semibold tracking-tight text-[5rem] leading-none">
                    {isUnlimited ? <InfinityIcon className="h-16 w-16 inline" /> : total}
                  </div>
                  {isUnlimited && summary?.unlimited_expires_at && (
                    <p className="text-white/60 text-xs mt-2">Unlimited until {fmtDate(summary.unlimited_expires_at)}</p>
                  )}
                  {!isUnlimited && <p className="text-white/70 text-sm mt-1">credits available</p>}
                </div>
                <div className="md:col-span-2 grid grid-cols-2 gap-3">
                  <CreditPill icon={<Gift className="h-5 w-5" />} label="Free" value={free} desc="On sign-up" />
                  <CreditPill icon={<Coins className="h-5 w-5" />} label="Purchased / Earned" value={paid} desc="Paid or earned back" />
                </div>
              </div>

              <div className="relative mt-8 pt-6 border-t border-white/20 flex flex-wrap gap-4 text-sm text-white/75">
                <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-white/50" /> 1 credit = 1 wishlist</span>
                {summary && (
                  <span className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-white/50" />
                    {summary.next_bonus_in === 1 ? "Next completion earns a bonus!" : `${summary.next_bonus_in} more completions → bonus credit`}
                  </span>
                )}
                <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-white/50" /> Refer a friend → earn 1 credit</span>
              </div>
            </div>
          )
        ) : (
          <div className="rounded-3xl border border-border bg-card p-8 text-center">
            <p className="text-muted-foreground text-sm mb-4">Sign in to see your credit balance, referral link, and transaction history.</p>
            <Link to="/auth?mode=signin">
              <Button className="rounded-full px-8 h-11 bg-primary text-primary-foreground hover:bg-primary/90">Sign in to view your credits</Button>
            </Link>
          </div>
        )}

        {/* Earn credits — only when logged in */}
        {user && !loadingSummary && (
          <section className="space-y-4 animate-rise">
            <p className="text-[11px] uppercase tracking-[0.3em] text-primary">Earn free credits</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {/* Referral card */}
              <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="h-10 w-10 rounded-2xl bg-primary/10 text-primary grid place-items-center flex-shrink-0">
                    <Users className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-lg leading-tight">Refer a Friend</p>
                    <p className="text-xs text-muted-foreground mt-0.5">You get +1 credit when they create their first wishlist</p>
                  </div>
                </div>

                {summary?.referral_link && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Your referral link</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-xs bg-secondary rounded-lg px-3 py-2 truncate border border-border text-foreground">
                        {summary.referral_link}
                      </code>
                      <button onClick={copyLink}
                        className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition flex-shrink-0">
                        {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={shareInvite}
                        className="flex-1 h-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition inline-flex items-center justify-center gap-1.5 text-sm font-medium">
                        <Share2 className="h-4 w-4" /> Share invite
                      </button>
                      <a href={`https://wa.me/?text=${encodeURIComponent(inviteText(summary.referral_link))}`}
                        target="_blank" rel="noreferrer"
                        className="h-9 px-4 rounded-full border border-border inline-flex items-center justify-center gap-1.5 text-sm text-foreground hover:border-primary hover:text-primary transition">
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                          <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 018.413 3.488 11.824 11.824 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.045zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                        </svg>
                        WhatsApp
                      </a>
                    </div>
                  </div>
                )}

                {summary?.referral_code && (
                  <div className="pt-1">
                    <p className="text-xs text-muted-foreground mb-1.5">Or share just your code</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-xs bg-secondary rounded-lg px-3 py-2 truncate border border-border text-foreground uppercase tracking-wider font-semibold">
                        {summary.referral_code}
                      </code>
                      <button onClick={async () => {
                        await navigator.clipboard.writeText(summary.referral_code);
                        toast.success("Referral code copied!");
                      }}
                        className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition flex-shrink-0">
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {summary?.referrals && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {[
                      { label: "Sent", value: summary.referrals.total },
                      { label: "Pending", value: summary.referrals.pending },
                      { label: "Rewarded", value: summary.referrals.completed },
                    ].map(s => (
                      <div key={s.label} className="text-center bg-secondary/50 rounded-xl py-2">
                        <div className="font-display text-xl">{s.value}</div>
                        <div className="text-[10px] text-muted-foreground">{s.label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Completion card */}
              <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="h-10 w-10 rounded-2xl bg-primary/10 text-primary grid place-items-center flex-shrink-0">
                    <Star className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-lg leading-tight">Complete Wishlists</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Earn 1 credit back every time you close a wishlist. Bonus every 3rd.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Completed so far</span>
                    <span className="font-semibold">{summary?.wishlists_marked_complete ?? 0}</span>
                  </div>
                  {summary && (
                    <>
                      <div className="h-2 rounded-full bg-secondary overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${((3 - summary.next_bonus_in) / 3) * 100}%` }} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {summary.next_bonus_in === 1 ? "One more completion = bonus credit!" : `${summary.next_bonus_in} more to unlock a bonus credit`}
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Recent transactions — only when logged in */}
        {user && summary?.recent_transactions && summary.recent_transactions.length > 0 && (
          <section className="space-y-4 animate-rise">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.3em] text-primary">Recent activity</p>
              <button onClick={loadHistory} className="text-xs text-primary hover:underline flex items-center gap-1">
                View all <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
            <div className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden">
              {summary.recent_transactions.slice(0, 6).map(tx => (
                <TxRow key={tx.id} tx={tx} />
              ))}
            </div>
          </section>
        )}

        {/* Purchase packs — always public */}
        <section className="space-y-4 animate-rise">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-primary">Top up</p>
            <h2 className="font-display text-3xl">Credit Packs</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {PACKS.map((pack) => (
              <PackCard key={pack.id} pack={pack} onBuy={() => user ? handleBuy(pack) : navigate("/auth?mode=signin")} />
            ))}
          </div>
        </section>

        {/* How it works — always public */}
        <section className="space-y-4 animate-rise">
          <p className="text-[11px] uppercase tracking-[0.3em] text-primary">How credits work</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: <Gift className="h-5 w-5" />, title: "Create a Wishlist", desc: "Each wishlist costs 1 credit. Free credits are used first, then purchased credits." },
              { icon: <Star className="h-5 w-5" />, title: "Earn Credits Free", desc: "Earn 1 back per completed wishlist. Every 3rd earns a bonus credit. Referrals reward both of you." },
              { icon: <Zap className="h-5 w-5" />, title: "Buy a Pack", desc: "Top up with 3 for ₹199, 10 for ₹499, or go Unlimited for ₹1,499/yr." },
            ].map(c => (
              <div key={c.title} className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3 hover:shadow-card hover:-translate-y-0.5 transition-all">
                <span className="h-10 w-10 rounded-2xl bg-primary/10 text-primary grid place-items-center">{c.icon}</span>
                <div>
                  <p className="font-display text-lg leading-tight">{c.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{c.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ — always public, anchored */}
        <section id="faq" className="space-y-6 animate-rise scroll-mt-32">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-primary">Frequently asked questions</p>
            <h2 className="font-display text-3xl">FAQ</h2>
          </div>
          <div className="space-y-3">
            {[
              { q: "What is a credit?", a: "One credit lets you create one wishlist. Credits never expire — they stay in your account until you use them." },
              { q: "How many free credits do I get?", a: "Every new account gets 3 free credits on sign-up. That's 3 wishlists, completely free." },
              { q: "Can I earn credits without paying?", a: "Yes. Every time you mark a wishlist as complete (all gifts received), you get 1 credit back. Every 3rd completion earns a bonus credit. Referring a friend gives you 1 credit when they create their first wishlist." },
              { q: "Do credits expire?", a: "Free and purchased credits do not expire. The Unlimited plan is valid for 1 year from the date of purchase." },
              { q: "What does the Unlimited plan include?", a: "Unlimited wishlists for 1 year. All features included — no limits on items, gifters, or sharing." },
              { q: "How does payment work?", a: "We use Razorpay for secure payment. Credits are added to your account automatically as soon as payment is confirmed." },
              { q: "Can gifters see my wishlist without an account?", a: "Yes. Anyone with your wishlist link can view and mark items — no sign-up required. Only you need an account to create and manage wishlists." },
            ].map(({ q, a }) => (
              <details key={q} className="group bg-card border border-border rounded-2xl overflow-hidden">
                <summary className="flex items-center justify-between px-5 py-4 cursor-pointer list-none gap-4">
                  <span className="font-medium text-sm text-foreground">{q}</span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="px-5 pb-4 text-sm text-muted-foreground font-light leading-relaxed">{a}</div>
              </details>
            ))}
          </div>
        </section>

        {/* CTA for non-logged-in users */}
        {!user && (
          <section className="text-center py-8">
            <h3 className="font-display text-2xl text-primary mb-2">Ready to start?</h3>
            <p className="text-muted-foreground text-sm mb-6">Sign up free. Get 3 credits. Create your first wishlist in minutes.</p>
            <Link to="/auth?mode=signup">
              <Button className="rounded-full h-12 px-10 bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.2em] uppercase gap-2 shadow-none">
                Get started free <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </section>
        )}
      </div>

      {/* Full history dialog */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg max-h-[85dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Credit History</DialogTitle>
          </DialogHeader>
          {loadingHistory ? (
            <div className="grid place-items-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : fullHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No transactions yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {fullHistory.map(tx => <TxRow key={tx.id} tx={tx} />)}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Purchase dialog */}
      <Dialog open={purchaseOpen} onOpenChange={setPurchaseOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-0 shadow-pop">
          {selectedPack && (
            <>
              <div className={cn("h-2 w-full", selectedPack.color)} />
              <div className="p-6 space-y-6">
                <DialogHeader>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{selectedPack.name} Pack</span>
                    {selectedPack.badge && <span className="bg-primary/10 text-primary text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">{selectedPack.badge}</span>}
                  </div>
                  <DialogTitle className="font-display text-3xl">
                    {selectedPack.credits === 999 ? "Unlimited" : selectedPack.credits} <span className="text-muted-foreground">Credits</span>
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  {selectedPack.features.map((p, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-4 flex items-center justify-between border-t border-border">
                  <div className="text-sm text-muted-foreground">Total to pay</div>
                  <div className="font-display text-2xl font-semibold">₹{selectedPack.price.toLocaleString("en-IN")}</div>
                </div>
                <div className="space-y-2">
                  <Button onClick={handleConfirmPurchase} disabled={confirming}
                    className="w-full rounded-full h-12 bg-foreground text-background hover:bg-foreground/90 font-semibold text-base">
                    {confirming ? <Loader2 className="h-5 w-5 animate-spin" /> : "Coming Soon"}
                  </Button>
                  <p className="text-[10px] text-center text-muted-foreground">Payment integration coming soon. We'll notify you when it's ready.</p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <SiteFooter />
    </div>
  );
}

function TxRow({ tx }: { tx: Transaction }) {
  const isCredit = tx.amount > 0;
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className={cn(
        "h-8 w-8 rounded-full grid place-items-center flex-shrink-0",
        isCredit ? "bg-green-50 text-green-600" : "bg-red-50 text-red-500"
      )}>
        {isCredit ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{TX_LABEL[tx.type] ?? tx.type}</p>
        <p className="text-xs text-muted-foreground truncate">{tx.reason}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className={cn("text-sm font-semibold tabular-nums", isCredit ? "text-green-600" : "text-red-500")}>
          {isCredit ? "+" : ""}{tx.amount}
        </p>
        <p className="text-[10px] text-muted-foreground">{fmtDate(tx.created_at)}</p>
      </div>
    </div>
  );
}

function CreditPill({ icon, label, value, desc }: { icon: ReactNode; label: string; value: number | string; desc: string }) {
  return (
    <div className="rounded-2xl bg-white/15 backdrop-blur border border-white/20 p-3 relative overflow-hidden group">
      <div className="absolute right-2 top-2 opacity-20 group-hover:scale-110 transition">{icon}</div>
      <div className="relative">
        <p className="text-xs font-semibold text-white/80">{label}</p>
        <div className="font-body font-semibold tracking-tight text-3xl my-0.5 leading-none">{value}</div>
        <p className="text-[10px] text-white/60">{desc}</p>
      </div>
    </div>
  );
}

function PackCard({ pack, onBuy }: { pack: typeof CREDIT_PLANS[0]; onBuy: () => void }) {
  return (
    <div className={cn(
      "relative flex flex-col rounded-2xl p-6 border-2 transition-all",
      pack.highlight
        ? "border-primary bg-primary/5 shadow-pop"
        : "border-border bg-card hover:border-primary/30 hover:shadow-card"
    )}>
      {pack.highlight && (
        <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.3em] text-primary font-semibold mb-3">
          <Sparkles className="h-3 w-3" /> Most popular
        </div>
      )}

      <h2 className="font-display text-2xl text-primary mb-1">{pack.name}</h2>
      <p className="text-xs text-muted-foreground mb-4 font-light">{pack.tagline}</p>

      <div className="mb-5">
        <div className="flex items-end gap-1">
          <span className="font-display text-4xl text-foreground">
            ₹{pack.price.toLocaleString("en-IN")}
          </span>
          {pack.duration_days && (
            <span className="text-sm text-muted-foreground mb-1">/yr</span>
          )}
        </div>
      </div>

      <ul className="space-y-2 flex-1 mb-6">
        {pack.features.map(f => (
          <li key={f} className="flex items-center gap-2 text-sm">
            <Check className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="text-foreground/80">{f}</span>
          </li>
        ))}
      </ul>

      <Button
        onClick={onBuy}
        className={cn(
          "w-full rounded-full h-11 shadow-none text-[11px] font-semibold tracking-[0.14em] uppercase",
          pack.highlight
            ? "bg-accent text-accent-foreground hover:bg-accent/90"
            : "bg-foreground text-background hover:bg-foreground/90"
        )}
        variant="default"
      >
        Buy now
      </Button>
    </div>
  );
}
