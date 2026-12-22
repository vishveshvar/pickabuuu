import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, Download, QrCode, Trash2, Link as LinkIcon, Plus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { publicOrigin } from "@/lib/constants";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ShareToken {
  id: string;
  token: string;
  label: string | null;
  created_at: string;
  revoked: boolean;
  expires_at: string | null;
}

export function SharePanel({ wishlistId, slug, visibility }: { wishlistId: string; slug: string; visibility: "public" | "unlisted" | "private" }) {
  const [tokens, setTokens] = useState<ShareToken[]>([]);
  const [label, setLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [deletingToken, setDeletingToken] = useState<ShareToken | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const baseUrl = `${publicOrigin()}/w/${slug}`;
  const buildLink = (token?: string | null) =>
    token ? `${baseUrl}#t=${token}` : baseUrl;

  const load = async () => {
    try {
      const data = await api.get<ShareToken[]>(`/tokens/${wishlistId}`);
      setTokens(data ?? []);
      if (data && data.length > 0 && !activeToken) setActiveToken(data[0].token);
    } catch { /* ignore */ }
  };
  useEffect(() => { load(); }, [wishlistId]); // eslint-disable-line

  const linkToShow = visibility === "private" ? buildLink(activeToken) : baseUrl;

  // Render QR
  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, linkToShow, { width: 240, margin: 1, color: { dark: "#1a1a1a", light: "#ffffff" } }).catch(() => {});
  }, [linkToShow]);

  const create = async () => {
    setCreating(true);
    try {
      const data = await api.post<ShareToken>("/tokens", { wishlist_id: wishlistId, label: label.trim() || null });
      setLabel("");
      setActiveToken(data.token);
      await load();
      toast.success("Share link created");
    } catch (e: any) { toast.error(e.message ?? "Could not create share link"); }
    setCreating(false);
  };

  const confirmRevoke = async () => {
    if (!deletingToken) return;
    try {
      await api.delete(`/tokens/${deletingToken.id}`);
      toast.success("Share link revoked");
      if (activeToken === deletingToken.token) setActiveToken(null);
      setDeletingToken(null);
      load();
    } catch (e: any) { toast.error(e.message ?? "Could not revoke link"); }
  };

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied!");
  };

  const downloadQR = async () => {
    const dataUrl = await QRCode.toDataURL(linkToShow, { width: 1024, margin: 2, color: { dark: "#1a1a1a", light: "#ffffff" } });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `pickabuuu-${slug}${activeToken ? `-${activeToken.slice(0, 6)}` : ""}.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl">Share your wishlist</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {visibility === "private"
            ? "Generate a private share link with a built-in unlock token, or download a QR code to print."
            : "Copy the link, share it anywhere, or download a QR code to print."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Link card */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <LinkIcon className="h-4 w-4 text-primary" />
            <h3 className="font-medium">Share link</h3>
          </div>
          <div className="flex gap-2">
            <Input readOnly value={linkToShow} className="font-mono text-xs" />
            <Button onClick={() => copy(linkToShow)} variant="outline" className="rounded-full shrink-0">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          {visibility === "private" && (
            <p className="text-xs text-muted-foreground">
              {activeToken
                ? "This link unlocks the wishlist without a passcode. Share it only with people you trust."
                : "No share link yet. Create one below. Anyone you give it to can view without typing the passcode."}
            </p>
          )}
        </div>

        {/* QR card */}
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-primary" />
            <h3 className="font-medium">QR code</h3>
          </div>
          <div className="flex flex-col items-center gap-3">
            <div className="bg-white rounded-xl p-3 border border-border">
              <canvas ref={canvasRef} />
            </div>
            <Button onClick={downloadQR} variant="outline" className="rounded-full">
              <Download className="h-4 w-4 mr-2" /> Download QR
            </Button>
          </div>
        </div>
      </div>

      {/* Token management for private */}
      {visibility === "private" && (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
          <h3 className="font-medium">Private share links</h3>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
            <div>
              <Label className="text-xs">Label (optional)</Label>
              <Input placeholder="e.g. WhatsApp, Family group, Office" value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>
            <Button onClick={create} disabled={creating} className="rounded-full self-end bg-foreground text-background hover:bg-foreground/90">
              <Plus className="h-4 w-4 mr-1" /> New link
            </Button>
          </div>

          {tokens.length > 0 ? (
            <div className="divide-y divide-border border border-border rounded-xl">
              {tokens.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 p-3 text-sm">
                  <button
                    onClick={() => setActiveToken(t.token)}
                    className={`text-left flex-1 min-w-0 ${activeToken === t.token ? "text-primary font-medium" : ""}`}
                  >
                    <div className="truncate">{t.label || "Untitled link"}</div>
                    <div className="text-xs text-muted-foreground truncate font-mono">{buildLink(t.token)}</div>
                  </button>
                  <Button size="sm" variant="ghost" onClick={() => copy(buildLink(t.token))}>
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeletingToken(t)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">No active share links yet.</p>
          )}
        </div>
      )}

      {/* Revoke share link confirmation dialog */}
      <AlertDialog open={!!deletingToken} onOpenChange={(o) => !o && setDeletingToken(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" /> Revoke this share link?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Anyone using <span className="font-semibold text-foreground">"{deletingToken?.label || "this link"}"</span> will no longer be able to access your wishlist without a passcode.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep link</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmRevoke}
            >
              Revoke link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
