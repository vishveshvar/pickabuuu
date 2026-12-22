import { useState, useMemo } from "react";
import { vapi, vendorSession } from "@/lib/vendorApi";
import { BASE_URL } from "@/lib/api";
import { toast } from "sonner";
import { Image, Camera, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { compressImage } from "@/lib/imageCompress";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

export function VendorGalleryCard({ vendor, onUpdate, readonly = false, variant = "grid" }: { vendor: any; onUpdate: (v: any) => void; readonly?: boolean; variant?: "grid" | "carousel" }) {
  const [busy, setBusy] = useState(false);

  const parsedGallery = useMemo(() => {
    if (!vendor?.gallery_urls) return [];
    try { return JSON.parse(vendor.gallery_urls); } catch { return []; }
  }, [vendor?.gallery_urls]);

  const uploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    if (parsedGallery.length + files.length > 6) {
      const remaining = Math.max(0, 6 - parsedGallery.length);
      toast.error(`You can only have up to 6 photos. You can add ${remaining} more.`);
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      for (let i = 0; i < files.length; i++) {
        const blob = await compressImage(files[i]);
        const jpegFile = new File([blob], `gallery_${i}.jpg`, { type: "image/jpeg" });
        fd.append("gallery", jpegFile);
      }
      
      const token = vendorSession.get();
      const res = await fetch(`${BASE_URL}/vendor/me/upload`, {
        method: "PUT", headers: { Authorization: `Bearer ${token}` }, body: fd
      });
      if (!res.ok) throw new Error(await res.text() || "Server error");
      const v = await vapi.get("/vendor-auth/me");
      onUpdate(v);
      toast.success("Gallery updated!");
    } catch (err: any) { toast.error("Upload failed: " + err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="bg-card border border-border/50 shadow-sm rounded-[1.5rem] p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Image className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg">Portfolio Gallery</h2>
        </div>
        {!readonly && (
          <label className={`cursor-pointer inline-flex items-center justify-center gap-2 h-8 px-4 text-sm font-medium rounded-full transition-colors ${busy ? "opacity-50 pointer-events-none bg-muted text-muted-foreground" : "bg-primary/10 text-primary hover:bg-primary/20"}`}>
            <Camera className="h-3.5 w-3.5" /> {busy ? "Uploading..." : "Add photos"}
            <input type="file" className="hidden" accept="image/*" multiple onChange={uploadImages} disabled={busy} />
          </label>
        )}
      </div>
      
      {!readonly && (
        <p className="text-xs text-muted-foreground -mt-2 mb-4">
          Upload up to 6 high-quality photos (auto-compressed to ~800KB) to showcase your work to customers.
        </p>
      )}

      {parsedGallery.length > 0 ? (
        variant === "carousel" ? (
          <Carousel className="w-full" opts={{ loop: true }}>
            <CarouselContent>
              {parsedGallery.map((url: string, i: number) => (
                <CarouselItem key={i}>
                  <div className="aspect-[4/3] sm:aspect-video rounded-xl overflow-hidden border border-border/50 shadow-sm relative bg-secondary/30">
                    <img src={url} alt="Gallery item" className="w-full h-full object-cover" />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            {parsedGallery.length > 1 && (
              <>
                <CarouselPrevious className="left-3 h-8 w-8 bg-background/80 backdrop-blur border-none hover:bg-background" />
                <CarouselNext className="right-3 h-8 w-8 bg-background/80 backdrop-blur border-none hover:bg-background" />
              </>
            )}
          </Carousel>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {parsedGallery.map((url: string, i: number) => (
              <div key={i} className="aspect-square rounded-xl overflow-hidden border border-border/50 shadow-sm relative group bg-secondary/30">
                <img src={url} alt="Gallery item" className="w-full h-full object-cover" />
                {!readonly && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button disabled={busy}
                        className="absolute inset-0 bg-black/50 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition backdrop-blur-sm">
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently remove the photo from your gallery. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={async () => {
                          const g = parsedGallery.filter((_: any, idx: number) => idx !== i);
                          setBusy(true);
                          try {
                            await vapi.put("/vendor/me", { gallery_urls: JSON.stringify(g) });
                            onUpdate({ ...vendor, gallery_urls: JSON.stringify(g) });
                            toast.success("Photo deleted");
                          } catch (err: any) {
                            toast.error(err.message || "Failed to delete photo");
                          } finally { setBusy(false); }
                        }}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="text-sm text-muted-foreground italic p-6 text-center border border-dashed border-border/60 rounded-2xl bg-secondary/20">
          No gallery photos uploaded yet.
        </div>
      )}
    </div>
  );
}
