import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Mail } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return toast.error("Enter your email address");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      setSent(true);
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Reset Password" noindex />
      <SiteHeader />
      <div className="container max-w-md py-20">
        <div className="bg-card border border-border rounded-3xl p-10 shadow-card">
          {sent ? (
            <div className="text-center">
              <div className="h-16 w-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                <Mail className="h-8 w-8 text-accent" />
              </div>
              <h1 className="font-display text-3xl font-medium mb-2">Check your inbox</h1>
              <p className="text-muted-foreground leading-relaxed mb-6">
                If <strong className="text-foreground">{email}</strong> is registered, we've sent a password reset link. It expires in 1 hour.
              </p>
              <p className="text-sm text-muted-foreground">
                Didn't receive it? Check your spam folder, or{" "}
                <button onClick={() => setSent(false)} className="text-primary underline">try again</button>.
              </p>
            </div>
          ) : (
            <>
              <h1 className="font-display text-4xl font-medium mb-2">Forgot password?</h1>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                Enter your registered email and we'll send you a link to reset your password.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="email">Email address</Label>
                  <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com" autoComplete="email" required />
                </div>
                <Button type="submit" disabled={loading}
                  className={cn(
                    "w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 rounded-full transition duration-300",
                    !email.trim() ? "opacity-50 grayscale cursor-not-allowed hover:bg-primary" : ""
                  )}>
                  {loading ? "Sending…" : "Send reset link"}
                </Button>
              </form>
              <div className="mt-6 text-center text-sm text-muted-foreground">
                Remembered your password?{" "}
                <Link to="/auth?mode=signin" className="text-primary font-medium hover:underline">Sign in</Link>
              </div>
            </>
          )}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
