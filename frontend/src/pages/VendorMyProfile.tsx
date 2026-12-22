import { useRef, useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { BASE_URL } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { VendorSiteHeader } from "@/components/VendorSiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Store, Loader2, Camera, Upload, Trash2, Edit2, Save, X, Phone, MapPin, Globe, Instagram, Info, LayoutDashboard, CheckCircle2, Image, Lock, Eye, EyeOff } from "lucide-react";
import logoSrc from "@/assets/Colored_white.png";
import { ImageCropperModal } from "@/components/ui/image-cropper";
import { compressImage } from "@/lib/imageCompress";
import { cn } from "@/lib/utils";
import { VendorGalleryCard } from "@/components/VendorGalleryCard";

interface Vendor {
  id: number; slug: string; business_name: string; category: string; subcategory: string | null;
  city: string; areas_served: string | null; about: string | null; banner_url: string | null;
  website_url: string | null; whatsapp_number: string | null; instagram_url: string | null;
  is_verified: boolean; total_leads: number; profile_views: number; gallery_urls: string | null;
  accepting_leads: boolean; unavailable_dates: string | null;
}

export default function VendorMyProfile() {
  const [searchParams] = useSearchParams();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(searchParams.get("edit") === "true");
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [isCurrentPasswordCorrect, setIsCurrentPasswordCorrect] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  // Cropper state
  const [cropFile, setCropFile] = useState<{ url: string; file: File } | null>(null);

  const [form, setForm] = useState({
    business_name: "",
    category: "",
    whatsapp_number: "",
    city: "",
    areas_served: "",
    website_url: "",
    instagram_url: "",
    about: "",
    accepting_leads: true
  });

  useEffect(() => {
    const token = vendorSession.get();
    if (!token) { navigate("/vendor/login"); return; }
    vapi.get<Vendor>("/vendor-auth/me")
      .then(v => {
        setVendor(v);
        setForm({
          business_name: v.business_name || "",
          category: v.category || "",
          whatsapp_number: v.whatsapp_number || "",
          city: v.city || "",
          areas_served: v.areas_served || "",
          website_url: v.website_url || "",
          instagram_url: v.instagram_url || "",
          about: v.about || "",
          accepting_leads: v.accepting_leads ?? true
        });
      })
      .catch(() => navigate("/vendor/login"))
      .finally(() => setLoading(false));
  }, [navigate]);

  useEffect(() => {
    if (!currentPassword) {
      setIsCurrentPasswordCorrect(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await vapi.post<{ correct: boolean }>("/vendor/me/check-password", { password: currentPassword });
        setIsCurrentPasswordCorrect(res?.correct || false);
      } catch {
        setIsCurrentPasswordCorrect(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [currentPassword]);

  const startEdit = () => setEditing(true);

  const parsedGallery = useMemo(() => {
    try { return JSON.parse(vendor?.gallery_urls || "[]"); } catch { return []; }
  }, [vendor?.gallery_urls]);

  const saveEdit = async () => {
    setSaving(true);
    try {
      await vapi.put("/vendor/me", {
        about: form.about,
        website_url: form.website_url,
        whatsapp_number: form.whatsapp_number,
        instagram_url: form.instagram_url,
        areas_served: form.areas_served,
        accepting_leads: form.accepting_leads
      });
      // Updating local vendor state
      setVendor(prev => prev ? { ...prev, ...form } : null);
      toast.success("Profile updated");
      setEditing(false);
    } catch (e: any) {
      toast.error(e.message ?? "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error("Current password is required");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setChangingPassword(true);
    try {
      await vapi.put("/vendor/me/password", { currentPassword, newPassword });
      toast.success("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setIsCurrentPasswordCorrect(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update password");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleBannerSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropFile({ url: URL.createObjectURL(file), file });
    e.target.value = "";
  };

  const uploadBanner = async (file: File) => {
    setBusy(true);
    try {
      const blob = await compressImage(file, 800 * 1024);
      const jpegFile = new File([blob], "banner.jpg", { type: "image/jpeg" });
      const fd = new FormData();
      fd.append("banner", jpegFile);
      
      const token = vendorSession.get();
      const res = await fetch(`${BASE_URL}/vendor/me/upload`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: fd
      });
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText || "Server error");
      }
      const v = await vapi.get<Vendor>("/vendor-auth/me");
      setVendor(v);
      toast.success("Profile photo updated!");
    } catch (err: any) { toast.error("Upload failed: " + err.message); }
    finally { setBusy(false); }
  };

  if (loading) return <div className="min-h-screen grid place-items-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!vendor) return null;

  return (
    <div className="min-h-screen bg-background">
      <Seo title="My Profile | Vendor" noindex />

      <main className="container max-w-2xl py-8 space-y-5">
        {/* Top Profile Card */}
        <div className="bg-card border border-border/50 rounded-[1.5rem] p-6 shadow-sm flex items-center gap-5">
          <div className="relative flex-shrink-0">
            <div className="h-20 w-20 rounded-full overflow-hidden bg-secondary border border-border grid place-items-center text-2xl font-display text-primary">
              {vendor.banner_url ? <img src={vendor.banner_url} alt="Profile" className="h-full w-full object-cover" /> : <Store className="h-8 w-8" />}
            </div>

            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleBannerSelect} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl truncate">{vendor.business_name}</h1>
            <p className="text-sm text-muted-foreground truncate mt-0.5">{vendor.category}</p>
            {vendor.banner_url ? (
               <button onClick={() => fileRef.current?.click()} disabled={busy} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mt-1.5">
                 <Camera className="h-3 w-3" /> Change logo
               </button>
            ) : (
              <button onClick={() => fileRef.current?.click()} disabled={busy} className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-1.5 text-left">
                <Camera className="h-3 w-3 flex-shrink-0" /> Add a logo for customers
              </button>
            )}
          </div>
          <button onClick={editing ? () => setEditing(false) : startEdit}
            className={`h-9 w-9 rounded-full border flex items-center justify-center flex-shrink-0 transition ${editing ? "border-destructive text-destructive" : "border-border/50 text-muted-foreground hover:border-primary hover:text-primary shadow-sm"}`}>
            {editing ? <X className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
          </button>
        </div>

        {/* Details Card */}
        <section className="bg-card border border-border/50 shadow-sm rounded-[1.5rem] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg">Business details</h2>
            </div>
            {editing && (
              <Button onClick={saveEdit} disabled={saving} size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-8 px-4 gap-1.5">
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
              </Button>
            )}
          </div>

          {editing ? (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Business name (Cannot change)</Label>
                  <Input value={vendor.business_name} disabled className="mt-1 opacity-60" />
                </div>
                <div>
                  <Label className="text-xs">Category (Cannot change)</Label>
                  <Input value={vendor.category} disabled className="mt-1 opacity-60" />
                </div>
                <div>
                  <Label className="text-xs">City (Cannot change)</Label>
                  <Input value={vendor.city} disabled className="mt-1 opacity-60" />
                </div>
                <div>
                  <Label htmlFor="areas" className="text-xs">Areas served</Label>
                  <Input id="areas" value={form.areas_served} onChange={e => setForm({ ...form, areas_served: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="whatsapp" className="text-xs">WhatsApp number</Label>
                  <Input id="whatsapp" value={form.whatsapp_number} onChange={e => setForm({ ...form, whatsapp_number: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="website" className="text-xs">Website URL</Label>
                  <Input id="website" value={form.website_url} onChange={e => setForm({ ...form, website_url: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="instagram" className="text-xs">Instagram URL</Label>
                  <Input id="instagram" value={form.instagram_url} onChange={e => setForm({ ...form, instagram_url: e.target.value })} className="mt-1" />
                </div>
              </div>
              <div>
                <Label htmlFor="about" className="text-xs">About</Label>
                <textarea id="about" rows={3} value={form.about} onChange={e => setForm({ ...form, about: e.target.value })} className="w-full mt-1 rounded-xl border border-border bg-background p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button onClick={() => setForm({...form, accepting_leads: !form.accepting_leads})} type="button"
                  className={`w-11 h-6 rounded-full flex items-center p-1 transition-colors ${form.accepting_leads ? "bg-primary" : "bg-muted"}`}>
                  <div className={`bg-white w-4 h-4 rounded-full shadow-sm transition-transform ${form.accepting_leads ? "translate-x-5" : "translate-x-0"}`} />
                </button>
                <div className="text-sm">Accepting new leads</div>
              </div>
            </div>
          ) : (
            <div className="space-y-0 divide-y divide-border">
              <DetailRow icon={Store} label="Business name" value={vendor.business_name} />
              <DetailRow icon={Info} label="Category" value={vendor.category} />
              <DetailRow icon={Phone} label="WhatsApp" value={vendor.whatsapp_number} />
              <DetailRow icon={MapPin} label="City" value={vendor.city} />
              <DetailRow icon={MapPin} label="Areas served" value={vendor.areas_served} />
              <DetailRow icon={Globe} label="Website" value={vendor.website_url} />
              <DetailRow icon={Instagram} label="Instagram" value={vendor.instagram_url} />
              <DetailRow icon={CheckCircle2} label="Status" value={vendor.accepting_leads ? "Accepting leads" : "Not accepting leads"} />
            </div>
          )}
        </section>

        {/* Portfolio Gallery Card */}
        <VendorGalleryCard vendor={vendor} onUpdate={setVendor} />

        {/* Security Card */}
        <section className="bg-card border border-border/50 shadow-sm rounded-[1.5rem] p-6 space-y-6">
          <div className="flex items-center justify-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            <h2 className="font-display text-lg">Security & Login</h2>
          </div>
          
          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-sm mx-auto w-full">
            <div>
              <Label className="text-xs">Current Password</Label>
              <div className="relative mt-1">
                <Input 
                  type={showCurrentPassword ? "text" : "password"} 
                  value={currentPassword} 
                  onChange={(e) => setCurrentPassword(e.target.value)} 
                  placeholder="Enter current password" 
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
              <div className="text-right mt-1.5">
                <a href="/vendor/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</a>
              </div>
            </div>
            <div>
              <Label className="text-xs">New Password</Label>
              <div 
                title={!isCurrentPasswordCorrect ? "First enter a current password" : undefined}
                className={cn("mt-1 relative", !isCurrentPasswordCorrect && "cursor-not-allowed")}
              >
                <Input 
                  type={showNewPassword ? "text" : "password"} 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)} 
                  placeholder="Enter new password (min. 8 characters)" 
                  className={cn("pr-10", !isCurrentPasswordCorrect && "pointer-events-none opacity-60")}
                  minLength={8}
                  required
                  disabled={!isCurrentPasswordCorrect}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  disabled={!isCurrentPasswordCorrect}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {showNewPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <Button 
              type="submit" 
              disabled={changingPassword || newPassword.length < 8 || !isCurrentPasswordCorrect} 
              size="sm" 
              className={cn(
                "w-full h-11 text-sm rounded-lg transition-all",
                (!isCurrentPasswordCorrect || newPassword.length < 8) 
                  ? "bg-[#9d9894] text-white hover:bg-[#9d9894] cursor-not-allowed !pointer-events-auto !opacity-100" 
                  : "bg-[#8A4F57] text-white hover:bg-[#8A4F57]/90 shadow-sm"
              )}>
              {changingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : "Change Password"}
            </Button>
          </form>
        </section>
      </main>
      
      <ImageCropperModal
        open={!!cropFile}
        onOpenChange={(open) => !open && setCropFile(null)}
        imageSrc={cropFile?.url || ""}
        onCropComplete={(file) => uploadBanner(file)}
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
