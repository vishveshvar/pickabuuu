import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { VENDOR_CATEGORIES, VENDOR_CITIES } from "@/lib/vendorCategories";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Loader2, Upload, CheckCircle, ArrowRight, Image, Check, ChevronsUpDown, X, Eye, EyeOff } from "lucide-react";
import { ImageCropperModal } from "@/components/ui/image-cropper";

import { BASE_URL } from "@/lib/api";

const BUSINESS_TYPES = ["Individual", "Proprietorship", "LLP", "Private Limited", "Partnership"];
const YEARS_IN_BUSINESS = ["Less than 1 year", "1 to 3", "3 to 5", "5 to 10", "10+"];
const PRICE_BANDS = ["Budget", "Standard", "Premium", "Luxury"];
const ROLES = ["Owner", "Founder", "Partner", "Manager", "Marketing", "Other"];

// Add new categories
const EXTENDED_CATEGORIES = [
  ...VENDOR_CATEGORIES,
  { label: "Home Bakers", subcategories: [] },
  { label: "Handmade & Artisan Products", subcategories: [] }
].sort((a, b) => a.label.localeCompare(b.label));

EXTENDED_CATEGORIES.push({ label: "Others", subcategories: [] });

export default function VendorRegister() {
  const [step, setStep] = useState<"form" | "success">("form");
  const [submitting, setSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [isApproved, setIsApproved] = useState(false);
  const [openCity, setOpenCity] = useState(false);
  const [openBusinessType, setOpenBusinessType] = useState(false);
  const [openCategory, setOpenCategory] = useState(false);
  const [openSubcategory, setOpenSubcategory] = useState(false);
  const [openYears, setOpenYears] = useState(false);
  const [openPriceBand, setOpenPriceBand] = useState(false);
  const [openRole, setOpenRole] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isCustomCity, setIsCustomCity] = useState(false);
  const [citySearch, setCitySearch] = useState("");

  // Form fields
  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [city, setCity] = useState("");
  
  // Areas served (chip input)
  const [areasServed, setAreasServed] = useState<string[]>([]);
  const [areaInput, setAreaInput] = useState("");

  const [about, setAbout] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const { user } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // New fields
  const [businessType, setBusinessType] = useState("");
  const [yearsInBusiness, setYearsInBusiness] = useState("");
  const [priceBand, setPriceBand] = useState("");
  const [willingToTravel, setWillingToTravel] = useState(false);
  const [travelDetails, setTravelDetails] = useState("");
  const [gstin, setGstin] = useState("");
  const [roleInBusiness, setRoleInBusiness] = useState("");
  const [preferredContact, setPreferredContact] = useState<string[]>([]);

  // Checkboxes
  const [agreedAccurate, setAgreedAccurate] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  // Images
  const [banner, setBanner] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<{ url: string; file: File } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [portfolioFiles, setPortfolioFiles] = useState<{file: File, preview: string}[]>([]);
  const portfolioRef = useRef<HTMLInputElement>(null);

  // UTM
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");

  const nameRef = useRef<HTMLInputElement>(null);
  const catRef = useRef<HTMLButtonElement>(null);
  const cityRef = useRef<HTMLButtonElement>(null);
  const whatsappRef = useRef<HTMLInputElement>(null);
  const contactNameRef = useRef<HTMLInputElement>(null);
  const contactEmailRef = useRef<HTMLInputElement>(null);
  const contactPhoneRef = useRef<HTMLInputElement>(null);

  const subcategories = EXTENDED_CATEGORIES.find(c => c.label === category)?.subcategories ?? [];

  // Load from draft & query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("utm_source")) setUtmSource(params.get("utm_source")!);
    if (params.get("utm_medium")) setUtmMedium(params.get("utm_medium")!);
    if (params.get("utm_campaign")) setUtmCampaign(params.get("utm_campaign")!);
    if (params.get("step") === "success") {
      setSubmittedName(params.get("name") || "Royal Bliss Events & Decor");
      setSubmittedEmail(params.get("email") || "royalbliss@example.com");
      setStep("success");
    }

    const draft = localStorage.getItem("vendor_register_draft");
    if (draft) {
      try {
        const d = JSON.parse(draft);
        setBusinessName(d.businessName || "");
        setCategory(d.category || "");
        setSubcategory(d.subcategory || "");
        setCity(d.city || "");
        setAreasServed(d.areasServed || []);
        setAbout(d.about || "");
        setWebsiteUrl(d.websiteUrl || "");
        setWhatsappNumber(d.whatsappNumber || "");
        setInstagramUrl(d.instagramUrl || "");
        setContactName(d.contactName || "");
        setContactEmail(d.contactEmail || "");
        setContactPhone(d.contactPhone || "");
        setNotes(d.notes || "");
        setBusinessType(d.businessType || "");
        setYearsInBusiness(d.yearsInBusiness || "");
        setPriceBand(d.priceBand || "");
        setWillingToTravel(d.willingToTravel || false);
        setTravelDetails(d.travelDetails || "");
        setGstin(d.gstin || "");
        setRoleInBusiness(d.roleInBusiness || "");
        setPreferredContact(d.preferredContact || []);
      } catch (e) {}
    }
  }, []);

  // Save to draft
  useEffect(() => {
    const draft = {
      businessName, category, subcategory, city, areasServed, about, websiteUrl,
      whatsappNumber, instagramUrl, contactName, contactEmail, contactPhone, notes,
      businessType, yearsInBusiness, priceBand, willingToTravel, travelDetails,
      gstin, roleInBusiness, preferredContact
    };
    localStorage.setItem("vendor_register_draft", JSON.stringify(draft));
  }, [businessName, category, subcategory, city, areasServed, about, websiteUrl, whatsappNumber, instagramUrl, contactName, contactEmail, contactPhone, notes, businessType, yearsInBusiness, priceBand, willingToTravel, travelDetails, gstin, roleInBusiness, preferredContact]);

  const handleAreaKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = areaInput.trim();
      if (val && !areasServed.includes(val)) {
        setAreasServed([...areasServed, val]);
      }
      setAreaInput("");
    }
  };

  const removeArea = (area: string) => {
    setAreasServed(areasServed.filter(a => a !== area));
  };

  const handleBanner = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("Image must be under 10MB"); return; }
    setCropFile({ url: URL.createObjectURL(file), file });
    e.target.value = "";
  };

  const handleCropComplete = (croppedFile: File) => {
    setBanner(croppedFile);
    setBannerPreview(URL.createObjectURL(croppedFile));
  };

  const handlePortfolio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    
    if (portfolioFiles.length + files.length > 8) {
      toast.error("Maximum 8 portfolio images allowed");
      return;
    }

    const newFiles = files.filter(f => f.size <= 5 * 1024 * 1024).map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));

    if (newFiles.length < files.length) {
      toast.error("Some images were skipped because they exceed 5MB");
    }

    setPortfolioFiles([...portfolioFiles, ...newFiles]);
    e.target.value = "";
  };

  const toggleContactPref = (val: string) => {
    setPreferredContact(prev => prev.includes(val) ? prev.filter(p => p !== val) : [...prev, val]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName) { toast.error("Please enter your business name"); return nameRef.current?.focus(); }
    if (!category) { toast.error("Please select a category"); return catRef.current?.focus(); }
    if (!city) { toast.error("Please select a city"); return cityRef.current?.focus(); }
    if (!whatsappNumber) { toast.error("Please enter a WhatsApp number"); return whatsappRef.current?.focus(); }
    if (!contactName) { toast.error("Please enter contact person name"); return contactNameRef.current?.focus(); }
    if (!contactEmail) { toast.error("Please enter contact email"); return contactEmailRef.current?.focus(); }
    if (!contactPhone) { toast.error("Please enter contact phone"); return contactPhoneRef.current?.focus(); }
    if (password.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    if (password !== confirmPassword) { toast.error("Passwords do not match"); return; }
    if (!agreedAccurate) { toast.error("Please confirm that your information is accurate"); return; }
    if (!agreedTerms) { toast.error("Please agree to the Vendor Agreement"); return; }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("business_name", businessName);
      fd.append("category", category);
      if (subcategory) fd.append("subcategory", subcategory);
      fd.append("city", city);
      if (areasServed.length) fd.append("areas_served", areasServed.join(", "));
      if (about) fd.append("about", about);
      if (websiteUrl) fd.append("website_url", websiteUrl);
      fd.append("whatsapp_number", whatsappNumber);
      if (instagramUrl) fd.append("instagram_url", instagramUrl);
      fd.append("contact_name", contactName);
      fd.append("contact_email", contactEmail.trim().toLowerCase());
      fd.append("contact_phone", contactPhone);
      fd.append("password", password);
      if (notes) fd.append("notes", notes);
      
      // New fields
      if (businessType) fd.append("business_type", businessType);
      if (yearsInBusiness) fd.append("years_in_business", yearsInBusiness);
      if (priceBand) fd.append("price_band", priceBand);
      fd.append("willing_to_travel", willingToTravel ? "1" : "0");
      if (travelDetails) fd.append("travel_details", travelDetails);
      if (preferredContact.length) fd.append("preferred_contact", JSON.stringify(preferredContact));
      if (gstin) fd.append("gstin", gstin);
      if (roleInBusiness) fd.append("role_in_business", roleInBusiness);
      fd.append("marketing_opt_in", marketingOptIn ? "1" : "0");
      
      if (utmSource) fd.append("utm_source", utmSource);
      if (utmMedium) fd.append("utm_medium", utmMedium);
      if (utmCampaign) fd.append("utm_campaign", utmCampaign);

      if (banner) fd.append("banner", banner);
      portfolioFiles.forEach(pf => fd.append("portfolio", pf.file));

      const res = await fetch(`${BASE_URL}/vendors/register`, { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Submission failed" }));
        throw new Error(err.error);
      }
      setSubmittedName(businessName);
      setSubmittedEmail(contactEmail);
      localStorage.removeItem("vendor_register_draft");
      localStorage.setItem("pendingVendorEmail", contactEmail.trim().toLowerCase());
      window.scrollTo(0, 0);
      setStep("success");
    } catch (err: any) {
      toast.error(err.message ?? "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (step === "success" && !isApproved && submittedEmail) {
      const interval = setInterval(async () => {
        try {
          const res = await fetch(`${BASE_URL}/vendors/registration-status?email=${encodeURIComponent(submittedEmail)}`);
          if (res.ok) {
            const data = await res.json();
            if (data.status === "approved") {
              setIsApproved(true);
              localStorage.removeItem("pendingVendorEmail");
            }
          }
        } catch (e) {
          // ignore
        }
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [step, isApproved, submittedEmail]);

  if (step === "success") {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <SiteHeader />
        <div className="container max-w-lg py-24 text-center flex-1">
          {isApproved ? (
            <>
              <div className="h-16 w-16 rounded-full bg-green-500/10 grid place-items-center mx-auto mb-6">
                <CheckCircle className="h-8 w-8 text-green-600" strokeWidth={1.5} />
              </div>
              <h1 className="font-display text-3xl text-foreground mb-4">You're Approved!</h1>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Your vendor account for <strong className="text-foreground">{submittedName}</strong> has been successfully approved by the admin.
              </p>
              <Link to="/vendor/login">
                <Button size="lg" className="w-full sm:w-auto">
                  Login to your Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </>
          ) : (
            <>
              <div className="h-16 w-16 rounded-full bg-primary/10 grid place-items-center mx-auto mb-6">
                <CheckCircle className="h-8 w-8 text-primary" strokeWidth={1.5} />
              </div>
              <h1 className="font-display text-3xl text-primary mb-4">You're on the list.</h1>
              <p className="text-muted-foreground leading-relaxed mb-4">
                We've received your submission for <strong className="text-foreground">{submittedName}</strong>.
              </p>
              <p className="text-muted-foreground leading-relaxed mb-8">
                We review every listing personally. You will hear from us within 48 hours at <strong className="text-foreground">{submittedEmail}</strong>.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/vendors" className="inline-flex items-center gap-2 text-primary font-medium hover:underline">
                  <ArrowRight className="h-4 w-4 rotate-180" /> Back to vendors
                </Link>
                <a href="https://wa.me/919999999999" target="_blank" rel="noreferrer">
                  <Button variant="outline" className="rounded-full">Contact Support on WhatsApp</Button>
                </a>
              </div>
            </>
          )}
        </div>
        <SiteFooter />
      </div>
    );
  }

  const isFormValid = Boolean(
    businessName.trim() &&
    category &&
    city &&
    about.trim() &&
    banner !== null &&
    whatsappNumber.trim() &&
    contactName.trim() &&
    contactEmail.trim() &&
    contactPhone.trim() &&
    password.length >= 8 &&
    password === confirmPassword &&
    agreedAccurate &&
    agreedTerms
  );

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="List Your Business"
        description="Reach people actively planning events in your city. Register your business for free on Pickabuuu's vendor directory."
      />
      <SiteHeader />

      <main className="container max-w-3xl py-14">
        {/* Meta Ad Promise Callout */}
        <div className="bg-[#FFF9F2] border border-[#FF6B6B]/20 rounded-2xl p-6 mb-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-[#FF6B6B] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl">
            Free for 90 days
          </div>
          <h2 className="font-display text-2xl text-[#6D4C41] mb-3 pr-20">Free for the first 3 months</h2>
          <p className="text-[#8D6E63] text-sm leading-relaxed mb-3">
            Your listing goes live at no cost for 90 days from the day we approve it. Every enquiry you receive during this period is free.
          </p>
          <p className="text-[#8D6E63] text-sm leading-relaxed">
            After 90 days, continued access moves to a monthly subscription. Pricing is being finalised and you will hear from us at least 30 days before anything is billed. You can opt out before then with no obligation.
          </p>
        </div>

        <div className="mb-10 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.3em] text-primary mb-3">Vendor Directory</div>
            <h1 className="font-display text-3xl md:text-4xl text-primary mb-3">List your business on Pickabuuu</h1>
            <p className="text-muted-foreground">Fill in the form below. We review every listing personally and add verified businesses within 48 hours. It's free.</p>
          </div>
          <div className="hidden md:flex text-xs font-medium text-muted-foreground bg-secondary/50 px-3 py-1 rounded-full whitespace-nowrap">
            Section 1 of 4
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {user && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">You are currently logged in as <span className="font-semibold">{user.email}</span></p>
                <p className="text-xs text-muted-foreground mt-1">Do you want to use this email for your business account?</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setContactEmail(user.email)} className="shrink-0 bg-background">
                Use my email
              </Button>
            </div>
          )}

          {/* SECTION 1: Business info */}
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-6 shadow-soft relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl md:hidden">
              1 of 4
            </div>
            <h2 className="font-display text-2xl text-foreground border-b border-border/50 pb-4">Business Information</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Business Name <span className="text-destructive">*</span></Label>
                <Input required ref={nameRef} value={businessName} onChange={e => setBusinessName(e.target.value)} placeholder="Your business name" className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Business Type</Label>
                <Popover open={openBusinessType} onOpenChange={setOpenBusinessType}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={openBusinessType} className={cn("w-full justify-between h-11 rounded-xl font-normal", !businessType && "text-muted-foreground")}>
                      {businessType ? businessType : "Select type"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search type..." />
                      <CommandList className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
                        <CommandEmpty>No results found.</CommandEmpty>
                        <CommandGroup>
                          {BUSINESS_TYPES.map(c => (
                            <CommandItem key={c} value={c} onSelect={() => { setBusinessType(c); setOpenBusinessType(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", businessType === c ? "opacity-100" : "opacity-0")} />
                              {c}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Category <span className="text-destructive">*</span></Label>
                <Popover open={openCategory} onOpenChange={setOpenCategory}>
                  <PopoverTrigger asChild>
                    <Button ref={catRef as any} variant="outline" role="combobox" aria-expanded={openCategory} className={cn("w-full justify-between h-11 rounded-xl font-normal", !category && "text-muted-foreground")}>
                      {category ? category : "Select category"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search category..." />
                      <CommandList className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
                        <CommandEmpty>No category found.</CommandEmpty>
                        <CommandGroup>
                          {EXTENDED_CATEGORIES.map(c => (
                            <CommandItem key={c.label} value={c.label} onSelect={() => { setCategory(c.label); setSubcategory(""); setOpenCategory(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", category === c.label ? "opacity-100" : "opacity-0")} />
                              {c.label}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>Subcategory</Label>
                {category === "Others" ? (
                  <Input value={subcategory} onChange={e => setSubcategory(e.target.value)} placeholder="Type your subcategory" className="h-11 rounded-xl" />
                ) : (
                  <Popover open={openSubcategory} onOpenChange={setOpenSubcategory}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" role="combobox" aria-expanded={openSubcategory} className={cn("w-full justify-between h-11 rounded-xl font-normal", !subcategory && "text-muted-foreground")}>
                        {subcategory ? subcategory : (category ? "Select subcategory" : "Select category first")}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search subcategory..." />
                        <CommandList className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
                          <CommandEmpty>No subcategory found.</CommandEmpty>
                          <CommandGroup>
                            {category && subcategories.length > 0 ? (
                              subcategories.map((s: string) => (
                                <CommandItem key={s} value={s} onSelect={() => { setSubcategory(s); setOpenSubcategory(false); }}>
                                  <Check className={cn("mr-2 h-4 w-4", subcategory === s ? "opacity-100" : "opacity-0")} />
                                  {s}
                                </CommandItem>
                              ))
                            ) : (
                              <div className="p-2 text-sm text-muted-foreground text-center">No subcategories</div>
                            )}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Years in Business</Label>
                <Popover open={openYears} onOpenChange={setOpenYears}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={openYears} className={cn("w-full justify-between h-11 rounded-xl font-normal", !yearsInBusiness && "text-muted-foreground")}>
                      {yearsInBusiness ? yearsInBusiness : "Select years"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search years..." />
                      <CommandList className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
                        <CommandEmpty>No results found.</CommandEmpty>
                        <CommandGroup>
                          {YEARS_IN_BUSINESS.map(c => (
                            <CommandItem key={c} value={c} onSelect={() => { setYearsInBusiness(c); setOpenYears(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", yearsInBusiness === c ? "opacity-100" : "opacity-0")} />
                              {c}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>Price Band</Label>
                <Popover open={openPriceBand} onOpenChange={setOpenPriceBand}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={openPriceBand} className={cn("w-full justify-between h-11 rounded-xl font-normal", !priceBand && "text-muted-foreground")}>
                      {priceBand ? priceBand : "Select price band"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search price band..." />
                      <CommandList className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
                        <CommandEmpty>No results found.</CommandEmpty>
                        <CommandGroup>
                          {PRICE_BANDS.map(c => (
                            <CommandItem key={c} value={c} onSelect={() => { setPriceBand(c); setOpenPriceBand(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", priceBand === c ? "opacity-100" : "opacity-0")} />
                              {c}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>About Your Business <span className="text-destructive">*</span></Label>
                <span className="text-xs text-muted-foreground">{about.length} / 1000</span>
              </div>
              <Textarea
                value={about}
                onChange={e => setAbout(e.target.value.slice(0, 1000))}
                placeholder="Tell people what makes your business special, your experience, and what events you cater to."
                rows={5}
                className="rounded-xl resize-none"
              />
            </div>
            
            <div className="space-y-2">
              <Label>GSTIN (Optional)</Label>
              <Input value={gstin} onChange={e => setGstin(e.target.value.toUpperCase())} placeholder="e.g. 22AAAAA0000A1Z5" className="h-11 rounded-xl uppercase" />
            </div>
          </div>

          {/* SECTION 2: Service Areas & Travel */}
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-6 shadow-soft relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl md:hidden">
              2 of 4
            </div>
            <h2 className="font-display text-2xl text-foreground border-b border-border/50 pb-4">Location & Travel</h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Base City <span className="text-destructive">*</span></Label>
                {isCustomCity ? (
                  <div className="flex items-center gap-1">
                    <Input value={city} onChange={e => setCity(e.target.value)} placeholder="Type your city" className="h-11 rounded-xl flex-1" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => setIsCustomCity(false)} className="h-11 w-11 shrink-0 text-primary hover:text-primary/80">
                      <Check className="h-5 w-5" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => { setIsCustomCity(false); setCity(""); }} className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive">
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                ) : (
                  <Popover open={openCity} onOpenChange={setOpenCity}>
                    <PopoverTrigger asChild>
                      <Button
                        ref={cityRef as any}
                        variant="outline"
                        role="combobox"
                        aria-expanded={openCity}
                        className={cn(
                          "w-full justify-between h-11 rounded-xl font-normal",
                          !city && "text-muted-foreground"
                        )}
                      >
                        {city ? city : "Select your city"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search city..." value={citySearch} onValueChange={setCitySearch} />
                        <CommandList className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
                          <CommandEmpty className="py-6 text-center px-2">
                            <p className="text-sm text-muted-foreground mb-3">No city found.</p>
                            <Button type="button" variant="secondary" size="sm" onClick={() => { setIsCustomCity(true); setCity(citySearch); setOpenCity(false); }}>
                              Click here to add manually
                            </Button>
                          </CommandEmpty>
                          <CommandGroup>
                            {VENDOR_CITIES.map(c => (
                              <CommandItem key={c} value={c} onSelect={() => { setCity(c); setOpenCity(false); }}>
                                <Check className={cn("mr-2 h-4 w-4", city === c ? "opacity-100" : "opacity-0")} />
                                {c}
                              </CommandItem>
                            ))}
                            <CommandItem value="Other (Type manually)" onSelect={() => { setIsCustomCity(true); setCity(citySearch); setOpenCity(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", city === "Other (Type manually)" ? "opacity-100" : "opacity-0")} />
                              Other (Type manually)
                            </CommandItem>
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
              
              <div className="space-y-2">
                <Label>Areas You Serve (Type and press enter)</Label>
                <div className="min-h-[44px] flex flex-wrap gap-2 p-2 border border-input bg-background rounded-xl focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                  {areasServed.map(area => (
                    <span key={area} className="bg-secondary text-secondary-foreground text-xs px-2.5 py-1 rounded-full flex items-center gap-1">
                      {area} <X className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => removeArea(area)} />
                    </span>
                  ))}
                  <input 
                    type="text" 
                    value={areaInput}
                    onChange={e => setAreaInput(e.target.value)}
                    onKeyDown={handleAreaKeyDown}
                    placeholder={areasServed.length === 0 ? "Type an area and press Enter" : ""}
                    className="flex-1 min-w-[120px] bg-transparent outline-none text-sm px-1"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Are you willing to travel outside your base city?</Label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="travel" checked={willingToTravel} onChange={() => setWillingToTravel(true)} className="w-4 h-4 text-primary accent-primary" /> Yes
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" name="travel" checked={!willingToTravel} onChange={() => { setWillingToTravel(false); setTravelDetails(""); }} className="w-4 h-4 text-primary accent-primary" /> No
                </label>
              </div>
              {willingToTravel && (
                <div className="pt-2">
                  <Input value={travelDetails} onChange={e => setTravelDetails(e.target.value)} placeholder="E.g. Up to 50km radius, or list specific cities" className="h-11 rounded-xl" />
                </div>
              )}
            </div>
          </div>

          {/* SECTION 3: Portfolio & Online Presence */}
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-6 shadow-soft relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl md:hidden">
              3 of 4
            </div>
            <h2 className="font-display text-2xl text-foreground border-b border-border/50 pb-4">Portfolio & Links</h2>
            
            <div className="space-y-4">
              <h3 className="font-medium text-foreground">Cover Image <span className="text-destructive">*</span></h3>
              <p className="text-xs text-muted-foreground mt-0">This is what customers see first on your listing. Use your best photo or logo.</p>
              {bannerPreview ? (
                <div className="relative aspect-video max-w-[320px] rounded-xl overflow-hidden border border-border">
                  <img src={bannerPreview} alt="Cover preview" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => { setBanner(null); setBannerPreview(null); if (fileRef.current) fileRef.current.value = ""; }} className="absolute top-2 right-2 h-7 w-7 rounded-full bg-destructive text-destructive-foreground text-xs grid place-items-center shadow">×</button>
                </div>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} className="flex flex-col items-center justify-center gap-3 w-full max-w-[320px] aspect-video border-2 border-dashed border-border rounded-xl hover:border-primary/50 hover:bg-primary/5 transition text-muted-foreground">
                  <Image className="h-8 w-8 text-muted-foreground/50" />
                  <span className="text-sm font-medium">Upload Cover Image</span>
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleBanner} className="hidden" />
            </div>

            <div className="space-y-4 pt-4 border-t border-border/30">
              <h3 className="font-medium text-foreground">Portfolio Samples (Optional)</h3>
              <p className="text-xs text-muted-foreground mt-0">Upload 3 to 8 additional images to showcase your work.</p>
              <div className="flex flex-wrap gap-4">
                {portfolioFiles.map((pf, i) => (
                  <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border border-border">
                    <img src={pf.preview} alt="Portfolio sample" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setPortfolioFiles(portfolioFiles.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/60 hover:bg-destructive text-white text-xs grid place-items-center">×</button>
                  </div>
                ))}
                {portfolioFiles.length < 8 && (
                  <button type="button" onClick={() => portfolioRef.current?.click()} className="w-24 h-24 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center hover:border-primary/50 hover:bg-primary/5 text-muted-foreground">
                    <span className="text-2xl leading-none">+</span>
                  </button>
                )}
              </div>
              <input ref={portfolioRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePortfolio} className="hidden" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-border/30">
              <div className="space-y-2">
                <Label>Your Website</Label>
                <Input type="url" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} placeholder="https://pickabuuu.com" className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="instagram">Instagram Handle</Label>
                <Input id="instagram" value={instagramUrl} onChange={e => setInstagramUrl(e.target.value)} placeholder="@pickabuuu" className="h-11 rounded-xl" />
              </div>
            </div>
          </div>

          {/* SECTION 4: Contact & Account */}
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-6 shadow-soft relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-bl-xl md:hidden">
              4 of 4
            </div>
            <h2 className="font-display text-2xl text-foreground border-b border-border/50 pb-4">Contact & Account</h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Your Name <span className="text-destructive">*</span></Label>
                <Input required ref={contactNameRef} value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Full name" className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Role in Business</Label>
                <Popover open={openRole} onOpenChange={setOpenRole}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={openRole} className={cn("w-full justify-between h-11 rounded-xl font-normal", !roleInBusiness && "text-muted-foreground")}>
                      {roleInBusiness ? roleInBusiness : "Select role"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search role..." />
                      <CommandList className="max-h-[250px] overflow-y-auto custom-scrollbar pr-1">
                        <CommandEmpty>No results found.</CommandEmpty>
                        <CommandGroup>
                          {ROLES.map(c => (
                            <CommandItem key={c} value={c} onSelect={() => { setRoleInBusiness(c); setOpenRole(false); }}>
                              <Check className={cn("mr-2 h-4 w-4", roleInBusiness === c ? "opacity-100" : "opacity-0")} />
                              {c}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label>Your Email <span className="text-destructive">*</span></Label>
                <Input required ref={contactEmailRef} type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="you@business.com" className="h-11 rounded-xl" />
              </div>
              <div className="space-y-2">
                <Label>Your Phone (for Pickabuuu) <span className="text-destructive">*</span></Label>
                <Input required ref={contactPhoneRef} type="tel" pattern="^\+?[0-9\s\-]{10,15}$" value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="+91 98765 43210" className="h-11 rounded-xl" />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border/30">
              <div className="space-y-2">
                <Label>WhatsApp Number for Customers <span className="text-destructive">*</span></Label>
                <Input required ref={whatsappRef} type="tel" pattern="^\+?[0-9\s\-]{10,15}$" value={whatsappNumber} onChange={e => setWhatsappNumber(e.target.value)} placeholder="+91 98765 43210" className="h-11 rounded-xl" />
                <p className="text-xs text-muted-foreground mt-1">Shared with registered users and matched enquiries only. Never shown to non-registered visitors.</p>
              </div>

              <div className="space-y-2">
                <Label>Preferred way to be contacted</Label>
                <div className="flex gap-4">
                  {["WhatsApp", "Call", "Email"].map(method => (
                    <label key={method} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={preferredContact.includes(method)} onChange={() => toggleContactPref(method)} className="w-4 h-4 rounded text-primary accent-primary" /> {method}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-border/30">
              <div className="space-y-2 relative">
                <Label>Account Password <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Input required type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 8 characters" minLength={8} className="h-11 rounded-xl pr-10" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className={cn("text-xs mt-1", password.length > 0 && password.length < 8 ? "text-destructive font-medium" : "text-muted-foreground")}>
                  {password.length > 0 && password.length < 8 ? "Password must be at least 8 characters." : "You will use this to log into your dashboard."}
                </p>
              </div>
              <div className="space-y-2 relative">
                <Label>Confirm Password <span className="text-destructive">*</span></Label>
                <Input required type={showPassword ? "text" : "password"} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm your password" minLength={8} className="h-11 rounded-xl pr-10" />
                {confirmPassword.length > 0 && password !== confirmPassword && (
                  <p className="text-xs text-destructive font-medium mt-1">Passwords do not match.</p>
                )}
              </div>
            </div>
          </div>

          {/* AGREEMENTS */}
          <div className="space-y-4 pt-4">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input type="checkbox" required checked={agreedAccurate} onChange={e => setAgreedAccurate(e.target.checked)} className="mt-1 w-5 h-5 rounded border-input text-primary accent-primary" />
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors pt-1">
                I confirm the information provided is accurate and I am authorised to list this business on Pickabuuu. <span className="text-destructive">*</span>
              </span>
            </label>
            <label className="flex items-start gap-3 cursor-pointer group">
              <input type="checkbox" required checked={agreedTerms} onChange={e => setAgreedTerms(e.target.checked)} className="mt-1 w-5 h-5 rounded border-input text-primary accent-primary" />
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors pt-1">
                I have read and agree to the <Link to="/vendors/agreement" target="_blank" className="text-primary hover:underline">Vendor Agreement</Link>, <Link to="/privacy" target="_blank" className="text-primary hover:underline">Privacy Policy</Link>, and <Link to="/terms" target="_blank" className="text-primary hover:underline">Terms & Agreement</Link>. <span className="text-destructive">*</span>
              </span>
            </label>
            <label className="flex items-start gap-3 cursor-pointer group">
              <input type="checkbox" checked={marketingOptIn} onChange={e => setMarketingOptIn(e.target.checked)} className="mt-1 w-5 h-5 rounded border-input text-primary accent-primary" />
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors pt-1">
                Send me updates about new features, offers, and Pickabuuu news over email and WhatsApp.
              </span>
            </label>
          </div>

          <div className="pt-6 border-t border-border flex justify-end">
            <Button
              type="submit"
              size="lg"
              disabled={submitting || !isFormValid}
              className="w-full sm:w-auto h-12 rounded-full px-8 text-base shadow-lg shadow-primary/20 disabled:pointer-events-auto disabled:cursor-not-allowed disabled:bg-[#8a8a8a] disabled:text-white disabled:shadow-none"
            >
              {submitting ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Submitting...</> : "Submit Registration"}
            </Button>
          </div>
        </form>
      </main>

      <SiteFooter />
      {cropFile && (
        <ImageCropperModal
          open={!!cropFile}
          onOpenChange={(open) => !open && setCropFile(null)}
          imageSrc={cropFile.url}
          aspect={1}
          onCropComplete={handleCropComplete}
        />
      )}
    </div>
  );
}
