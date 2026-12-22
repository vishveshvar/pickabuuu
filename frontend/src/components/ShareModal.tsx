import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

// Authentic Social Logos
const WhatsAppIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884"/>
  </svg>
);

const TelegramIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M16.366 7.644L4.851 12.083c-.864.347-.858.828-.158 1.042l2.955.922 6.837-4.314c.323-.198.618-.092.378.121l-5.539 4.996-.217 3.228c.318 0 .459-.146.637-.319l1.529-1.488 3.181 2.348c.586.323 1.006.157 1.152-.544l2.082-9.813c.211-.84-.315-1.222-.969-.93Z" />
  </svg>
);

const FacebookIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M15.12 24v-9.356h3.14l.47-3.644h-3.61V8.673c0-1.054.293-1.77 1.802-1.77h1.925V3.643a25.706 25.706 0 0 0-2.805-.143c-2.775 0-4.67 1.693-4.67 4.797v2.703H8.23v3.644h3.142V24h3.748z"/>
  </svg>
);

const XIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>
  </svg>
);

const LinkedInIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z"/>
  </svg>
);

export function ShareModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState<{ url: string; title?: string; text?: string; copyText?: string; copiedToast?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleOpen = (e: Event) => {
      const customEvent = e as CustomEvent;
      setData(customEvent.detail);
      setIsOpen(true);
      setCopied(false);
    };

    window.addEventListener("open-share-modal", handleOpen);
    return () => window.removeEventListener("open-share-modal", handleOpen);
  }, []);

  if (!data) return null;

  const url = data.url;
  const shareText = data.text ? `${data.text} ${url}` : url;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.copyText ?? url);
      setCopied(true);
      toast.success(data.copiedToast ?? "Link copied!", { id: "share-modal-copy" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link");
    }
  };

  const socialLinks = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareText)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(data.text || '')}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(data.text || '')}`,
    linkedin: `https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(url)}&title=${encodeURIComponent(data.title || '')}`,
    email: `mailto:?subject=${encodeURIComponent(data.title || "Check this out")}&body=${encodeURIComponent(shareText)}`,
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px] bg-[#fdfaf6] border-none shadow-2xl p-6 rounded-3xl">
        {data.title && data.title !== "." && (
          <DialogHeader className="mb-2 flex flex-row items-center justify-between space-y-0">
            <DialogTitle className="text-xl font-display text-[#4a332a]">
              {data.title}
            </DialogTitle>
          </DialogHeader>
        )}

        <div className="space-y-8 mt-0 w-full">
            {/* QR Code Section */}
            <div className="w-full flex justify-center py-8 bg-[#ebd6b1] rounded-2xl">
              <div className="bg-transparent p-2">
                <QRCodeSVG 
                  value={url} 
                  size={160} 
                  fgColor="#3b2e2a" 
                  bgColor="transparent" 
                  level="H" 
                />
              </div>
            </div>

            {/* Social Icons Row */}
            <div className="flex justify-between items-start px-2">
              <a href={socialLinks.whatsapp} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2 group">
                <div className="w-12 h-12 rounded-full bg-[#25D366] flex items-center justify-center text-white shadow-sm group-hover:opacity-90 transition-opacity">
                  <WhatsAppIcon className="w-6 h-6" />
                </div>
                <span className="text-[9px] font-bold tracking-wider text-[#8c7b75]">WHATSAPP</span>
              </a>

              <a href={socialLinks.telegram} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2 group">
                <div className="w-12 h-12 rounded-full bg-[#229ED9] flex items-center justify-center text-white shadow-sm group-hover:opacity-90 transition-opacity">
                  <TelegramIcon className="w-5 h-5 ml-0.5 mt-0.5" />
                </div>
                <span className="text-[9px] font-bold tracking-wider text-[#8c7b75]">TELEGRAM</span>
              </a>

              <a href={socialLinks.facebook} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2 group">
                <div className="w-12 h-12 rounded-full bg-[#1877F2] flex items-center justify-center text-white shadow-sm group-hover:opacity-90 transition-opacity">
                  <FacebookIcon className="w-6 h-6" />
                </div>
                <span className="text-[9px] font-bold tracking-wider text-[#8c7b75]">FACEBOOK</span>
              </a>

              <a href={socialLinks.twitter} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2 group">
                <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center text-white shadow-sm group-hover:opacity-90 transition-opacity">
                  <XIcon className="w-4 h-4" />
                </div>
                <span className="text-[9px] font-bold tracking-wider text-[#8c7b75]">X / TWITTER</span>
              </a>

              <a href={socialLinks.linkedin} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2 group">
                <div className="w-12 h-12 rounded-full bg-[#0A66C2] flex items-center justify-center text-white shadow-sm group-hover:opacity-90 transition-opacity">
                  <LinkedInIcon className="w-5 h-5" />
                </div>
                <span className="text-[9px] font-bold tracking-wider text-[#8c7b75]">LINKEDIN</span>
              </a>

              <a href={socialLinks.email} className="flex flex-col items-center gap-2 group">
                <div className="w-12 h-12 rounded-full bg-[#4a332a] flex items-center justify-center text-white shadow-sm group-hover:opacity-90 transition-opacity">
                  <Mail className="w-5 h-5 fill-current" />
                </div>
                <span className="text-[9px] font-bold tracking-wider text-[#8c7b75]">EMAIL</span>
              </a>
            </div>

            {/* Copy Link Button */}
            <Button 
              onClick={handleCopy} 
              variant="outline"
              className={`w-full h-12 rounded-full border-[#d8c5a2] bg-transparent text-sm font-semibold gap-2 transition-all duration-300 ${copied ? 'border-[#25D366] text-[#25D366]' : 'hover:bg-[#f3efe6] text-[#4a332a]'}`}
            >
              {copied ? (
                <><CheckCircle2 className="h-4 w-4" /> Link Copied!</>
              ) : (
                <><Copy className="h-4 w-4" /> Copy link</>
              )}
            </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
