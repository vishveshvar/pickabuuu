import { useNavigate } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Home } from "lucide-react";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Seo title="Page Not Found" noindex />
      <SiteHeader />
      <main className="flex-1 container max-w-2xl flex flex-col items-center justify-center py-24 text-center">

        <div className="flex items-center justify-center gap-5 mb-10">
          <div className="h-px w-16" style={{ background: "hsl(var(--accent)/0.5)" }} />
          <span className="text-accent text-[10px]">♦</span>
          <div className="h-px w-16" style={{ background: "hsl(var(--accent)/0.5)" }} />
        </div>

        <p className="text-[10px] uppercase tracking-[0.38em] text-muted-foreground mb-4">Error 404</p>

        <h1 className="font-display text-5xl md:text-6xl text-primary mb-2">
          Page not found
        </h1>
        <p className="font-accent italic text-accent text-2xl md:text-3xl mb-8">
          this page has wandered off
        </p>

        <p className="text-muted-foreground font-light leading-relaxed max-w-sm mb-10">
          The page you're looking for doesn't exist or may have been moved.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Button
            onClick={() => navigate(-1)}
            variant="outline"
            className="rounded-xl h-12 px-7 text-[11px] uppercase tracking-[0.24em] font-medium gap-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Go back
          </Button>
          <Button
            onClick={() => navigate("/")}
            className="rounded-xl h-12 px-7 text-[11px] uppercase tracking-[0.24em] font-medium gap-2 bg-gradient-hero text-primary-foreground shadow-pop"
          >
            <Home className="h-3.5 w-3.5" /> Go home
          </Button>
        </div>

        <div className="flex items-center justify-center gap-5 mt-14">
          <div className="h-px w-16" style={{ background: "hsl(var(--accent)/0.5)" }} />
          <span className="text-accent text-[10px]">♦</span>
          <div className="h-px w-16" style={{ background: "hsl(var(--accent)/0.5)" }} />
        </div>

      </main>
      <SiteFooter />
    </div>
  );
};

export default NotFound;
