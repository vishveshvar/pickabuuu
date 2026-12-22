import { useEffect, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("No verification token found in the link.");
      return;
    }
    api.get<{ message: string }>(`/auth/verify-email?token=${token}`)
      .then(data => {
        setStatus("success");
        setMessage(data.message);
      })
      .catch(err => {
        setStatus("error");
        setMessage(err.message ?? "This verification link is invalid or has expired.");
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-background">
      <Seo title="Verify Email" noindex />
      <SiteHeader />
      <div className="container max-w-md py-20">
        <div className="bg-card border border-border rounded-3xl p-10 shadow-card text-center">
          {status === "loading" && (
            <>
              <Loader2 className="h-12 w-12 mx-auto mb-4 text-primary animate-spin" />
              <h1 className="font-display text-3xl font-medium mb-2">Verifying your email…</h1>
              <p className="text-muted-foreground">Just a moment.</p>
            </>
          )}
          {status === "success" && (
            <>
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="h-8 w-8 text-primary" />
              </div>
              <h1 className="font-display text-3xl font-medium mb-2">Email verified!</h1>
              <p className="text-muted-foreground mb-8 leading-relaxed">{message}</p>
              <Button onClick={() => navigate("/auth?mode=signin")}
                className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 rounded-full">
                Sign in to your account
              </Button>
            </>
          )}
          {status === "error" && (
            <>
              <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                <XCircle className="h-8 w-8 text-destructive" />
              </div>
              <h1 className="font-display text-3xl font-medium mb-2">Link expired</h1>
              <p className="text-muted-foreground mb-8 leading-relaxed">{message}</p>
              <Link to="/auth?mode=signup">
                <Button variant="outline" className="w-full h-11 rounded-full">
                  Create a new account
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
