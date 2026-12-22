import { useState } from "react";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Store, Mail, Lock, Loader2, ArrowLeft, Eye, EyeOff } from "lucide-react";
import logoSrc from "@/assets/Colored.png";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function VendorLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@") || !password) return;
    setBusy(true);
    try {
      const res = await vapi.post<{ token: string }>("/vendor-auth/login", { 
        email: email.trim().toLowerCase(),
        password 
      });
      if (res?.token) {
        vendorSession.set(res.token);
        window.location.href = "/vendor/dashboard";
      }
    } catch (e: any) { 
      toast.error(e.message || "Invalid email or password."); 
    }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-background grid place-items-center p-4">
      <Seo title="Vendor Login" noindex />
      <div className="w-full max-w-sm">
        <img src={logoSrc} alt="Pickabuuu" className="h-28 w-auto mx-auto mb-6" />
        
        <div className="bg-card border border-border rounded-3xl p-8 shadow-card">
          <div className="flex items-center gap-2 mb-1 text-primary">
            <Store className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Vendor portal</span>
          </div>
          <h1 className="font-display text-3xl mb-1">Vendor login</h1>
          <p className="text-sm text-muted-foreground mb-6">Enter your email and password to access your dashboard.</p>
          
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-3">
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
              
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  type={showPassword ? "text" : "password"} 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  placeholder="Password"
                  autoComplete="current-password" 
                  className="pl-10 pr-10 h-12 rounded-xl" 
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
              <div className="flex justify-end">
                <a href="/vendor/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</a>
              </div>
            </div>

            <Button type="submit" disabled={busy}
              className={cn(
                "w-full h-12 rounded-full transition duration-300 mt-2",
                (!email.includes("@") || !password) ? "opacity-50 grayscale cursor-not-allowed" : ""
              )}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in to Dashboard"}
            </Button>
          </form>
          
          <p className="mt-5 text-center text-xs text-muted-foreground">
            Not a vendor yet? <a href="/vendors/register" className="text-primary hover:underline">Register your business</a>
          </p>
          
          <div className="mt-6 pt-5 border-t border-border/50 flex justify-center">
            <a href="/" className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1.5 transition-colors">
              <ArrowLeft className="h-3 w-3" /> Return to User Site
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
