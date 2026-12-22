import React, { useEffect, useState, useMemo } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { BRAND } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Seo } from "@/components/Seo";
import { SiteFooter } from "@/components/SiteFooter";
import { FaqAccordion } from "@/components/FaqAccordion";
import { TrendingCarousels } from "@/components/TrendingCarousels";
import { HeroCarousel } from "@/components/HeroCarousel";
import { HeroDemo } from "@/components/HeroDemo";
import logoSrc from "@/assets/Colored_white.png";
import landingBg from "@/assets/LANDING BG IMG.webp";
import landingMobileBg from "@/assets/mobile.png";
import itemLamp from "@/assets/hero1_item_lamp.webp";
import itemCoffee from "@/assets/hero1_item_coffee.webp";
import itemDinner from "@/assets/hero1_item_dinner.webp";
import itemPlant from "@/assets/hero1_item_plant.webp";
import {
  ArrowRight, HeartHandshake, Heart, Cake, Baby,
  Flower, Home, Flame, Moon, Gift, Send,
  ChevronLeft, ChevronRight, Eye, List, IndianRupee, Share2, Menu, X, type LucideIcon,
} from "lucide-react";
import "../landing.css";

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const [grantedItems, setGrantedItems] = useState<number[]>([0]);

  const handleGiftClick = (index: number, e: React.MouseEvent) => {
    if (grantedItems.includes(index)) {
      setGrantedItems((prev) => prev.filter((i) => i !== index));
    } else {
      setGrantedItems((prev) => [...prev, index]);
      
      const x = e.clientX;
      const y = e.clientY;
      for (let i = 0; i < 8; i++) {
        const p = document.createElement('span');
        p.className = 'spark';
        p.style.left = x + 'px'; p.style.top = y + 'px';
        document.body.appendChild(p);
        const angle = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 70;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 30;
        p.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${dx}px,${dy}px) scale(0.2)`, opacity: 0 }
        ], { duration: 550 + Math.random() * 250, easing: 'cubic-bezier(0.22,1,0.36,1)' })
        .onfinish = () => p.remove();
      }
    }
  };


  const [wishText, setWishText] = useState("a Scented candle");
  const wishesList = [
    'a Scented candle',
    'a Pair of Earrings',
    'a Perfume',
    'a Bracelet',
    'a Ceramic Vase',
    'a Guitar'
  ];

  const momentumScroll = (amount: number) => {
    const gallery = document.getElementById('gallery');
    if (!gallery) return;
    
    const start = gallery.scrollLeft;
    const target = start + amount;
    const duration = 600; 
    const startTime = performance.now();
    
    gallery.classList.add('dragging');
    const animateScroll = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 4); 
      
      gallery.scrollLeft = start + (target - start) * easeProgress;
      
      if (progress < 1) {
        requestAnimationFrame(animateScroll);
      } else {
        gallery.classList.remove('dragging');
      }
    };
    requestAnimationFrame(animateScroll);
  };
  
  useEffect(() => {
    let index = 0;
    let charIndex = wishesList[0].length;
    let isDeleting = true;
    let timeoutId: any;
    
    const type = () => {
      const currentWord = wishesList[index];
      
      if (isDeleting) {
        setWishText(currentWord.substring(0, charIndex - 1));
        charIndex--;
      } else {
        setWishText(currentWord.substring(0, charIndex + 1));
        charIndex++;
      }
      
      let typingSpeed = isDeleting ? 40 : 100;
      
      if (!isDeleting && charIndex === currentWord.length) {
        typingSpeed = 2000;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        index = (index + 1) % wishesList.length;
        typingSpeed = 500;
      }
      
      timeoutId = setTimeout(type, typingSpeed);
    };
    
    timeoutId = setTimeout(type, 2000);
    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => { if (!loading && user) navigate("/dashboard", { replace: true }); }, [user, loading, navigate]);

  const [scrolled, setScrolled] = useState(false);
  const [showDotNav, setShowDotNav] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeVoice, setActiveVoice] = useState(0);

  const voicesData = [
    {
      quote: "Someone we know got three identical gifts at their birthday. Three. The same one. That is the day Pickabuuu began.",
      author: "Why we built this"
    },
    {
      quote: "We wanted a coffee machine, but couldn't ask for it directly. With Pickabuuu, friends pooled in and bought exactly the model we wanted.",
      author: "Karthik & Sneha · Chennai"
    },
    {
      quote: "I live in the US and could never figure out what to send for my niece's naming ceremony in Bangalore. This made it effortless.",
      author: "Aarthi · New York"
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveVoice((prev) => (prev + 1) % voicesData.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [voicesData.length]);

  useEffect(() => {
    const progressEl = document.getElementById("progress");
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setShowDotNav(y > (window.innerHeight * 0.65));
      const h = document.documentElement.scrollHeight - window.innerHeight;
      if (progressEl) {
        progressEl.style.width = h > 0 ? (y / h * 100) + '%' : '0%';
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const [isHoveringPhone, setIsHoveringPhone] = useState(false);
  const [hoverTransform, setHoverTransform] = useState("perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)");
  const [scrollTilt, setScrollTilt] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const el = document.getElementById("story");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewHeight = window.innerHeight;
      if (rect.top < viewHeight && rect.bottom > 0) {
        const scrolledFraction = (viewHeight - rect.top) / (viewHeight + rect.height);
        const tilt = (scrolledFraction - 0.5) * 20;
        setScrollTilt(tilt);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handlePhoneMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const box = card.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    const rotateY = (x / (box.width / 2)) * 15;
    const rotateX = -(y / (box.height / 2)) * 15;
    setHoverTransform(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`);
  };




  const embers = useMemo(() => {
    return Array.from({ length: 24 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100 + "%",
      duration: 9 + Math.random() * 12 + "s",
      delay: Math.random() * 14 + "s",
      x: Math.random() * 120 - 60 + "px",
      o: (0.25 + Math.random() * 0.45).toFixed(2),
      size: 2 + Math.random() * 3 + "px",
    }));
  }, []);

  const handleMouseMove = (e: React.MouseEvent) => {
    const hero = document.getElementById("hero");
    const glow = document.getElementById("glow");
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    const cx = (e.clientX - r.left) / r.width - 0.5;
    const cy = (e.clientY - r.top) / r.height - 0.5;
    if (glow) {
      glow.style.left = (e.clientX - r.left) + "px";
      glow.style.top = (e.clientY - r.top) + "px";
    }
    const layers = hero.querySelectorAll("[data-depth]");
    layers.forEach((el) => {
      const d = parseFloat(el.getAttribute("data-depth") || "0");
      (el as HTMLElement).style.transform = `translate(${-cx * d}px, ${-cy * d}px)`;
    });
  };

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in-view');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.18 });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const dotLinks = document.querySelectorAll('#dot-nav a');
    const sections = ['hero', 'demo', 'occasions', 'voices', 'cta', 'faq', 'footer'].map((id) => document.getElementById(id));
    
    const dotIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          dotLinks.forEach((l) => l.classList.remove('active'));
          const activeLink = document.querySelector(`.dot-nav a[data-target="${e.target.id}"]`);
          if (activeLink) {
            activeLink.classList.add('active');
            
            // Update URL silently on scroll
            if (e.target.id === 'hero') {
              window.history.replaceState(null, '', window.location.pathname);
            } else {
              window.history.replaceState(null, '', `#${e.target.id}`);
            }
          }
        }
      });
    }, { threshold: 0.5 });
    
    sections.forEach((s) => { if (s) dotIO.observe(s); });
    
    return () => dotIO.disconnect();
  }, []);

  const handleMouseLeave = () => {
    const hero = document.getElementById("hero");
    if (hero) {
      const layers = hero.querySelectorAll('[data-depth]');
      layers.forEach((el) => {
         (el as HTMLElement).style.transform = '';
      });
    }
  };

  useEffect(() => {
    const storySteps = document.querySelectorAll('.story-step');
    const screens = document.querySelectorAll('.phone-screen .screen');
    const storyObserver = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const stepIndex = e.target.getAttribute('data-step');
          storySteps.forEach((s) => s.classList.remove('focus'));
          e.target.classList.add('focus');
          screens.forEach((sc) => sc.classList.remove('active'));
          const targetScreen = document.querySelector(`.screen[data-screen="${stepIndex}"]`);
          if (targetScreen) targetScreen.classList.add('active');
        }
      });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });

    storySteps.forEach((s) => storyObserver.observe(s));
    return () => storyObserver.disconnect();
  }, []);



  // V2 Effects (Drag Gallery, Voices, CTA Spark)
  useEffect(() => {
    // 1. Drag Gallery
    const gallery = document.getElementById('gallery');
    const fill = document.getElementById('gallery-fill');
    
    if (gallery && fill) {
      let isDown = false, startX = 0, startScroll = 0, moved = false;
      const onMouseDown = (e: MouseEvent) => {
        isDown = true; moved = false;
        startX = e.pageX; startScroll = gallery.scrollLeft;
        gallery.classList.add('dragging');
      };
      const onMouseMove = (e: MouseEvent) => {
        if (!isDown) return;
        const dx = e.pageX - startX;
        if (Math.abs(dx) > 4) moved = true;
        gallery.scrollLeft = startScroll - dx;
      };
      const onMouseUp = () => {
        isDown = false;
        gallery.classList.remove('dragging');
      };
      const onClick = (e: MouseEvent) => { if (moved) e.preventDefault(); };
      const updateBar = () => {
        const max = gallery.scrollWidth - gallery.clientWidth;
        const p = max > 0 ? gallery.scrollLeft / max : 0;
        fill.style.width = (10 + p * 90) + '%';
        // Use a threshold of 100 to ensure any scroll-snap offsets don't falsely show the arrow
        setCanScrollLeft(gallery.scrollLeft > 100);
        setCanScrollRight(Math.ceil(gallery.scrollLeft) < max - 40);
      };

      gallery.addEventListener('mousedown', onMouseDown as any);
      window.addEventListener('mousemove', onMouseMove as any);
      window.addEventListener('mouseup', onMouseUp);
      gallery.addEventListener('click', onClick as any, true);
      gallery.addEventListener('scroll', updateBar, { passive: true });
      updateBar();
    }

    // 2. CTA Spark Burst
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function burst(x: number, y: number, n: number) {
      if (reduced) return;
      for (let i = 0; i < n; i++) {
        const p = document.createElement('span');
        p.className = 'spark';
        p.style.left = x + 'px'; p.style.top = y + 'px';
        document.body.appendChild(p);
        const angle = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 70;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 30;
        p.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${dx}px,${dy}px) scale(0.2)`, opacity: 0 }
        ], { duration: 550 + Math.random() * 250, easing: 'cubic-bezier(0.22,1,0.36,1)' })
        .onfinish = () => p.remove();
      }
    }
    const ctaBtn = document.getElementById('cta-final');
    const onCtaClick = (e: MouseEvent) => { burst(e.clientX, e.clientY, 14); };
    if (ctaBtn) ctaBtn.addEventListener('click', onCtaClick as any);

    return () => {
      if (ctaBtn) ctaBtn.removeEventListener('click', onCtaClick as any);
    };
  }, []);

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const occasions: { label: string; icon: LucideIcon }[] = [
    { label: "Weddings",           icon: HeartHandshake },
    { label: "Anniversaries",      icon: Heart },
    { label: "Birthdays",          icon: Cake },
    { label: "Baby Showers",       icon: Baby },
    { label: "Naming Ceremonies",  icon: Flower },
    { label: "Housewarmings",      icon: Home },
    { label: "Diwali",             icon: Flame },
    { label: "Eid",                icon: Moon },
  ];

  const principles: { t: string; d: string; icon: LucideIcon }[] = [
    { t: "Curate",  icon: Gift, d: "Compose a list of wishes: gifts, experiences, even a heartfelt note." },
    { t: "Share",   icon: Send, d: "One private invitation, sent to those who hold you close." },
    { t: "Receive", icon: Heart, d: "Receive with grace. Reply with thanks. Treasure each memory." },
  ];

  const values = [
    { t: "Curated with intention", d: "Choose what is meaningful, from anywhere on the web." },
    { t: "Shagun, made simple",    d: "Friends and family pool together for the gifts that matter most." },
    { t: "Private by tradition",   d: "Your address remains yours. Share your list only with those you trust." },
    { t: "Gratitude, gracefully",  d: "A note or a photograph, sent the moment a gift arrives." },
  ];

  const SectionLabel = ({ text }: { text: string }) => (
    <div className="flex items-center justify-center gap-5 mb-7">
      <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.5)" }} />
      <span className="text-[10px] uppercase tracking-[0.38em] text-muted-foreground">{text}</span>
      <div className="h-px w-14" style={{ background: "hsl(var(--accent)/0.5)" }} />
    </div>
  );

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Pickabuuu",
    "alternateName": ["Pickabuuu Gift Registry", "Pickabuuu India"],
    "url": "https://pickabuuu.com",
    "logo": "https://pickabuuu.com/Colored_white.png",
    "description": "India's premier free multi-occasion online gift registry and universal wishlist platform with direct 0% commission UPI cash funds.",
    "foundingLocation": {
      "@type": "Country",
      "name": "India"
    },
    "sameAs": [
      "https://www.instagram.com/pickabuuugifts/",
      "https://x.com/pickabuuugifts",
      "https://www.facebook.com/pickabuuugifts/",
      "https://www.youtube.com/@pickabuuugifts"
    ]
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Pickabuuu",
    "url": "https://pickabuuu.com",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://pickabuuu.com/discover?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "What is Pickabuuu?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Pickabuuu is India's premier free online wishlist and gift registry platform for any celebration."
        }
      },
      {
        "@type": "Question",
        "name": "How much does it cost to use Pickabuuu?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Creating and sharing a wishlist is 100% free for users. You only pay for the gifts you choose to purchase, with 0% platform commission on direct UPI cash contributions."
        }
      },
      {
        "@type": "Question",
        "name": "Can I add gifts from any website?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, you can add products from any online e-commerce store (Amazon, Flipkart, Nykaa, IKEA, Myntra) or choose from our curated vendor directory."
        }
      },
      {
        "@type": "Question",
        "name": "How do I share my wishlist with friends?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Once created, you receive a unique, shareable link and printable QR code that you can instantly send via WhatsApp, Instagram, or print on invitations."
        }
      },
      {
        "@type": "Question",
        "name": "Will people buy duplicate gifts?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "No, once a gift is claimed by a guest, it is marked as purchased in real-time to prevent duplicates, while keeping the surprise safe for you!"
        }
      }
    ]
  };

  const landingStructuredData = [organizationSchema, websiteSchema, faqSchema];

  return (
    <div className="min-h-screen bg-background text-foreground landing-page">
      <Seo
        title="Pickabuuu — Wish it. Share it. Receive it."
        description="India's all-occasion wishlist registry. Create a list for any celebration, share one link, and let your loved ones gift you perfectly — no duplicates, no guessing."
        structuredData={landingStructuredData}
      />
      <div id="progress" style={{ width: "0%" }} />
      
      <nav className={cn("dot-nav hidden md:flex", showDotNav && "visible")} id="dot-nav">
        <a href="#hero" data-target="hero" aria-label="Hero"></a>
        <a href="#demo" data-target="demo" aria-label="Demo"></a>
        <a href="#occasions" data-target="occasions" aria-label="Occasions"></a>
        <a href="#voices" data-target="voices" aria-label="Voices"></a>
        <a href="#cta" data-target="cta" aria-label="CTA"></a>
        <a href="#faq" data-target="faq" aria-label="FAQ"></a>
        <a href="#footer" data-target="footer" aria-label="Footer"></a>
      </nav>

      <header className={`site-header ${scrolled ? 'scrolled' : ''}`} id="header">
        <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 header-inner flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center shrink-0">
            <img src={logoSrc} alt="Pickabuuu" className="h-[32px] sm:h-[38px] md:h-[45px] w-auto select-none" />
          </Link>
          <nav className="nav hidden md:flex gap-8 lg:gap-10 items-center font-body text-white">
            <a href="#demo" className="hover:text-[#C4933A] transition-colors font-bold tracking-widest text-[16px] uppercase">SEE IT LIVE</a>
            <a href="#occasions" className="hover:text-[#C4933A] transition-colors font-bold tracking-widest text-[16px] uppercase">Occasions</a>
            <a href="#faq" className="hover:text-[#C4933A] transition-colors font-bold tracking-widest text-[16px] uppercase">FAQ</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3.5">
            <Link 
              to="/discover" 
              className="border border-white/30 text-white font-body font-semibold text-[11px] sm:text-[13px] tracking-[0.12em] sm:tracking-[0.14em] uppercase py-1.5 sm:py-2 px-3 sm:px-4 rounded-full hover:bg-white/10 hover:border-white/50 transition-all whitespace-nowrap shrink-0"
            >
              I am here to gift
            </Link>
            {user ? (
              <Link 
                to="/dashboard" 
                className="bg-[#C4933A] text-[#2A060B] hover:bg-[#d8a84e] font-body font-bold text-[11px] sm:text-[13px] tracking-[0.12em] sm:tracking-[0.14em] uppercase py-1.5 sm:py-2 px-3.5 sm:px-5 rounded-full transition-all whitespace-nowrap shrink-0 shadow-sm"
              >
                Dashboard
              </Link>
            ) : (
              <Link 
                to="/auth?mode=signin" 
                className="bg-[#C4933A] text-[#2A060B] hover:bg-[#d8a84e] font-body font-bold text-[11px] sm:text-[13px] tracking-[0.12em] sm:tracking-[0.14em] uppercase py-1.5 sm:py-2 px-3.5 sm:px-5 rounded-full transition-all whitespace-nowrap shrink-0 shadow-sm"
              >
                Sign In
              </Link>
            )}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden text-white/90 hover:text-white p-1.5 focus:outline-none cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#2A060B]/98 border-b border-[#C4933A]/20 px-6 py-5 flex flex-col gap-3.5 text-white text-[15px] font-body">
            <a href="#demo" onClick={() => setMobileMenuOpen(false)} className="hover:text-[#C4933A] transition-colors py-1 font-bold tracking-widest text-[14px] uppercase">SEE IT LIVE</a>
            <a href="#occasions" onClick={() => setMobileMenuOpen(false)} className="hover:text-[#C4933A] transition-colors py-1 font-bold tracking-widest text-[14px] uppercase">Occasions</a>
            <a href="#voices" onClick={() => setMobileMenuOpen(false)} className="hover:text-[#C4933A] transition-colors py-1 font-bold tracking-widest text-[14px] uppercase">Why Pickabuuu</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="hover:text-[#C4933A] transition-colors py-1 font-bold tracking-widest text-[14px] uppercase">FAQ</a>
            <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
              <Link to="/discover" onClick={() => setMobileMenuOpen(false)} className="border border-white/30 text-white font-semibold text-center py-2.5 rounded-xl uppercase text-[11px] tracking-wider">
                I am here to gift
              </Link>
              {user ? (
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="bg-[#C4933A] text-[#2A060B] font-bold text-center py-2.5 rounded-xl uppercase text-[11px] tracking-wider">
                  Dashboard
                </Link>
              ) : (
                <Link to="/auth?mode=signin" onClick={() => setMobileMenuOpen(false)} className="bg-[#C4933A] text-[#2A060B] font-bold text-center py-2.5 rounded-xl uppercase text-[11px] tracking-wider">
                  Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* <HeroCarousel /> */}
      <HeroDemo />

      {/* ── MARQUEE ──────────────────────────────────────────────── */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track" id="marquee-track">
          <div className="marquee-item">
            <span>Birthdays</span><span className="diamond">♦</span>
            <span>Weddings</span><span className="diamond">♦</span>
            <span>Baby showers</span><span className="diamond">♦</span>
            <span>Naamkaran</span><span className="diamond">♦</span>
            <span>Griha Pravesh</span><span className="diamond">♦</span>
            <span>Seemantham</span><span className="diamond">♦</span>
            <span>Anniversaries</span><span className="diamond">♦</span>
            <span>Diwali</span><span className="diamond">♦</span>
            {/* Duplicated for loop */}
            <span>Birthdays</span><span className="diamond">♦</span>
            <span>Weddings</span><span className="diamond">♦</span>
            <span>Baby showers</span><span className="diamond">♦</span>
            <span>Naamkaran</span><span className="diamond">♦</span>
            <span>Griha Pravesh</span><span className="diamond">♦</span>
            <span>Seemantham</span><span className="diamond">♦</span>
            <span>Anniversaries</span><span className="diamond">♦</span>
            <span>Diwali</span><span className="diamond">♦</span>
          </div>
        </div>
      </div>

      {/* ── STATS ────────────────────────────────────────────────── */}
      <section className="stats" id="stats">
        <div className="container stats-grid">
          <div className="reveal">
            <p className="stat-num"><span>840</span><span className="plus">k+</span></p>
            <p className="stat-label">Wishes granted</p>
          </div>
          <div className="reveal d1">
            <p className="stat-num"><span>62</span><span className="plus">k+</span></p>
            <p className="stat-label">Celebrations hosted</p>
          </div>
          <div className="reveal d2">
            <p className="stat-num"><span>1,200</span><span className="plus">+</span></p>
            <p className="stat-label">Cities across India</p>
          </div>
        </div>
      </section>

      {/* ── LIVE DEMO ────────────────────────────── */}
      <section className="section" id="demo">
        <div className="motif" style={{ backgroundImage: "radial-gradient(circle at center, rgba(255,255,255,0.08) 1px, transparent 1px)", opacity: 0.15 }}></div>
        <div className="container demo-grid">
          <div>
            <p className="kicker reveal">Try it right here</p>
            <h2 className="reveal d1 text-white">Grant a wish.<br /><span className="accent">Go on.</span></h2>
            <p className="section-sub reveal d2">
              This is what your guests see: no login, no app. They pick a wish,
              it is marked as granted, and no one ever brings the same gift twice.
            </p>
            <p className="demo-hint reveal d3">Tap "gift this" on any wish to see it work.</p>
          </div>

          <div className="demo-card reveal d1" id="demo-card">
            <div className="demo-head">
              <span className="demo-title">Arjun's housewarming</span>
              <span className="demo-count"><strong>{grantedItems.length}</strong> of 4 granted</span>
            </div>
            <div className="demo-progress"><div className="demo-progress-fill" style={{ width: `${(grantedItems.length / 4) * 100}%` }}></div></div>

            <div className={cn("demo-item", grantedItems.includes(0) && "granted")}>
              <div className="di-thumb p-[3px]">
                <img src={itemLamp} alt="Lamp" className="w-full h-full object-cover rounded-[0.25rem]" />
              </div>
              <div className="di-body">
                <p className="di-name">Brass table lamp</p>
                <p className="di-price">₹3,450 {grantedItems.includes(0) ? '· Gifted by Priya' : ''}</p>
              </div>
              <button className="gift-btn" onClick={(e) => handleGiftClick(0, e)}>{grantedItems.includes(0) ? 'Granted ♦' : 'Gift this'}</button>
            </div>

            <div className={cn("demo-item", grantedItems.includes(1) && "granted")}>
              <div className="di-thumb p-[3px]">
                <img src={itemCoffee} alt="Coffee Set" className="w-full h-full object-cover rounded-[0.25rem]" />
              </div>
              <div className="di-body">
                <p className="di-name">Filter coffee set, brass</p>
                <p className="di-price">₹2,100 {grantedItems.includes(1) ? '· Gifted by Priya' : ''}</p>
              </div>
              <button className="gift-btn" onClick={(e) => handleGiftClick(1, e)}>{grantedItems.includes(1) ? 'Granted ♦' : 'Gift this'}</button>
            </div>

            <div className={cn("demo-item", grantedItems.includes(2) && "granted")}>
              <div className="di-thumb p-[3px]">
                <img src={itemDinner} alt="Dinner Set" className="w-full h-full object-cover rounded-[0.25rem]" />
              </div>
              <div className="di-body">
                <p className="di-name">Dinner set for eight</p>
                <p className="di-price">₹5,900 {grantedItems.includes(2) ? '· Gifted by Priya' : ''}</p>
              </div>
              <button className="gift-btn" onClick={(e) => handleGiftClick(2, e)}>{grantedItems.includes(2) ? 'Granted ♦' : 'Gift this'}</button>
            </div>

            <div className={cn("demo-item", grantedItems.includes(3) && "granted")}>
              <div className="di-thumb p-[3px]">
                <img src={itemPlant} alt="Plant" className="w-full h-full object-cover rounded-[0.25rem]" />
              </div>
              <div className="di-body">
                <p className="di-name">Money plant, ceramic pot</p>
                <p className="di-price">₹850 {grantedItems.includes(3) ? '· Gifted by Priya' : ''}</p>
              </div>
              <button className="gift-btn" onClick={(e) => handleGiftClick(3, e)}>{grantedItems.includes(3) ? 'Granted ♦' : 'Gift this'}</button>
            </div>
          </div>
        </div>
      </section>

      {/* ── OCCASIONS - DRAG GALLERY ── */}
      <section className="section" id="occasions">
        <div className="container">
          <div className="gallery-head">
            <div>
              <p className="kicker reveal">For every celebration</p>
              <h2 className="reveal d1">What makes Pickabuuu India's favorite gift registry?</h2>
              <p className="text-muted-foreground text-sm mt-3 max-w-xl leading-relaxed reveal d2">
                Pickabuuu is tailored for Indian celebrations - allowing hosts to add items from any website (Amazon, Flipkart, Myntra, IKEA), organize group gifting, and share lists directly over WhatsApp. Guests reserve items in real-time to guarantee zero duplicate gifts.
              </p>
            </div>
            <div className="flex gap-2 reveal d2">
              <button 
                onClick={() => momentumScroll(-600)}
                className={`h-10 w-10 rounded-full border border-border flex items-center justify-center text-foreground hover:border-primary hover:text-primary transition-all duration-300 bg-card ${!canScrollLeft ? 'opacity-0 pointer-events-none translate-x-4' : 'opacity-100 translate-x-0'}`}
                aria-label="Previous"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button 
                onClick={() => momentumScroll(600)}
                className={`h-10 w-10 rounded-full border border-border flex items-center justify-center text-foreground hover:border-primary hover:text-primary transition-all duration-300 bg-card ${!canScrollRight ? 'opacity-0 pointer-events-none -translate-x-4' : 'opacity-100 translate-x-0'}`}
                aria-label="Next"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
        <div className="container">
          <div className="gallery" id="gallery">
            <div className="g-card">
              <span className="g-tag">Most loved</span>
              <h3>Weddings</h3>
              <p>One list for the couple, shared across both families. No duplicate pressure cookers.</p>
            </div>
            <div className="g-card">
              <span className="g-tag">New arrival</span>
              <h3>Baby showers</h3>
              <p>From Seemantham to the first birthday - everything the little one actually needs.</p>
            </div>
            <div className="g-card">
              <span className="g-tag">New home</span>
              <h3>Griha Pravesh</h3>
              <p>A new home, furnished by the people who wish it well.</p>
            </div>
            <div className="g-card">
              <span className="g-tag">A name</span>
              <h3>Naamkaran</h3>
              <p>A name, a blessing, and gifts chosen with the same intention.</p>
            </div>
            <div className="g-card">
              <span className="g-tag">Every year</span>
              <h3>Birthdays</h3>
              <p>The list changes every year - the link stays the same.</p>
            </div>
            <div className="g-card">
              <span className="g-tag">Festival</span>
              <h3>Diwali</h3>
              <p>The season of giving, minus the season of returning.</p>
            </div>
            <div className="g-card">
              <span className="g-tag">Together</span>
              <h3>Anniversaries</h3>
              <p>Mark the years with something both of you actually wished for.</p>
            </div>
          </div>
          <div className="gallery-bar reveal d3"><div className="gallery-bar-fill" id="gallery-fill"></div></div>
        </div>
      </section>

      {/* ── VOICES ── */}
      <section className="relative py-20 sm:py-28 px-6 bg-[#2A060B] overflow-hidden text-center" id="voices">
        <div className="absolute inset-0 opacity-15 pointer-events-none" style={{ backgroundImage: "radial-gradient(circle at center, rgba(255,255,255,0.12) 1px, transparent 1px)", backgroundSize: "24px 24px" }}></div>
        <div className="relative max-w-[840px] mx-auto w-full flex flex-col items-center">
          <div className="text-[#C4933A] mb-8">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
            </svg>
          </div>
          
          <div className="relative w-full min-h-[160px] sm:min-h-[140px] flex items-center justify-center">
            {voicesData.map((v, i) => (
              <div 
                key={i} 
                className={cn(
                  "w-full transition-all duration-700 ease-out",
                  i === activeVoice 
                    ? "opacity-100 translate-y-0 relative block" 
                    : "opacity-0 translate-y-4 absolute inset-0 pointer-events-none hidden"
                )}
              >
                <blockquote className="font-accent italic text-[1.4rem] sm:text-[1.8rem] md:text-[2.1rem] text-[#FAF7F2]/95 leading-[1.4] max-w-[760px] mx-auto">
                  "{v.quote}"
                </blockquote>
                <p className="font-body text-[10px] sm:text-[11px] font-semibold tracking-[0.3em] uppercase text-[#FAF7F2]/50 mt-6">
                  {v.author}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2.5 mt-8">
            {voicesData.map((_, i) => (
              <button 
                key={i}
                onClick={() => setActiveVoice(i)}
                className={cn(
                  "h-2 rounded-full transition-all duration-300 cursor-pointer",
                  i === activeVoice ? "bg-[#C4933A] w-6" : "bg-[#FAF7F2]/25 hover:bg-[#FAF7F2]/50 w-2"
                )}
                aria-label={`Quote ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="final-cta" id="cta">
        <div className="gold-divider center reveal" style={{ marginBottom: "2.5rem" }}>
          <div className="line"></div><span className="diamond">✦</span><div className="line"></div>
        </div>
        <h2 className="reveal d1">Your next celebration deserves</h2>
        <span className="accent-line reveal d1">better gifts.</span>
        <p className="text-[#6A5C55] font-body text-[14px] sm:text-[15px] mb-8 max-w-[440px] mx-auto reveal d2">
          The list takes a minute. The gifts arrive already wanted.
        </p>
        <button 
          onClick={() => navigate("/auth?mode=signup")} 
          className="bg-[#2A060B] hover:bg-[#3D0C15] text-[#FAF7F2] font-body font-bold text-[12px] tracking-[0.16em] uppercase py-4 px-9 rounded-full transition-all shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] cursor-pointer inline-flex items-center gap-2 reveal d3" 
          id="cta-final"
        >
          Make My Wish
        </button>
      </section>

      {/* ── FAQ ── */}
      <section className="faq-section py-24" id="faq">
        <div className="container max-w-3xl mx-auto px-6">
          <SectionLabel text="FAQ" />
          <h2 className="text-3xl md:text-4xl font-semibold text-center mb-12">Frequently Asked Questions</h2>
          <FaqAccordion items={[
            {
              q: "What is Pickabuuu?",
              a: "Pickabuuu is India's premier free online wishlist and gift registry platform for any celebration."
            },
            {
              q: "How much does it cost to use Pickabuuu?",
              a: "Creating and sharing a wishlist is 100% free for users. You only pay for the gifts you choose to purchase."
            },
            {
              q: "Can I add gifts from any website?",
              a: "Yes, you can add products from any online e-commerce store or choose from our curated local vendor directory."
            },
            {
              q: "How do I share my wishlist with friends?",
              a: "Once created, you receive a unique, shareable link that you can instantly send via WhatsApp, Instagram, or text message."
            },
            {
              q: "Will people buy duplicate gifts?",
              a: "No, once a gift is claimed by a guest, it is marked as purchased to prevent duplicates, while keeping the surprise safe for you!"
            }
          ]} />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
