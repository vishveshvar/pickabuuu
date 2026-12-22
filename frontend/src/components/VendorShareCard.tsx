import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, Download, QrCode, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";
import QRCode from "qrcode";
import { publicOrigin } from "@/lib/constants";

export function VendorShareCard({ slug }: { slug: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const linkToShow = `${publicOrigin()}/vendors/${slug}`;

  // Render QR
  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, linkToShow, { 
      width: 240, 
      margin: 1, 
      color: { dark: "#1a1a1a", light: "#ffffff" } 
    }).catch(() => {});
  }, [linkToShow]);

  const copy = () => {
    navigator.clipboard.writeText(linkToShow);
    toast.success("Link copied!");
  };

  const downloadQR = async () => {
    try {
      const dataUrl = await QRCode.toDataURL(linkToShow, { 
        width: 1024, 
        margin: 2, 
        color: { dark: "#1a1a1a", light: "#ffffff" } 
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${slug}-profile-qr.png`;
      a.click();
    } catch (e) {
      toast.error("Failed to download QR code");
    }
  };

  return (
    <div className="bg-card border border-border/50 shadow-sm rounded-[1.5rem] p-6 space-y-6">
      <div>
        <h2 className="font-display text-2xl">Share this vendor</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Copy the link or download the QR code to easily share this vendor with friends and family.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Link card */}
        <div className="bg-secondary/20 border border-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <LinkIcon className="h-4 w-4 text-primary" />
            <h3 className="font-medium">Direct Link</h3>
          </div>
          <div className="flex gap-2">
            <Input readOnly value={linkToShow} className="font-mono text-xs bg-background" />
            <Button onClick={copy} variant="outline" className="rounded-xl shrink-0 h-10 w-10 p-0">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* QR card */}
        <div className="bg-secondary/20 border border-border rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-primary" />
              <h3 className="font-medium">QR code</h3>
            </div>
          </div>
          <div className="flex flex-col items-center gap-4">
            <div className="bg-white rounded-xl p-3 border border-border shadow-sm">
              <canvas ref={canvasRef} />
            </div>
            <Button onClick={downloadQR} variant="outline" className="rounded-full w-full max-w-[240px]">
              <Download className="h-4 w-4 mr-2" /> Download QR
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
