import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ShieldCheck, Loader2, Eye, EyeOff } from "lucide-react";
import logoSrc from "@/assets/Colored.png";
import { cn } from "@/lib/utils";
import { z } from "zod";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user, loading: authLoading, refreshUser } = useAuth();

  useEffect(() => {
    if (!authLoading && user?.is_admin) {
      navigate("/admin");
    }
  }, [user, authLoading, navigate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);

    setLoading(true);
    try {
      // Dedicated platform-admin and team login
      const res = await api.post<{ token: string; email: string }>("/admin/auth/login", {
        email,
        password,
      });

      localStorage.setItem("pickabuuu_token", res.token);
      await refreshUser();
      navigate("/admin");
    } catch (err: any) {
      toast.error(err.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background grid place-items-center p-4">
      <Seo title="Admin Login" noindex />
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src={logoSrc} alt="Pickabuuu" className="h-28 w-auto mx-auto mb-6" />
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display text-3xl text-foreground">Admin Login</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Restricted access. Authorised personnel only.
          </p>
        </div>

        <div className="bg-card border border-border rounded-3xl p-8 shadow-card">
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@pickabuuu.com"
                autoComplete="email"
                required
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative mt-1">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  minLength={6}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className={cn(
                "w-full h-11 rounded-full bg-foreground text-background hover:bg-foreground/90 font-semibold mt-2 transition duration-300",
                !(email && password) ? "opacity-50 grayscale cursor-not-allowed hover:bg-foreground" : ""
              )}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="mr-2 h-4 w-4" /> Sign in to Admin Panel
                </>
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          <a 
            href={`${window.location.protocol}//${window.location.host.startsWith("admin.") ? window.location.host.substring(6) : window.location.host}`} 
            className="hover:text-foreground transition"
          >
            Return to Pickabuuu
          </a>
        </p>
      </div>
    </div>
  );
}
