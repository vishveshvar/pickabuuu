import { Sparkles } from "lucide-react";

export function PageLoader() {
  return (
    <div className="flex flex-col h-screen w-screen items-center justify-center bg-background fixed inset-0 z-[9999]">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse"></div>
        <div className="relative h-16 w-16 bg-card border-2 border-border rounded-2xl flex items-center justify-center shadow-2xl animate-bounce" style={{ animationDuration: '2s' }}>
          <Sparkles className="h-6 w-6 text-primary animate-pulse" />
        </div>
      </div>
      <p className="mt-6 text-[10px] uppercase tracking-[0.3em] text-muted-foreground font-medium animate-pulse">
        Loading...
      </p>
    </div>
  );
}
