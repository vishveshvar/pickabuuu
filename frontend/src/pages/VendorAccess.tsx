import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { Seo } from "@/components/Seo";
import { Loader2, XCircle } from "lucide-react";

// Consumes the emailed magic link (?token=…), exchanges it for a session, and
// redirects into the dashboard.
export default function VendorAccess() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = params.get("token");
    if (!token) { setError("This link is invalid."); return; }
    (async () => {
      try {
        const res = await vapi.post<{ token: string }>("/vendor-auth/verify", { token });
        vendorSession.set(res.token);
        navigate("/vendor/dashboard", { replace: true });
      } catch (e: any) {
        setError(e?.message ?? "This login link has expired.");
      }
    })();
  }, [params, navigate]);

  return (
    <div className="min-h-screen bg-background grid place-items-center p-4">
      <Seo title="Vendor Access" noindex />
      {error ? (
        <div className="text-center max-w-sm">
          <XCircle className="h-10 w-10 mx-auto text-destructive mb-3" />
          <p className="text-sm text-muted-foreground mb-4">{error}</p>
          <a href="/vendor/login" className="text-sm text-primary hover:underline">Request a new login link</a>
        </div>
      ) : (
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Signing you in…</p>
        </div>
      )}
    </div>
  );
}
