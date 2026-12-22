import { useEffect, useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { BASE_URL } from "@/lib/api";

export function MaintenanceOverlay() {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [show, setShow] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleMaintenance = () => {
      setIsMaintenance(true);
      setTimeout(() => setShow(true), 10);
    };

    window.addEventListener("maintenance-mode", handleMaintenance);
    return () => {
      window.removeEventListener("maintenance-mode", handleMaintenance);
    };
  }, []);

  // Poll the backend when maintenance mode is active to detect when it turns off
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isMaintenance) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`${BASE_URL}/ping`);
          // If the status is NOT 503, maintenance mode has been turned off!
          if (res.status !== 503) {
            setShow(false);
            setTimeout(() => setIsMaintenance(false), 700);
          }
        } catch (error) {
          // Ignore network errors
        }
      }, 3000); // Check every 3 seconds
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMaintenance]);

  // Do not show maintenance overlay on admin pages, allowing admins to manage the site
  // Also allow auth and profile pages so users can still log out or view their profile
  if (
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/auth") ||
    location.pathname.startsWith("/profile") ||
    ["/login", "/signup", "/signin", "/register"].includes(location.pathname)
  ) {
    return null;
  }
  
  if (!isMaintenance) return null;

  return (
    <div 
      className={`fixed w-screen left-0 bottom-0 top-[96px] md:top-[112px] z-30 flex items-center justify-center bg-[#f2ebe1] transition-opacity duration-700 ease-out p-4 md:p-8 ${
        show ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div 
        className={`relative w-full max-w-md bg-[#fdfaf6] shadow-xl transform transition-all duration-700 delay-75 ease-out overflow-hidden ${
          show ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
        }`}
      >
        {/* Header Block (Maroon) */}
        <div className="bg-primary py-6 flex flex-col items-center justify-center text-center">
          <h2 className="text-primary-foreground font-display text-2xl font-medium tracking-wide mb-1.5">
            Pickabuuu
          </h2>
          <p className="text-accent text-[10px] font-sans tracking-[0.3em] uppercase opacity-90">
            GIFTING &middot; GRACEFULLY
          </p>
        </div>
        
        {/* Content Block (Cream) */}
        <div className="p-8 md:p-10 text-left">
          <h1 className="text-2xl font-display text-foreground leading-tight mb-4">
            We'll be right back!
          </h1>
          
          <div className="space-y-3 text-foreground/80 font-body text-sm leading-relaxed mb-8">
            <p>
              Pickabuuu is currently undergoing scheduled maintenance.
            </p>
            <p>
              We are working behind the scenes to polish the platform and bring you an even better gifting experience.
            </p>
          </div>

          {/* Decorative Divider */}
          <div className="flex items-center justify-center mb-8">
            <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-accent/50"></div>
            <div className="w-1.5 h-1.5 bg-accent rotate-45 mx-2.5"></div>
            <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-accent/50"></div>
          </div>

          <div className="flex">
            <div className="bg-primary text-primary-foreground font-sans uppercase tracking-widest text-[10px] font-semibold px-5 py-3 shadow-sm inline-flex items-center gap-2">
              <span className="relative flex h-1.5 w-1.5 mr-1">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground opacity-50"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary-foreground"></span>
              </span>
              Check Back Soon
            </div>
          </div>
          
          <Link to="/admin" className="absolute bottom-4 right-4 text-transparent hover:text-muted-foreground/30 transition-colors" title="Admin Access">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
