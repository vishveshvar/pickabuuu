import { useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { compressImage } from "@/lib/imageCompress";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

interface Props {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  className?: string;
  mode?: "default" | "qr";
}

export function ImageUpload({ value, onChange, label = "Upload image (auto-compressed to ~800KB)", className, mode = "default" }: Props) {
  const { user } = useAuth();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handle = async (file: File) => {
    if (!user) return toast.error("Please sign in");
    setBusy(true);
    try {
      const blob = await compressImage(file);
      const jpegFile = new File([blob], "image.jpg", { type: "image/jpeg" });
      const { url } = await api.upload("/upload/image", jpegFile);
      onChange(url);
      toast.success("Image added");
    } catch (e: any) {
      toast.error(e.message ?? "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  if (value) {
    return (
      <div className={cn("relative rounded-2xl overflow-hidden border border-border/80 bg-secondary/50 shadow-sm", mode === "qr" ? "aspect-square bg-white" : "aspect-[3/2] w-full", className)}>
        <img src={value} alt="Uploaded preview" className={cn("h-full w-full", mode === "qr" ? "object-contain p-2" : "object-cover")} />
        <button type="button" onClick={() => onChange(null)}
          className="absolute top-2 right-2 h-7 w-7 grid place-items-center rounded-full bg-card/90 backdrop-blur text-foreground hover:bg-card hover:text-destructive transition shadow-sm">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <>
      <input ref={ref} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handle(f); e.currentTarget.value = ""; }} />
      <Button type="button" variant="outline" onClick={() => ref.current?.click()} disabled={busy}
        className={cn(
          "w-full rounded-2xl border-2 border-dashed border-border/80 bg-background/60 hover:bg-accent/40 hover:border-primary/50 transition-all p-3 shadow-none flex items-center justify-center",
          mode === "qr" ? "h-14 flex-row gap-2" : "h-full min-h-[160px] flex-col gap-1.5",
          className
        )}>
        {busy ? (
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        ) : (
          <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
            <ImagePlus className="h-4 w-4" />
          </div>
        )}
        <span className={cn("font-medium text-foreground text-xs leading-tight mt-0.5", mode === "qr" ? "text-left" : "text-center")}>
          {busy ? "Compressing image…" : label}
        </span>
        {mode !== "qr" && !busy && (
          <span className="text-[10px] text-muted-foreground text-center">Auto-compressed to ~800KB</span>
        )}
      </Button>
    </>
  );
}
