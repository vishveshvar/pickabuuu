import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Mail } from "lucide-react";

export default function Grievance() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title="Grievance Policy"
        description="Pickabuuu's grievance redressal policy under the Consumer Protection (E-Commerce) Rules for users in India."
      />
      <SiteHeader />
      <div className="container max-w-2xl py-16 md:py-24">
        <div className="text-[11px] uppercase tracking-[0.32em] text-accent mb-3">Pickabuuu</div>
        <h1 className="font-display text-4xl md:text-5xl mb-4">Grievance Redressal</h1>
        <p className="text-foreground/85 font-light leading-relaxed mb-8">
          We take complaints, content reports and account issues seriously. Per the Information
          Technology (Intermediary Guidelines &amp; Digital Media Ethics Code) Rules, 2021, you can
          reach our designated Grievance Officer using the details below.
        </p>

        <div className="bg-card border border-border rounded-xl p-8 space-y-3">
          <div className="text-[10px] uppercase tracking-[0.28em] text-accent">Grievance Officer</div>
          <div className="font-display text-2xl">Pickabuuu Support Team</div>
          <a
            href="mailto:support@pickabuuu.app"
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <Mail className="h-4 w-4" /> support@pickabuuu.app
          </a>
          <ul className="text-sm text-foreground/80 list-disc pl-5 space-y-1 pt-3">
            <li>Acknowledgement within <b>24 hours</b>.</li>
            <li>Resolution within <b>15 days</b> of receipt.</li>
            <li>For unlawful content, we will act within <b>36 hours</b> as required by law.</li>
          </ul>
        </div>

        <p className="text-xs text-muted-foreground mt-6 leading-relaxed">
          Please include the wishlist link, screenshots and a clear description of the issue so we can
          investigate quickly. For payment issues include the order ID.
        </p>
      </div>
      <SiteFooter />
    </div>
  );
}
