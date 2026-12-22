import { Link } from "react-router-dom";
import { MapPin, Store, Star, CheckCircle2, ArrowRight } from "lucide-react";

export interface VendorSummary {
  id: number;
  slug: string;
  business_name: string;
  category: string;
  subcategory?: string | null;
  city: string;
  banner_url?: string | null;
  is_featured: boolean;
  is_verified: boolean;
  total_leads: number;
}

export function VendorCard({ vendor }: { vendor: VendorSummary }) {
  return (
    <Link
      to={`/vendors/${vendor.slug}`}
      className="group block bg-card border border-border rounded-2xl overflow-hidden hover:shadow-card hover:-translate-y-0.5 transition-all duration-200"
    >
      {/* Banner */}
      <div className="aspect-square relative overflow-hidden bg-secondary">
        {vendor.banner_url ? (
          <img
            src={vendor.banner_url}
            alt={vendor.business_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full grid place-items-center">
            <Store className="h-12 w-12 text-muted-foreground/40" strokeWidth={1.25} />
          </div>
        )}

        {/* Badges */}
        {!!vendor.is_featured && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-accent/20 text-accent border border-accent/30 rounded-full px-2 py-0.5">
            <Star className="h-2.5 w-2.5 fill-accent" />
            <span className="text-[10px] uppercase tracking-widest font-semibold">Handpicked</span>
          </div>
        )}
        {!!vendor.is_verified && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-primary/10 text-primary border border-primary/20 rounded-full px-2 py-0.5">
            <CheckCircle2 className="h-2.5 w-2.5" />
            <span className="text-[10px] uppercase tracking-widest font-semibold">Verified</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4">
        <h3 className="font-display text-lg text-primary leading-snug mb-1 group-hover:text-primary/80 transition-colors line-clamp-1">
          {vendor.business_name}
        </h3>
        <p className="text-xs text-muted-foreground mb-1">
          {vendor.category}{vendor.subcategory ? ` · ${vendor.subcategory}` : ""}
        </p>
        <p className="text-xs text-muted-foreground flex items-center gap-1 mb-3">
          <MapPin className="h-3 w-3 shrink-0" />
          {vendor.city}
        </p>
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{vendor.total_leads} {vendor.total_leads === 1 ? "request" : "requests"}</span>
          <span className="text-primary text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
            View profile <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
