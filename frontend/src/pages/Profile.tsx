import { useRef, useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BottomNav } from "@/components/BottomNav";
import { ReferralCard } from "@/components/ReferralCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  LogOut, Smartphone, Share2, Camera, Loader2, Trash2, Coins,
  ArrowRight, User, Phone, Mail, MapPin, Calendar, BadgeCheck,
  CreditCard, Edit2, Save, X, Bell, Gift,
} from "lucide-react";
import { compressImage } from "@/lib/imageCompress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ImageCropperModal } from "@/components/ui/image-cropper";

// Optional email categories the user can toggle (essential mail isn't listed).
const EMAIL_CATEGORIES = [
  { key: "commitment_alert", label: "Gift commitments", desc: "When someone commits to gift you" },
  { key: "closing_reminder", label: "Closing reminders", desc: "3 days before your wishlist closes" },
  { key: "thank_you", label: "Thank-you notes", desc: "When an owner thanks you for a gift" },
  { key: "welcome", label: "Tips & updates", desc: "Occasional product news" },
] as const;

export default function Profile() {
  const { user, loading, signOut, refreshUser } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cropFile, setCropFile] = useState<{ url: string; file: File } | null>(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    gender: "" as "male" | "female" | "other" | "",
    dob: "",
    city: "",
    state: "",
    pincode: "",
    address_line1: "",
    address_line2: "",
    alt_email: "",
  });

  // Email notification preferences (per-category opt-out map; absent key = enabled)
  // + a separate global opt-out flag (set by the email "unsubscribe" link).
  const [emailPrefs, setEmailPrefs] = useState<Record<string, boolean>>({});
  const [unsubscribedAll, setUnsubscribedAll] = useState(false);
  const [savingPref, setSavingPref] = useState<string | null>(null);

  type PrefsResp = { preferences: Record<string, boolean>; unsubscribedAll: boolean };

  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    api.get<PrefsResp>("/notifications/preferences")
      .then(d => { setEmailPrefs(d?.preferences ?? {}); setUnsubscribedAll(!!d?.unsubscribedAll); })
      .catch(() => {});
  }, [user?.id]);

  const prefEnabled = (key: string) => !unsubscribedAll && emailPrefs[key] !== false;

  const togglePref = async (key: string) => {
    const next = !prefEnabled(key);
    const prevPrefs = emailPrefs;
    const prevUnsub = unsubscribedAll;
    setSavingPref(key);
    setEmailPrefs({ ...prevPrefs, [key]: next });
    if (next) setUnsubscribedAll(false); // enabling a category clears the global opt-out
    try {
      const d = await api.put<PrefsResp>("/notifications/preferences", { [key]: next });
      setEmailPrefs(d?.preferences ?? { ...prevPrefs, [key]: next });
      setUnsubscribedAll(!!d?.unsubscribedAll);
    } catch (e: any) {
      toast.error(e.message ?? "Could not update preference");
      setEmailPrefs(prevPrefs);
      setUnsubscribedAll(prevUnsub);
    } finally {
      setSavingPref(null);
    }
  };

  if (loading || !user) return <div className="min-h-screen grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  const photo = user?.profile_photo_url ?? null;
  const free = user?.free_uses_remaining ?? 0;
  const paid = user?.credits_balance ?? 0;
  const initial = ((user?.name || user?.email || "U") as string)[0]?.toUpperCase();

  const installable = "standalone" in window.navigator
    ? !(window.navigator as any).standalone
    : !window.matchMedia("(display-mode: standalone)").matches;

  const startEdit = () => {
    setForm({
      name: user?.name ?? "",
      phone: user?.phone ?? "",
      gender: (user?.gender as "male" | "female" | "other" | "") ?? "",
      dob: (user?.dob ?? "").slice(0, 10), // date input needs YYYY-MM-DD, API returns ISO
      city: user?.city ?? "",
      state: user?.state ?? "",
      pincode: user?.pincode ?? "",
      address_line1: user?.address_line1 ?? "",
      address_line2: user?.address_line2 ?? "",
      alt_email: user?.alt_email ?? "",
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      await api.put("/profiles/me", form);
      await refreshUser();
      toast.success("Profile updated");
      setEditing(false);
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropFile({ url: URL.createObjectURL(file), file });
    e.target.value = "";
  };

  const uploadPhoto = async (file: File) => {
    setBusy(true);
    try {
      const blob = await compressImage(file);
      const jpegFile = new File([blob], "avatar.jpg", { type: "image/jpeg" });
      const { url } = await api.upload("/upload/image", jpegFile);
      await api.put("/profiles/me", { profile_photo_url: url });
      await refreshUser();
      toast.success("Profile photo updated");
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally { setBusy(false); }
  };

  const removePhoto = async () => {
    setBusy(true);
    try {
      await api.put("/profiles/me", { profile_photo_url: null });
      await refreshUser();
      toast.success("Photo removed");
    } catch (e: any) { toast.error(e.message); }
    setBusy(false);
  };

  const fmtDate = (d: string | null | undefined) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  };

  return (
    <div className="min-h-screen bg-background pb-nav md:pb-0">
      <Seo title="My Profile" noindex />
      <SiteHeader />
      <main className="container max-w-2xl py-8 space-y-5">

        {/* ── Avatar + name ── */}
        <div className="bg-card border border-border rounded-3xl p-6 flex items-center gap-5">
          <div className="relative flex-shrink-0">
            <div className="h-20 w-20 rounded-full overflow-hidden bg-secondary border border-border grid place-items-center text-2xl font-display text-primary">
              {photo ? <img src={photo} alt="My profile" referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : initial}
            </div>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} aria-label="Change photo"
              className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-primary text-primary-foreground grid place-items-center shadow-pop hover:opacity-90 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={handlePhotoSelect} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl truncate">{user?.name || user?.email?.split("@")[0] || "You"}</h1>
            <p className="text-sm text-muted-foreground truncate mt-0.5">{user?.email}</p>
            {photo ? (
              <button onClick={removePhoto} disabled={busy}
                className="text-xs text-muted-foreground hover:text-destructive inline-flex items-center gap-1 mt-1.5">
                <Trash2 className="h-3 w-3" /> Remove photo
              </button>
            ) : (
              <button onClick={() => fileRef.current?.click()} disabled={busy}
                className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-1.5 text-left">
                <Camera className="h-3 w-3 flex-shrink-0" /> Add a profile photo so friends recognise you
              </button>
            )}
          </div>
          <button onClick={editing ? () => setEditing(false) : startEdit}
            className={cn("h-9 w-9 rounded-full border flex items-center justify-center flex-shrink-0 transition",
              editing ? "border-destructive text-destructive" : "border-border text-muted-foreground hover:border-primary hover:text-primary")}>
            {editing ? <X className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
          </button>
        </div>

        {/* ── Personal details ── */}
        <section className="bg-card border border-border rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg">Personal details</h2>
            </div>
            {editing && (
              <Button onClick={saveEdit} disabled={saving} size="sm"
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-8 px-4 gap-1.5">
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save
              </Button>
            )}
          </div>

          {editing ? (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="p-name" className="text-xs">Full name</Label>
                  <Input id="p-name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="p-phone" className="text-xs">Phone number</Label>
                  <Input id="p-phone" type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Gender</Label>
                  <div className="flex gap-2 mt-1">
                    {(["female", "male", "other"] as const).map(g => (
                      <button key={g} type="button" onClick={() => setForm(f => ({ ...f, gender: g }))}
                        className={cn("flex-1 h-9 text-xs rounded-lg border font-medium transition capitalize",
                          form.gender === g ? "bg-primary text-primary-foreground border-primary" : "border-border text-foreground hover:border-primary/50")}>
                        {g.charAt(0).toUpperCase() + g.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label htmlFor="p-dob" className="text-xs">Date of birth</Label>
                  <Input id="p-dob" type="date" value={form.dob} onChange={e => setForm(f => ({ ...f, dob: e.target.value }))} className="mt-1" />
                </div>
              </div>
              <div>
                <Label htmlFor="p-alt" className="text-xs">Alternative email</Label>
                <Input id="p-alt" type="email" value={form.alt_email} onChange={e => setForm(f => ({ ...f, alt_email: e.target.value }))} className="mt-1" placeholder="backup@example.com" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <Label htmlFor="p-city" className="text-xs">City</Label>
                  <Input id="p-city" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="p-state" className="text-xs">State</Label>
                  <Input id="p-state" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="p-pin" className="text-xs">Pincode</Label>
                  <Input id="p-pin" value={form.pincode} onChange={e => setForm(f => ({ ...f, pincode: e.target.value }))} className="mt-1" />
                </div>
              </div>
              <div>
                <Label htmlFor="p-addr1" className="text-xs">Address line 1</Label>
                <Input id="p-addr1" value={form.address_line1} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} className="mt-1" placeholder="Flat no., Building name" />
              </div>
              <div>
                <Label htmlFor="p-addr2" className="text-xs">Address line 2</Label>
                <Input id="p-addr2" value={form.address_line2} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value }))} className="mt-1" placeholder="Street, Landmark" />
              </div>
            </div>
          ) : (
            <div className="space-y-0 divide-y divide-border">
              <DetailRow icon={User} label="Full name" value={user?.name} />
              <DetailRow icon={Mail} label="Email" value={user?.email} />
              <DetailRow icon={Mail} label="Alt. email" value={user?.alt_email} />
              <DetailRow icon={Phone} label="Phone" value={user?.phone} />
              <DetailRow icon={BadgeCheck} label="Gender"
                value={user?.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : undefined} />
              <DetailRow icon={Calendar} label="Date of birth" value={user?.dob ? fmtDate(user.dob) : undefined} />
              <DetailRow icon={MapPin} label="City" value={user?.city} />
              <DetailRow icon={MapPin} label="State" value={user?.state} />
              <DetailRow icon={MapPin} label="Pincode" value={user?.pincode} />
              {(user?.address_line1 || user?.address_line2) && (
                <DetailRow icon={MapPin} label="Address"
                  value={[user?.address_line1, user?.address_line2].filter(Boolean).join(", ")} />
              )}
              <DetailRow icon={Calendar} label="Member since" value={fmtDate(user?.created_at)} />
              <DetailRow icon={Gift} label="Referral code" value={user?.referral_code?.toUpperCase()} />
            </div>
          )}
        </section>

        {/* ── Credits / Billing ── */}
        <section className="bg-card border border-border rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-primary" />
            <h2 className="font-display text-lg">Credits &amp; billing</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-primary p-4 text-primary-foreground">
              <div className="text-xs text-primary-foreground/70 uppercase tracking-wider mb-1">Total balance</div>
              <div className="font-display text-4xl leading-none">{free + paid}</div>
              <div className="text-xs text-primary-foreground/60 mt-1">credits</div>
            </div>
            <div className="rounded-2xl bg-secondary/60 border border-border p-4 space-y-3">
              <div>
                <div className="text-xs text-muted-foreground">Free credits</div>
                <div className="font-display text-2xl text-foreground">{free}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Paid / earned</div>
                <div className="font-display text-2xl text-foreground">{paid}</div>
              </div>
            </div>
          </div>

          <div className="text-xs text-muted-foreground bg-secondary/40 rounded-xl px-4 py-3 leading-relaxed">
            Each wishlist creation costs 1 credit. You earn 1 credit back when a wishlist is marked complete with at least one gift received.
          </div>

          <Link to="/credits">
            <Button className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-11 gap-2">
              <Coins className="h-4 w-4" /> Get more credits <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </section>

        {/* ── Email notifications ── */}
        <section className="bg-card border border-border rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="font-display text-lg">Email notifications</h2>
          </div>
          <p className="text-xs text-muted-foreground -mt-2">
            Choose which emails you'd like to receive. Account &amp; security emails are always sent.
          </p>
          {unsubscribedAll && (
            <p className="text-xs bg-secondary/60 border border-border rounded-lg px-3 py-2 text-foreground/80">
              You've unsubscribed from all notification emails. Turn any category on below to re-enable.
            </p>
          )}
          <div className="divide-y divide-border">
            {EMAIL_CATEGORIES.map(c => {
              const on = prefEnabled(c.key);
              const saving = savingPref === c.key;
              return (
                <div key={c.key} className="flex items-center gap-3 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">{c.label}</div>
                    <div className="text-xs text-muted-foreground">{c.desc}</div>
                  </div>
                  <button
                    role="switch" aria-checked={on} aria-label={c.label} disabled={saving}
                    onClick={() => togglePref(c.key)}
                    className={cn("relative h-6 w-11 rounded-full transition-colors flex-shrink-0 disabled:opacity-60",
                      on ? "bg-primary" : "bg-border")}>
                    <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
                      on ? "left-[22px]" : "left-0.5")} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── PWA install prompt ── */}
        {installable && (
          <section className="rounded-3xl bg-gradient-hero text-primary-foreground p-6 shadow-pop relative overflow-hidden">
            <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider bg-white/20 rounded-full px-2.5 py-1 mb-3">
              <Smartphone className="h-3.5 w-3.5" /> Install app
            </div>
            <h2 className="font-display text-2xl leading-tight mb-1">Add to home screen</h2>
            <p className="text-sm text-white/80 mb-4">Use Pickabuuu like a real app: full-screen, fast, one tap.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-white/15 backdrop-blur p-3">
                <div className="font-semibold mb-1">iPhone (Safari)</div>
                Tap <Share2 className="inline h-3 w-3 mx-0.5" /> Share → <span className="font-medium">Add to Home Screen</span>
              </div>
              <div className="rounded-2xl bg-white/15 backdrop-blur p-3">
                <div className="font-semibold mb-1">Android (Chrome)</div>
                Menu → <span className="font-medium">Install app</span>
              </div>
            </div>
          </section>
        )}

        {/* ── Refer a friend ── */}
        <ReferralCard />

        {/* ── Sign out ── */}
        <Button variant="outline" onClick={async () => { await signOut(); toast.success("Signed out"); navigate("/"); }}
          className="w-full rounded-full h-11">
          <LogOut className="mr-1.5 h-4 w-4" /> Sign out
        </Button>
      </main>
      <SiteFooter />
      <BottomNav />

      <ImageCropperModal
        open={!!cropFile}
        onOpenChange={(open) => !open && setCropFile(null)}
        imageSrc={cropFile?.url || ""}
        onCropComplete={(file) => uploadPhoto(file)}
        aspect={1}
      />
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: React.FC<any>; label: string; value?: string | null }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <Icon className="h-4 w-4 text-primary flex-shrink-0" />
      <span className="text-sm text-muted-foreground w-28 flex-shrink-0">{label}</span>
      <span className="text-sm font-medium text-foreground flex-1 min-w-0 truncate">{value || <span className="text-muted-foreground/50">—</span>}</span>
    </div>
  );
}
