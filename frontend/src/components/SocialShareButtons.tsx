import { Button } from "@/components/ui/button";
import { Copy, Mail, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

interface Props {
  url: string;
  title: string;
  message?: string;
}

const Icon = ({ children }: { children: React.ReactNode }) => (
  <span className="grid place-items-center h-9 w-9 rounded-full bg-secondary text-foreground border border-border">{children}</span>
);

export function SocialShareButtons({ url, title, message }: Props) {
  const text = message ?? `${title}: view the wishlist:`;
  const enc = encodeURIComponent;
  const links: { label: string; href: string; bg: string; svg: React.ReactNode }[] = [
    {
      label: "WhatsApp", bg: "#25D366",
      href: `https://wa.me/?text=${enc(`${text} ${url}`)}`,
      svg: <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.81 11.81 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.51 5.26l-.999 3.648 3.978-1.607zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z" /></svg>
    },
    {
      label: "Telegram", bg: "#26A5E4",
      href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`,
      svg: <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" /></svg>
    },
    {
      label: "Facebook", bg: "#1877F2",
      href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}&quote=${enc(text)}`,
      svg: <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24h-1.918c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" /></svg>
    },
    {
      label: "X / Twitter", bg: "#000000",
      href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(text)}`,
      svg: <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
    },
    {
      label: "LinkedIn", bg: "#0A66C2",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
      svg: <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
    },
    {
      label: "Email", bg: "hsl(var(--foreground))",
      href: `mailto:?subject=${enc(title)}&body=${enc(`${text}\n\n${url}`)}`,
      svg: <Mail className="h-4 w-4" />
    },
  ];

  const copy = () => {
    navigator.clipboard.writeText(url);
    toast.success("Link copied!");
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noreferrer"
            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-secondary transition group">
            <span className="grid place-items-center h-11 w-11 rounded-full text-white shadow-soft" style={{ background: l.bg }}>
              {l.svg}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground group-hover:text-foreground">{l.label}</span>
          </a>
        ))}
      </div>
      <Button variant="outline" onClick={copy} className="w-full rounded-full">
        <Copy className="h-4 w-4 mr-2" /> Copy link
      </Button>
    </div>
  );
}
