import { useState } from "react";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Store, Mail, Lock, Loader2, ArrowRight, MessageSquare, Eye, EyeOff } from "lucide-react";
import logoSrc from "@/assets/Colored.png";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function VendorForgotPassword() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [busy, setBusy] = useState(false);
  
  const [email, setEmail] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  
  const [otpMethod, setOtpMethod] = useState<"email" | "whatsapp" | null>(null);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) return;
    setBusy(true);
    try {
      const res = await vapi.post<{ email: string; whatsapp: string }>("/vendor-auth/forgot-password", { email });
      setMaskedEmail(maskEmail(res?.email || ""));
      setMaskedPhone(maskPhone(res?.whatsapp || ""));
      setStep(2);
    } catch (err: any) {
      toast.error(err.message || "Vendor not found.");
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (method: "email" | "whatsapp") => {
    setBusy(true);
    try {
      await vapi.post("/vendor-auth/send-otp", { email, method });
      setOtpMethod(method);
      toast.success(`OTP sent to your ${method === "whatsapp" ? "WhatsApp" : "Email"}!`);
      setStep(3);
    } catch (err: any) {
      toast.error(err.message || "Failed to send OTP.");
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error("OTP must be 6 digits.");
    if (newPassword.length < 8) return toast.error("Password must be at least 8 characters.");
    setBusy(true);
    try {
      const res = await vapi.post<{ token: string }>("/vendor-auth/reset-password", { email, otp, newPassword });
      if (res?.token) {
        vendorSession.set(res.token);
        toast.success("Password reset successfully!");
        window.location.href = "/vendor/dashboard";
      }
    } catch (err: any) {
      toast.error(err.message || "Invalid OTP or request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background grid place-items-center p-4">
      <Seo title="Forgot Password | Vendor" noindex />
      <div className="w-full max-w-sm">
        <img src={logoSrc} alt="Pickabuuu" className="h-24 w-auto mx-auto mb-6" />
        
        <div className="bg-card border border-border rounded-3xl p-8 shadow-card">
          <div className="flex items-center gap-2 mb-1 text-primary">
            <Store className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Vendor portal</span>
          </div>
          <h1 className="font-display text-3xl mb-1">Reset password</h1>

          {step === 1 && (
            <>
              <p className="text-sm text-muted-foreground mb-6">Enter your registered business email to find your account.</p>
              <form onSubmit={handleLookup} className="space-y-4">
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    placeholder="business@example.com"
                    autoComplete="email" 
                    className="pl-10 h-12 rounded-xl" 
                    required 
                  />
                </div>
                <Button type="submit" disabled={busy || !email.includes("@")} className="w-full h-12 rounded-full transition duration-300">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Find account <ArrowRight className="ml-2 h-4 w-4" /></>}
                </Button>
              </form>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm text-muted-foreground mb-6">How do you want to receive your reset OTP?</p>
              <div className="space-y-3">
                <button 
                  onClick={() => handleSendOtp("email")}
                  disabled={busy}
                  className="w-full flex items-center justify-between p-4 rounded-xl border border-border hover:border-primary transition-colors text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 text-primary grid place-items-center group-hover:bg-primary group-hover:text-white transition-colors">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium text-sm">Send to Email</div>
                      <div className="text-xs text-muted-foreground">{maskedEmail}</div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                </button>
                
                {maskedPhone && (
                  <button 
                    onClick={() => handleSendOtp("whatsapp")}
                    disabled={busy}
                    className="w-full flex items-center justify-between p-4 rounded-xl border border-border hover:border-[#25D366] transition-colors text-left group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-[#25D366]/10 text-[#25D366] grid place-items-center group-hover:bg-[#25D366] group-hover:text-white transition-colors">
                        <MessageSquare className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-medium text-sm">Send to WhatsApp</div>
                        <div className="text-xs text-muted-foreground">{maskedPhone}</div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-[#25D366]" />
                  </button>
                )}
              </div>
              <button onClick={() => setStep(1)} className="mt-6 w-full text-xs text-muted-foreground hover:underline">
                Use a different email
              </button>
            </>
          )}

          {(step === 3 || step === 4) && (
            <>
              <p className="text-sm text-muted-foreground mb-6">
                Enter the 6-digit OTP sent to your {otpMethod === "whatsapp" ? "WhatsApp" : "Email"} and set a new password.
              </p>
              <form onSubmit={handleReset} className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <Input 
                      type="text" 
                      value={otp} 
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} 
                      placeholder="6-digit OTP"
                      className="h-12 rounded-xl text-center text-lg tracking-widest font-mono" 
                      required 
                    />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      type={showPassword ? "text" : "password"} 
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)} 
                      placeholder="New password (min. 8 characters)"
                      className="pl-10 pr-10 h-12 rounded-xl" 
                      minLength={8}
                      required 
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" disabled={busy || otp.length !== 6 || newPassword.length < 8} className="w-full h-12 rounded-full transition duration-300">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & Reset"}
                </Button>
              </form>
              <button onClick={() => setStep(2)} className="mt-6 w-full text-xs text-muted-foreground hover:underline">
                Go back
              </button>
            </>
          )}

          {step === 1 && (
            <p className="mt-5 text-center text-xs text-muted-foreground">
              Remember your password? <a href="/vendor/login" className="text-primary hover:underline">Log in</a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function maskEmail(email: string) {
  if (!email) return "";
  const [name, domain] = email.split("@");
  if (!domain) return email;
  if (name.length <= 2) return `${name}***@${domain}`;
  return `${name[0]}${name[1]}***@${domain}`;
}

function maskPhone(phone: string) {
  if (!phone) return "";
  const clean = phone.replace(/\D/g, "");
  if (clean.length < 4) return clean;
  return `+** *** *** ${clean.slice(-4)}`;
}
