import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteFooter } from "@/components/SiteFooter";
import { VendorProfileSkeleton } from "@/components/Skeletons";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import {
  MapPin, Store, CheckCircle2, ExternalLink, Instagram, Loader2, CheckCircle, Calendar as CalendarIcon, ArrowLeft, Info, Globe, Image
} from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { VendorShareCard } from "@/components/VendorShareCard";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { getEventTheme } from "@/lib/constants";
import { getVendorBanner } from "@/lib/vendorCategories";

interface VendorDetail {
  id: number;
  slug: string;
  business_name: string;
  category: string;
  subcategory: string | null;
  city: string;
  areas_served: string | null;
  about: string | null;
  banner_url: string | null;
  website_url: string | null;
  whatsapp_number: string | null;
  instagram_url: string | null;
  is_featured: boolean;
  is_verified: boolean;
  total_leads: number;
  gallery_urls: string | null;
  unavailable_dates: string | null;
  accepting_leads: boolean;
}

type ContactState = "idle" | "loading" | "success" | "duplicate";

const timeOptions = Array.from({ length: 48 }, (_, i) => {
  const hour24 = Math.floor(i / 2);
  const min = i % 2 === 0 ? "00" : "30";
  const ampm = hour24 < 12 ? "AM" : "PM";
  const hour12 = hour24 % 12 || 12;
  const valH = hour24.toString().padStart(2, "0");
  return {
    value: `${valH}:${min}`,
    label: `${hour12}:${min} ${ampm}`,
  };
});

export default function VendorProfile() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const fromDashboard = location.state?.fromDashboard === true;
  const { user } = useAuth();

  const [vendor, setVendor] = useState<VendorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Booking Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [contactState, setContactState] = useState<ContactState>("idle");
  const [contactResult, setContactResult] = useState<{
    message: string;
    delivered: { whatsapp: boolean; email: boolean };
  } | null>(null);
  
  // Booking Form Data
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [eventStartTime, setEventStartTime] = useState("");
  const [eventEndTime, setEventEndTime] = useState("");
  const [eventType, setEventType] = useState("");
  const [message, setMessage] = useState("");

  const disabledDates = useMemo(() => {
    if (!vendor?.unavailable_dates) return [];
    try {
      const parsed = JSON.parse(vendor.unavailable_dates);
      if (Array.isArray(parsed)) return parsed.map(d => new Date(d + "T12:00:00"));
      return Object.entries(parsed)
        .filter(([_, v]: any) => v.status === "fully_booked")
        .map(([d]) => new Date(d + "T12:00:00"));
    } catch {
      return [];
    }
  }, [vendor?.unavailable_dates]);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.get<VendorDetail>(`/vendors/${slug}`)
      .then(v => setVendor(v))
      .catch(() => navigate("/vendors", { replace: true }))
      .finally(() => setLoading(false));
  }, [slug, navigate]);

  const handleBookVendorClick = () => {
    if (!user) {
      navigate(`/auth?redirect=/vendors/${slug}`);
      return;
    }
    setDialogOpen(true);
  };

  const handleCalendarDateClick = (date: Date) => {
    if (!user) {
      navigate(`/auth?redirect=/vendors/${slug}`);
      return;
    }
    setSelectedDate(date);
    setDialogOpen(true);
  };

  const submitLead = async () => {
    if (!vendor) return;
    setContactState("loading");
    
    let finalMessage = message;
    let timeRange = "";
    if (eventStartTime && eventEndTime) {
      const startStr = new Date(`1970-01-01T${eventStartTime}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      const endStr = new Date(`1970-01-01T${eventEndTime}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      timeRange = `${startStr} - ${endStr}`;
      finalMessage = `Event Time: ${timeRange}\n\n${message || ""}`.trim();
    } else if (eventStartTime) {
      timeRange = new Date(`1970-01-01T${eventStartTime}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      finalMessage = `Event Time: ${timeRange}\n\n${message || ""}`.trim();
    }

    try {
      const res = await api.post<typeof contactResult>(`/vendors/${vendor.id}/contact`, {
        event_date: selectedDate ? format(selectedDate, "yyyy-MM-dd") : null,
        end_date: endDate ? format(endDate, "yyyy-MM-dd") : null,
        event_time: timeRange || null,
        event_type: eventType || null,
        message: finalMessage || null
      });
      setContactResult(res);
      setContactState("success");
      setTimeout(() => setDialogOpen(false), 2000);
    } catch (err: any) {
      toast.error("Something went wrong. Please try again.");
      setContactState("idle");
    }
  };

  if (loading) {
    return (
      <>
        <SiteHeader />
        <VendorProfileSkeleton />
      </>
    );
  }

  if (!vendor) return null;

  const igHandle = vendor.instagram_url?.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "");
  let gallery: string[] = [];
  try { gallery = JSON.parse(vendor.gallery_urls || "[]"); } catch {}

  const theme = getEventTheme(vendor.category);

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title={vendor.business_name}
        description={vendor.about ? vendor.about.slice(0, 155) : `${vendor.category} in ${vendor.city}. Discover and connect with ${vendor.business_name} on Pickabuuu.`}
      />

      <main className="container max-w-5xl py-8 space-y-8">
        
        {/* Top bar */}
        <div className="flex items-center justify-between px-2">
          {fromDashboard ? (
            <Link to="/vendor/dashboard" className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition">
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </Link>
          ) : (
            <Link to="/vendors/all" className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition">
              <ArrowLeft className="h-4 w-4" /> Back to directory
            </Link>
          )}
        </div>

        {/* Hero Profile Banner (Invitation Theme Style) */}
        <div className="relative w-full min-h-[250px] sm:h-[300px] bg-card border border-border/50 rounded-[1.5rem] shadow-sm overflow-hidden flex items-center">
          
          {/* Background Image (Right aligned, fading to the left) */}
          <div className="absolute inset-0 w-full h-full">
            <img 
              src={vendor.banner_url || getVendorBanner(vendor.category)} 
              alt="Cover" 
              className="w-full h-full object-cover object-right sm:object-right opacity-90" 
            />
          </div>
          
          {/* Gradient Overlays for Text Readability & Fading */}
          <div className="absolute inset-0 bg-gradient-to-r from-card via-card/95 to-transparent sm:w-[75%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/90 to-transparent sm:hidden" />
          
          {/* Content Overlay */}
          <div className="relative z-10 p-6 sm:p-10 flex flex-col justify-center h-full w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 mt-6 sm:mt-0">
                {/* Floating Profile Image */}
                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl overflow-hidden bg-background shadow-xl ring-4 ring-card/80 grid place-items-center text-3xl font-display text-primary flex-shrink-0 relative group">
                  {vendor.banner_url ? (
                    <img src={vendor.banner_url} alt={vendor.business_name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <Store className="h-10 w-10 text-primary/60" />
                  )}
                </div>
                
                {/* Details */}
                <div className="space-y-1 sm:space-y-2">
                  <h1 className="font-display text-3xl sm:text-4xl text-foreground drop-shadow-sm tracking-tight">{vendor.business_name}</h1>
                  <p className="text-sm font-semibold text-primary tracking-widest uppercase">{vendor.category}</p>
                  
                  <div className="flex flex-wrap items-center gap-3 pt-1 sm:pt-2">
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground font-medium bg-background/50 px-3 py-1 rounded-full backdrop-blur-md border border-border/30">
                      <MapPin className="h-4 w-4" /> {vendor.city}
                    </span>
                    {!!vendor.is_verified && (
                      <span className="flex items-center gap-1.5 bg-primary/10 text-primary rounded-full px-3 py-1 text-xs uppercase font-bold tracking-wider backdrop-blur-md">
                        <CheckCircle2 className="h-4 w-4" /> Verified
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Action Button */}
              {!fromDashboard && (
                <div className="flex-shrink-0 w-full sm:w-auto mt-2 sm:mt-0">
                  <Button 
                    onClick={handleBookVendorClick}
                    disabled={!vendor.accepting_leads}
                    className="w-full sm:w-auto rounded-full shadow-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 py-6 transition-transform hover:-translate-y-0.5"
                  >
                    {vendor.accepting_leads ? "Request to Book" : "Not accepting bookings"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Business details */}
        <section className="bg-card border border-border/50 shadow-sm rounded-[1.5rem] p-6 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg">Business details</h2>
            </div>
          </div>

          <div className="space-y-0 divide-y divide-border">
            <DetailRow icon={Info} label="Category" value={vendor.category} />
            <DetailRow icon={MapPin} label="City" value={vendor.city} />
            <DetailRow icon={MapPin} label="Areas served" value={vendor.areas_served} />
            
            {vendor.website_url && (
              <DetailRow icon={Globe} label="Website" value={
                <a href={vendor.website_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  Visit Website
                </a>
              } />
            )}
            {igHandle && (
              <DetailRow icon={Instagram} label="Instagram" value={
                <a href={`https://instagram.com/${igHandle}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  @{igHandle}
                </a>
              } />
            )}
          </div>

          {vendor.about && (
            <div className="pt-4 border-t border-border">
              <h3 className="text-sm font-medium mb-2">About us</h3>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{vendor.about}</p>
            </div>
          )}
        </section>

        {/* Gallery */}
        <section className="bg-card border border-border/50 shadow-sm rounded-[1.5rem] p-6 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Image className="h-4 w-4 text-primary" />
            <h2 className="font-display text-lg">Portfolio Gallery</h2>
          </div>

          {gallery.length > 0 ? (
            <Carousel className="w-full relative" opts={{ loop: true }}>
              <CarouselContent>
                {gallery.map((url, idx) => (
                  <CarouselItem key={idx}>
                    <div className="aspect-[4/3] sm:aspect-[16/10] rounded-3xl overflow-hidden bg-secondary border border-border/50 shadow-sm relative group">
                      <img src={url} alt={`Portfolio ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              {gallery.length > 1 && (
                <>
                  <CarouselPrevious className="left-4 h-10 w-10 bg-background/80 backdrop-blur border-none hover:bg-background shadow-md text-foreground/80 hover:text-foreground" />
                  <CarouselNext className="right-4 h-10 w-10 bg-background/80 backdrop-blur border-none hover:bg-background shadow-md text-foreground/80 hover:text-foreground" />
                </>
              )}
            </Carousel>
          ) : (
             <div className="text-sm text-muted-foreground italic p-6 text-center border border-dashed border-border/60 rounded-2xl bg-secondary/20">
              No gallery photos available.
            </div>
          )}
        </section>

        {/* Ultra-Premium Availability Calendar for Booking */}
        <div className="relative overflow-hidden mt-12 rounded-[2.5rem] border border-white/20 dark:border-white/10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] bg-gradient-to-br from-background/90 to-card/50 backdrop-blur-3xl group transition-all duration-700 hover:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.15)]">
          {/* Animated decorative background elements */}
          <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-gradient-to-bl from-primary/20 via-primary/5 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all duration-1000 ease-in-out pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[30rem] h-[30rem] bg-gradient-to-tr from-primary/15 via-primary/5 to-transparent rounded-full blur-3xl translate-y-1/3 -translate-x-1/4 opacity-60 group-hover:opacity-90 group-hover:rotate-12 transition-all duration-1000 ease-in-out pointer-events-none" />
          
          {/* Subtle noise texture for premium feel */}
          <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay pointer-events-none" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>

          <div className="relative p-8 md:p-12 z-10 flex flex-col md:flex-row gap-10 lg:gap-16 items-center">
            <div className="flex-1 text-center md:text-left space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest shadow-inner mb-2 animate-fade-in">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                </span>
                Live Availability
              </div>
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl leading-[1.1] tracking-tight">
                Ready to make it <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-primary/80 to-primary/50 italic pr-2">unforgettable?</span>
              </h2>
              <p className="text-muted-foreground text-base md:text-lg max-w-lg mx-auto md:mx-0 leading-relaxed">
                Select your preferred date to instantly send a direct booking inquiry to <strong className="text-foreground font-semibold">{vendor.business_name}</strong>. Prime dates fill up incredibly fast.
              </p>
              <div className="pt-2 flex flex-wrap justify-center md:justify-start gap-4 text-sm font-medium text-muted-foreground">
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Instant Inquiry</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Direct Contact</div>
              </div>
            </div>

            <div className="shrink-0 w-full md:w-auto flex justify-center relative">
              {/* Glowing ring behind calendar */}
              <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-90 group-hover:scale-105 group-hover:bg-primary/30 transition-all duration-700 ease-out" />
              
              <div className="relative bg-white/95 dark:bg-card/95 backdrop-blur-3xl rounded-[2.5rem] p-6 md:p-8 shadow-[0_15px_40px_rgba(0,0,0,0.1)] border border-white dark:border-white/10 ring-1 ring-black/5 dark:ring-white/5 transform transition-transform duration-500 hover:-translate-y-2 hover:shadow-[0_25px_50px_rgba(0,0,0,0.2)]">
                <Calendar
                  mode="single"
                  selected={selectedDate || undefined}
                  onDayClick={(day, modifiers) => {
                    if (modifiers.disabled) return;
                    if (day) handleCalendarDateClick(day);
                  }}
                  disabled={[{ before: new Date() }]}
                  className="pointer-events-auto p-0"
                  classNames={{
                    months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                    month: "space-y-5",
                    caption: "flex justify-center pt-2 relative items-center mb-4",
                    caption_label: "font-display text-2xl font-bold tracking-wide text-primary",
                    nav: "space-x-1 flex items-center",
                    nav_button: "h-9 w-9 bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground rounded-full flex items-center justify-center transition-colors shadow-sm",
                    nav_button_previous: "absolute left-0",
                    nav_button_next: "absolute right-0",
                    table: "w-full border-collapse",
                    head_row: "flex w-full justify-between mb-2",
                    head_cell: "text-muted-foreground w-11 font-semibold text-xs tracking-widest uppercase",
                    row: "flex w-full justify-between mt-2 gap-1",
                    cell: "h-11 w-11 text-center text-sm p-0 relative",
                    day: "h-11 w-11 p-0 font-medium aria-selected:opacity-100 hover:bg-primary/10 hover:text-primary rounded-full transition-all duration-200 focus:outline-none flex items-center justify-center",
                    day_selected: "!bg-primary !text-primary-foreground hover:!bg-primary hover:!text-primary-foreground shadow-lg shadow-primary/40 scale-110 font-bold z-10",
                    day_today: "bg-accent/15 text-primary font-bold border-2 border-accent/40",
                    day_outside: "text-muted-foreground opacity-30",
                    day_disabled: "text-muted-foreground opacity-30 line-through decoration-border",
                    day_hidden: "invisible",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Share Profile */}
        <VendorShareCard slug={vendor.slug} />

      </main>
      
      <SiteFooter />

      {/* Booking Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-[2rem]">
          <DialogHeader className="mb-4">
            <DialogTitle className="font-display text-2xl">Book {vendor.business_name}</DialogTitle>
            <DialogDescription>
              Provide some details about your event so {vendor.business_name} can respond accurately.
            </DialogDescription>
          </DialogHeader>

          {contactState === "success" ? (
            <div className="py-8 text-center space-y-4">
              <div className="mx-auto h-16 w-16 bg-green-100 rounded-full grid place-items-center mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-medium">Booking Request Sent!</h3>
              <p className="text-muted-foreground">{contactResult?.message}</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Start Date</label>
                  <Input 
                    type="date" 
                    value={selectedDate ? format(selectedDate, "yyyy-MM-dd") : ""}
                    className="rounded-xl bg-secondary/50 border-border/50"
                    onChange={(e) => setSelectedDate(e.target.value ? new Date(e.target.value + "T12:00:00") : null)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">End Date (Optional)</label>
                  <Input 
                    type="date" 
                    value={endDate ? format(endDate, "yyyy-MM-dd") : ""}
                    className="rounded-xl bg-secondary/50 border-border/50"
                    min={selectedDate ? format(selectedDate, "yyyy-MM-dd") : undefined}
                    onChange={(e) => setEndDate(e.target.value ? new Date(e.target.value + "T12:00:00") : null)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Start Time (Optional)</label>
                  <Select value={eventStartTime} onValueChange={setEventStartTime}>
                    <SelectTrigger className="rounded-xl bg-secondary/50 border-border/50">
                      <SelectValue placeholder="Start time" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeOptions.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">End Time (Optional)</label>
                  <Select value={eventEndTime} onValueChange={setEventEndTime}>
                    <SelectTrigger className="rounded-xl bg-secondary/50 border-border/50">
                      <SelectValue placeholder="End time" />
                    </SelectTrigger>
                    <SelectContent>
                      {timeOptions.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Event Type (e.g., Birthday, Baby Shower)</label>
                <Input 
                  placeholder="What are you celebrating?"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="rounded-xl bg-secondary/50 border-border/50"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Message (Optional)</label>
                <Textarea 
                  placeholder="Hi, I'm looking to book your services for my event..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="rounded-xl bg-secondary/50 border-border/50 resize-none h-24"
                />
              </div>

              <Button 
                onClick={submitLead} 
                disabled={contactState === "loading"}
                className="w-full rounded-full h-12 mt-4 text-base shadow-md"
              >
                {contactState === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : "Request to Book"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: React.FC<any>; label: string; value?: React.ReactNode | null }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 py-3">
      <Icon className="h-4 w-4 text-primary flex-shrink-0" />
      <span className="text-sm text-muted-foreground w-28 flex-shrink-0">{label}</span>
      <span className="text-sm font-medium text-foreground flex-1 min-w-0 truncate">{value}</span>
    </div>
  );
}
