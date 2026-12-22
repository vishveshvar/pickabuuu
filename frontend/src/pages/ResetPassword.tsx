import { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (!token) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="container max-w-md py-20 text-center">
          <p className="text-muted-foreground mb-4">Invalid reset link.</p>
          <Link to="/forgot-password" className="text-primary underline">Request a new one</Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    if (password !== confirm) return toast.error("Passwords do not match");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (err: any) {
      toast.error(err.message ?? "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Set New Password" noindex />
      <SiteHeader />
      <div className="container max-w-md py-20">
        <div className="bg-card border border-border rounded-3xl p-10 shadow-card">
          {done ? (
            <div className="text-center">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-primary" />
              </div>
              <h1 className="font-display text-3xl font-medium mb-2">Password updated!</h1>
              <p className="text-muted-foreground mb-8">You can now sign in with your new password.</p>
              <Button onClick={() => navigate("/auth?mode=signin")}
                className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 rounded-full">
                Sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-4xl font-medium mb-2">New password</h1>
              <p className="text-muted-foreground mb-6">Choose a strong password for your account.</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <Label htmlFor="pw">New password</Label>
                  <Input id="pw" type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                    autoComplete="new-password" placeholder="Min. 6 characters" required minLength={6} className="pr-10" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-9 text-muted-foreground hover:text-foreground focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="relative">
                  <Label htmlFor="cpw">Confirm new password</Label>
                  <Input id="cpw" type={showPassword ? "text" : "password"} value={confirm} onChange={e => setConfirm(e.target.value)}
                    autoComplete="new-password" placeholder="Repeat password" required className="pr-10" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-9 text-muted-foreground hover:text-foreground focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button type="submit" disabled={loading}
                  className={cn(
                    "w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 rounded-full transition duration-300",
                    !(password && confirm) ? "opacity-50 grayscale cursor-not-allowed hover:bg-primary" : ""
                  )}>
                  {loading ? "Updating…" : "Update password"}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
