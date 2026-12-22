import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { BRAND } from "@/lib/constants";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteFooter } from "@/components/SiteFooter";
import { hasDraft } from "@/lib/wishlistDraft";
import { saveSignupAvatar, flushSignupAvatar } from "@/lib/signupAvatar";
import { compressImage } from "@/lib/imageCompress";
import {
  ChevronLeft, Mail, Lock, User, Phone, MapPin, Calendar,
  Eye, EyeOff, ArrowRight, Gift, Shield, Users, Camera, Loader2, X,
} from "lucide-react";

const SOCIALS = [
  { href: "https://www.instagram.com/pickabuuugifts/", label: "Instagram", path: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" },
  { href: "https://www.facebook.com/pickabuuugifts/", label: "Facebook", path: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" },
  { href: "https://www.youtube.com/@pickabuuugifts", label: "YouTube", path: "M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z" },
  { href: "https://x.com/pickabuuugifts", label: "X / Twitter", path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" },
];
import { cn } from "@/lib/utils";
import logoSrc from "@/assets/Colored_white.png";

type Mode = "signin" | "signup";

// Signup now collects only the essentials — name, email, password (+ an optional
// profile photo). Everything else (phone, gender, city, address…) is filled in
// later on the profile page.
interface SignupData {
  name: string; email: string; password: string; referral_code: string;
}
const EMPTY: SignupData = { name: "", email: "", password: "", referral_code: "" };

// Google G logo SVG
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 flex-shrink-0" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

// Input with a left icon and optional right element
function FieldInput({
  id, label, required, type = "text", value, onChange, placeholder, autoComplete, rightSlot, icon: Icon, error
}: {
  id: string; label: string; required?: boolean; type?: string;
  value: string; onChange: (v: string) => void; placeholder?: string;
  autoComplete?: string; rightSlot?: React.ReactNode; icon: React.FC<any>; error?: string | null;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-foreground mb-1.5">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
          <Icon className={cn("h-4 w-4", error ? "text-destructive" : "")} />
        </span>
        <input
          id={id} type={type} value={value}
          required={required}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder} autoComplete={autoComplete}
          className={cn(
            "w-full h-12 pl-11 pr-4 rounded-xl border bg-white text-foreground text-sm transition focus:outline-none focus:ring-2",
            error 
              ? "border-destructive text-destructive placeholder:text-destructive/50 focus:ring-destructive/30 focus:border-destructive"
              : "border-border placeholder:text-muted-foreground focus:ring-primary/30 focus:border-primary"
          )}
          style={{ paddingRight: rightSlot ? "3rem" : undefined }}
        />
        {rightSlot && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2">{rightSlot}</span>
        )}
      </div>
      {error && (
        <p className="mt-1.5 text-xs text-destructive font-medium">{error}</p>
      )}
    </div>
  );
}

export default function AuthPage() {
  const { user, loading: authLoading, signIn, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  // A pending wishlist draft (guest filled the form, then came to sign up) sends
  // them back to /create so it can auto-create — even if they verified email and
  // signed in later without the original ?redirect param.
  const redirect = params.get("redirect") || (hasDraft() ? "/create" : "/dashboard");

  // Capture referral code from URL and persist to localStorage
  const refCode = params.get("ref");
  if (refCode) localStorage.setItem("pickabuuu_ref", refCode);

  const urlMode = params.get("mode") === "signup" ? "signup" : "signin";
  const [mode, setMode] = useState<Mode>(urlMode);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [resending, setResending] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // Sign-in
  const [siEmail, setSiEmail] = useState("");
  const [siPassword, setSiPassword] = useState("");

  // Sign-up
  const [data, setData] = useState<SignupData>(() => ({
    ...EMPTY,
    referral_code: params.get("ref") || localStorage.getItem("pickabuuu_ref") || ""
  }));
  const set = (k: keyof SignupData, v: string) => setData(p => ({ ...p, [k]: v }));
  // Optional profile photo, held locally (data URL) until the user is signed in.
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);

  const pickAvatar = async (file: File) => {
    setAvatarBusy(true);
    try {
      const blob = await compressImage(file);
      const reader = new FileReader();
      reader.onload = () => setAvatar(typeof reader.result === "string" ? reader.result : null);
      reader.readAsDataURL(blob);
    } catch {
      toast.error("Couldn't read that image. Try another.");
    } finally {
      setAvatarBusy(false);
    }
  };

  const switchMode = (m: Mode) => { 
    setParams(prev => {
      const p = new URLSearchParams(prev);
      p.set("mode", m);
      return p;
    });
  };

  useEffect(() => {
    if (urlMode !== mode) {
      setMode(urlMode);
      setDone(false);
      setData({ ...EMPTY, referral_code: localStorage.getItem("pickabuuu_ref") || "" });
      setAvatar(null);
    }
  }, [urlMode, mode]);
  useEffect(() => {
    // If the user is already logged in and there's no admin invite token,
    // redirect them away from the auth page.
    if (!authLoading && user && !params.get("admin_invite_token")) {
      navigate(redirect, { replace: true });
    }
  }, [user, authLoading, navigate, redirect, params]);

  // Handle admin invite token if user is already logged in
  useEffect(() => {
    const inviteToken = params.get("admin_invite_token");
    if (inviteToken && user && !authLoading) {
      api.post<{ token: string }>("/auth/admin-invite/accept", { token: inviteToken })
        .then(async (res) => {
          localStorage.setItem("pickabuuu_token", res.token);
          toast.success("Admin invitation accepted!");
          await refreshUser();
          navigate("/admin");
        })
        .catch((err) => {
          toast.error(err.response?.data?.error || err.message || "Failed to accept invite");
          navigate("/dashboard");
        });
    }
  }, [user, authLoading, params, navigate, refreshUser]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailVal = (document.getElementById("si-email") as HTMLInputElement)?.value || siEmail;
    const passVal = (document.getElementById("si-pw") as HTMLInputElement)?.value || siPassword;
    if (!emailVal.trim()) return toast.error("Enter your email");
    if (!passVal) return toast.error("Enter your password");
    setLoading(true);
    try {
      await signIn(emailVal.trim(), passVal);
      // Apply a photo the user picked at signup (held until they could authenticate).
      if (await flushSignupAvatar()) await refreshUser();
      toast.success("Welcome back!");
      // If admin invite, the useEffect will catch it and redirect. Otherwise, normal redirect.
      if (!params.get("admin_invite_token")) {
        navigate(redirect, { replace: true });
      }
    } catch (err: any) {
      toast.error(err.message ?? "Sign-in failed");
    } finally { setLoading(false); }
  };

  const getPasswordError = (pw: string) => {
    if (pw.length < 8) return "Password must be at least 8 characters";
    if (!/[0-9]/.test(pw)) return "Password must contain at least one number";
    if (!/[A-Z]/.test(pw)) return "Password must contain at least one uppercase letter";
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pw)) return "Password must contain at least one symbol";
    return null;
  };

  const validateSignup = () => {
    if (!data.name.trim() || data.name.trim().length < 2) return "Enter your full name";
    if (!data.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return "Enter a valid email";
    const pwError = getPasswordError(data.password);
    if (pwError) return pwError;
    if (!agreed) return "Please accept the Terms & Privacy Policy";
    return null;
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateSignup();
    if (err) return toast.error(err);
    setLoading(true);
    try {
      await api.post("/auth/register", {
        name: data.name.trim(), email: data.email.trim().toLowerCase(),
        password: data.password,
        referral_code: data.referral_code.trim() || undefined,
        admin_invite_token: params.get("admin_invite_token") || undefined,
      });
      localStorage.removeItem("pickabuuu_ref");
      // Stash the optional photo; it's uploaded to their profile once they verify + sign in.
      if (avatar) saveSignupAvatar(avatar);
      setDone(true);
    } catch (err: any) {
      toast.error(err.message ?? "Registration failed");
    } finally { setLoading(false); }
  };

  const resendVerification = async () => {
    if (!data.email) return toast.error("No email to resend to");
    setResending(true);
    try {
      const r = await api.post<{ message: string }>("/auth/resend-verification", { email: data.email.trim().toLowerCase() });
      toast.success(r?.message ?? "Verification email sent. Check your inbox.");
    } catch (err: any) {
      toast.error(err.message ?? "Couldn't resend. Please try again.");
    } finally { setResending(false); }
  };

  // ── Verify email screen ────────────────────────────────────────────────────
  if (done) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Seo title="Verify Email" />
        <TopNav mode={mode} switchMode={switchMode} />
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-card p-8 text-center">
            <div className="h-16 w-16 rounded-full border-2 border-primary flex items-center justify-center mx-auto mb-5">
              <Mail className="h-7 w-7 text-primary" />
            </div>
            <h1 className="font-display text-3xl mb-2">Check your email</h1>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              We sent a verification link to <strong className="text-foreground">{data.email}</strong>.
              Click it to activate your account.
            </p>
            <button
              onClick={resendVerification}
              disabled={resending}
              className="w-full h-11 rounded-full bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition disabled:opacity-70 mb-3"
            >
              {resending ? "Sending…" : "Resend verification email"}
            </button>
            <p className="text-xs text-muted-foreground">
              Entered the wrong email?{" "}
              <button onClick={() => switchMode("signup")} className="text-primary underline">Start over</button>
            </p>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const isSignInValid = siEmail.trim() !== "" && siPassword !== "";
  const isSignUpValid = data.name.trim() !== "" && data.email.trim() !== "" && getPasswordError(data.password) === null && agreed;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Seo title={mode === "signup" ? "Create Account" : "Sign In"} description={mode === "signup" ? "Create your free Pickabuuu account. Build wishlists for weddings, birthdays, baby showers and share with your loved ones." : "Sign in to your Pickabuuu account to manage your wishlists, track gifts, and plan celebrations."} />
      <TopNav mode={mode} switchMode={switchMode} />

      <div className="flex-1 flex items-start justify-center px-4 py-8 md:py-12">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-card p-8">

          {/* ── Sign-in ── */}
          {mode === "signin" && (
            <>
              {/* Icon */}
              <div className="flex justify-center mb-5">
                <div className="h-14 w-14 rounded-full border-2 border-primary flex items-center justify-center">
                  <Lock className="h-6 w-6 text-primary" />
                </div>
              </div>
              <h1 className="font-display text-4xl text-center mb-1">Welcome back</h1>
              <p className="text-sm text-muted-foreground text-center mb-7">Sign in to your Pickabuuu account.</p>

              <form onSubmit={handleSignIn} className="space-y-4">
                <FieldInput id="si-email" label="Email address" required icon={Mail} type="email"
                  value={siEmail} onChange={setSiEmail} placeholder="you@example.com" autoComplete="email" />
                <FieldInput id="si-pw" label="Password" required icon={Lock}
                  type={showPw ? "text" : "password"} value={siPassword} onChange={setSiPassword}
                  placeholder="Your password" autoComplete="current-password"
                  rightSlot={
                    <button type="button" onClick={() => setShowPw(v => !v)} className="text-muted-foreground hover:text-foreground transition">
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  } />
                <div className="flex justify-end">
                  <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
                </div>
                <button type="submit" disabled={loading || !isSignInValid}
                  className={cn(
                    "w-full h-12 rounded-full bg-primary text-primary-foreground font-medium flex items-center justify-between px-6 transition duration-300 disabled:bg-[#8a8a8a] disabled:text-white disabled:cursor-not-allowed",
                    isSignInValid && !loading ? "hover:bg-primary/90" : ""
                  )}>
                  <span>{loading ? "Just a moment…" : "Sign in"}</span>
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>
              </form>

              <OrDivider />
              <GoogleButton />

              <p className="mt-5 text-center text-sm text-muted-foreground">
                New here?{" "}
                <button onClick={() => switchMode("signup")} className="text-primary font-semibold hover:underline">Get started</button>
              </p>
            </>
          )}

          {/* ── Sign-up ── */}
          {mode === "signup" && (
            <>
              {/* Icon */}
              <div className="flex justify-center mb-5">
                <div className="h-14 w-14 rounded-full border-2 border-primary flex items-center justify-center">
                  <Gift className="h-6 w-6 text-primary" />
                </div>
              </div>

              <h1 className="font-display text-4xl text-center mb-1">Let's begin</h1>
              <p className="text-sm text-muted-foreground text-center mb-7">Create your Pickabuuu account.</p>

              <form onSubmit={handleSignUp} className="space-y-4">
                {/* Optional profile photo */}
                <div className="flex flex-col items-center gap-2 pb-1">
                  <input ref={avatarRef} type="file" accept="image/*" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) pickAvatar(f); e.currentTarget.value = ""; }} />
                  <button type="button" onClick={() => avatarRef.current?.click()}
                    className="relative h-20 w-20 rounded-full border-2 border-dashed border-border bg-secondary/40 grid place-items-center overflow-hidden hover:border-primary/60 transition">
                    {avatarBusy
                      ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                      : avatar
                        ? <img src={avatar} alt="Selected avatar" className="h-full w-full object-cover" />
                        : <Camera className="h-6 w-6 text-muted-foreground" />}
                  </button>
                  {avatar ? (
                    <button type="button" onClick={() => setAvatar(null)} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
                      <X className="h-3 w-3" /> Remove photo
                    </button>
                  ) : (
                    <span className="text-xs text-muted-foreground">Add a profile photo <span className="opacity-70">(optional)</span></span>
                  )}
                </div>

                <FieldInput id="su-name" label="Full name" required icon={User}
                  value={data.name} onChange={v => set("name", v)} placeholder="Priya Sharma" autoComplete="name" />
                <FieldInput id="su-email" label="Email address" required icon={Mail} type="email"
                  value={data.email} onChange={v => set("email", v)} placeholder="priya@example.com" autoComplete="email" />
                <FieldInput id="su-pw" label="Password" required icon={Lock}
                  type={showPw ? "text" : "password"} value={data.password} onChange={v => set("password", v)}
                  placeholder="Min. 8 characters" autoComplete="new-password"
                  error={data.password.length > 0 ? getPasswordError(data.password) : null}
                  rightSlot={
                    <button type="button" onClick={() => setShowPw(v => !v)} className="text-muted-foreground hover:text-foreground transition">
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  } />
                <FieldInput id="su-ref" label="Referral Code (Optional)" icon={Users}
                  value={data.referral_code} onChange={v => set("referral_code", v)} placeholder="e.g. abcde12345" />

                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <div className="relative mt-0.5 flex-shrink-0">
                    <input type="checkbox" required checked={agreed} onChange={e => setAgreed(e.target.checked)} className="sr-only peer" />
                    <div className={cn("h-4 w-4 rounded border-2 flex items-center justify-center transition",
                      agreed ? "bg-primary border-primary" : "border-border bg-white")}>
                      {agreed && <svg viewBox="0 0 10 8" className="h-2.5 w-2.5" fill="none" stroke="white" strokeWidth="2"><path d="M1 4l2.5 2.5L9 1" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                    </div>
                  </div>
                  <span className="text-xs text-foreground/80 leading-relaxed">
                    I agree to the{" "}
                    <Link to="/terms" target="_blank" className="text-primary underline font-medium">Terms</Link> and{" "}
                    <Link to="/privacy" target="_blank" className="text-primary underline font-medium">Privacy Policy</Link>.
                  </span>
                </label>

                <button type="submit" disabled={loading || !isSignUpValid}
                  className={cn(
                    "w-full h-12 rounded-full bg-primary text-primary-foreground font-medium flex items-center justify-between px-6 transition duration-300 disabled:bg-[#8a8a8a] disabled:text-white disabled:cursor-not-allowed",
                    isSignUpValid && !loading ? "hover:bg-primary/90" : ""
                  )}>
                  <span>{loading ? "Creating account…" : "Create account"}</span>
                  {!loading && <ArrowRight className="h-4 w-4" />}
                </button>

                <OrDivider />
                <GoogleButton referralCode={data.referral_code.trim()} />
              </form>

              <p className="mt-5 text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <button onClick={() => switchMode("signin")} className="text-primary font-semibold hover:underline">Sign in</button>
              </p>
            </>
          )}
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}

// ── Shared sub-components ──────────────────────────────────────────────────

function TopNav({ mode, switchMode }: { mode: Mode; switchMode: (m: Mode) => void }) {
  return (
    <header className="w-full border-b border-black/20 py-3" style={{ backgroundColor: "hsl(351, 84%, 13%)" }}>
      <div className="w-full max-w-[1400px] mx-auto px-6 md:px-10 flex h-[44px] md:h-[56px] items-center justify-between gap-3">
        <Link to="/" aria-label={BRAND.name} className="relative flex items-center">
          <img src={logoSrc} alt={BRAND.name} className="h-[28px] md:h-[34px] w-auto select-none" />
        </Link>
        <div className="flex items-center gap-3">
          {mode === "signin" ? (
            <button onClick={() => switchMode("signup")}
              className="h-9 px-5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.18em] uppercase transition">
              Sign up
            </button>
          ) : (
            <button onClick={() => switchMode("signin")}
              className="h-9 px-5 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90 text-[11px] font-semibold tracking-[0.18em] uppercase transition">
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

// Google sign-in (GIS) is blocked inside embedded WebViews, so we hide the Google
// option (and its divider) when the page is running inside the Pickabuuu app.
function isInAppWebView(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /; wv\)/.test(ua) || /PickabuuuApp/i.test(ua); // Android WebView marker + our app marker
}

function OrDivider() {
  if (isInAppWebView()) return null;
  return (
    <div className="flex items-center gap-3 my-4">
      <div className="flex-1 h-px bg-border" />
      <span className="text-xs text-muted-foreground uppercase tracking-wider">or</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function GoogleButton({ referralCode }: { referralCode?: string }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { refreshUser } = useAuth();
  const divRef = useRef<HTMLDivElement>(null);
  const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || "27452959455-p7mjj4ctem4bk4qjhqs39k7gl27kjf4r.apps.googleusercontent.com";
  const inApp = isInAppWebView();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID || inApp) return;
    let cancelled = false;

    // Attach callback to window so it's always the latest one from the active mounted button
    (window as any)._activeGsiCallback = async (resp: any) => {
      setBusy(true);
      try {
        const refCode = referralCode || localStorage.getItem("pickabuuu_ref") || undefined;
        const res = await api.post<{ token: string }>("/auth/google", { credential: resp.credential, referral_code: refCode });
        localStorage.setItem("pickabuuu_token", res.token);
        localStorage.removeItem("pickabuuu_ref");
        await refreshUser();
        if (await flushSignupAvatar()) await refreshUser();
        toast.success("Signed in with Google");
        navigate(params.get("redirect") || (hasDraft() ? "/create" : "/dashboard"));
      } catch (e: any) {
        toast.error(e?.message ?? "Google sign-in failed");
      } finally {
        if (!cancelled) setBusy(false);
      }
    };

    const init = () => {
      const g = (window as any).google;
      if (!g?.accounts?.id || !divRef.current || cancelled) return false;
      
      if (!(window as any)._gsiInitialized) {
        g.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (resp: any) => {
            if ((window as any)._activeGsiCallback) {
              (window as any)._activeGsiCallback(resp);
            }
          },
        });
        (window as any)._gsiInitialized = true;
      }

      divRef.current.innerHTML = "";
      g.accounts.id.renderButton(divRef.current, {
        theme: "outline", size: "large", type: "standard",
        text: "continue_with", shape: "pill", logo_alignment: "center", width: 320,
      });
      return true;
    };

    if (init()) return;
    // The GIS script may still be loading — poll until it's ready.
    const t = setInterval(() => { if (init()) clearInterval(t); }, 200);
    return () => { cancelled = true; clearInterval(t); };
  }, [CLIENT_ID, navigate, refreshUser, referralCode, params, inApp]);

  // Inside the app's WebView, Google sign-in can't render — hide it entirely.
  if (inApp) return null;

  // No Client ID configured → keep the original disabled placeholder.
  if (!CLIENT_ID) {
    return (
      <div className="relative w-full">
        <button type="button" disabled
          className="w-full h-12 rounded-full border border-border bg-secondary/40 flex items-center justify-center gap-3 text-sm font-medium text-muted-foreground cursor-not-allowed opacity-60">
          <GoogleIcon />
          Continue with Google
        </button>
        <span className="absolute -top-2 -right-2 text-[9px] font-bold uppercase tracking-wide bg-accent text-accent-foreground rounded-full px-1.5 py-px leading-none">Soon</span>
      </div>
    );
  }

  return (
    <div className="w-full flex justify-center items-center min-h-[44px]">
      {busy ? <span className="text-sm text-muted-foreground">Signing in…</span> : <div ref={divRef} />}
    </div>
  );
}

function BottomStrip() {
  return (
    <footer className="border-t border-border bg-background mt-auto">
      <div className="container max-w-5xl py-6">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
          {/* Trust signals */}
          <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-foreground/40" />
              <div><div className="font-medium text-foreground/70">Secure</div><div>&amp; private</div></div>
            </div>
            <div className="hidden md:block w-px h-8 bg-border" />
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-foreground/40" />
              <div><div className="font-medium text-foreground/70">Made in</div><div>India 🇮🇳</div></div>
            </div>
            <div className="hidden md:block w-px h-8 bg-border" />
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-foreground/40" />
              <div><div className="font-medium text-foreground/70">Made for every</div><div>special occasion</div></div>
            </div>
          </div>

          {/* Footer links + socials */}
          <div className="flex flex-col items-center md:items-end gap-3">
            <div className="flex flex-wrap gap-4 text-[10px] uppercase tracking-[0.18em] font-semibold text-muted-foreground">
              <Link to="/pricing" className="hover:text-primary transition">Product</Link>
              <Link to="/about" className="hover:text-primary transition">Company</Link>
              <Link to="/privacy" className="hover:text-primary transition">Legal</Link>
              <a href="mailto:support@pickabuuu.com" className="hover:text-primary transition">Support</a>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {SOCIALS.map(({ href, label, path }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                  className="h-8 w-8 rounded-lg bg-secondary border border-border flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
                    <path d={path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
