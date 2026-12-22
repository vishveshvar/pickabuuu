import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Heart, User, CheckCircle2, ChevronLeft, ChevronRight, 
  Gift, Menu, Bell, Share2, Sparkles, Calendar, 
  ChevronDown, Copy, Send, Check, X, Camera, MessageCircle, MoreHorizontal,
  Download, Music, Type, Smile, Sparkle, Image as ImageIcon, Bookmark,
  ArrowLeft, CheckCircle, ExternalLink, Flame
} from 'lucide-react';
import whiteLogoSrc from '@/assets/Colored_white.png';
import coloredLogoSrc from '@/assets/Colored.png';

type Step = 
  | 'DASHBOARD' 
  | 'CREATE_LIST' 
  | 'DASHBOARD_EVENTS' 
  | 'WISH_LIST_EMPTY' 
  | 'ADD_WISH' 
  | 'WISH_LIST_FULL' 
  | 'SHARE_MODAL_LINK' 
  | 'SHARE_MODAL_CARD' 
  | 'SHARE_CARD_SOCIAL_PICKER'
  | 'INSTA_SPLASH'
  | 'INSTA_FEED'
  | 'INSTA_STORY_EDITOR'
  | 'INSTA_STORY_VIEW'
  | 'INSTA_FEED_POSTED'
  | 'DASHBOARD_RETURN'
  | 'GIFT_SUCCESS';

// Classic Clean Apple AirPods Pro Image & Premium Lifestyle Assets
const airpodsImg = "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?q=80&w=400&auto=format&fit=crop";
const marshallImg = "https://images.unsplash.com/photo-1545454675-3531b543be5d?q=80&w=500&auto=format&fit=crop";
const kindleImg = "https://images.unsplash.com/photo-1592496431122-2349e0fbc666?q=80&w=500&auto=format&fit=crop";
const perfumeImg = "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=500&auto=format&fit=crop";

// Authentic Social Vector Icons
const WhatsAppIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884"/>
  </svg>
);

const TelegramIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M16.366 7.644L4.851 12.083c-.864.347-.858.828-.158 1.042l2.955.922 6.837-4.314c.323-.198.618-.092.378.121l-5.539 4.996-.217 3.228c.318 0 .459-.146.637-.319l1.529-1.488 3.181 2.348c.586.323 1.006.157 1.152-.544l2.082-9.813c.211-.84-.315-1.222-.969-.93Z" />
  </svg>
);

const FacebookIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M15.12 24v-9.356h3.14l.47-3.644h-3.61V8.673c0-1.054.293-1.77 1.802-1.77h1.925V3.643a25.706 25.706 0 0 0-2.805-.143c-2.775 0-4.67 1.693-4.67 4.797v2.703H8.23v3.644h3.142V24h3.748z"/>
  </svg>
);

const XIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>
  </svg>
);

const LinkedInIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z"/>
  </svg>
);

const EmailIcon = (props: any) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
  </svg>
);

// 100% Authentic Instagram Camera Glyph
const InstagramGlyph = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <rect x="2" y="2" width="20" height="20" rx="5.5" stroke="currentColor" strokeWidth="2.2" />
    <circle cx="12" cy="12" r="4.3" stroke="currentColor" strokeWidth="2.2" />
    <circle cx="17.6" cy="6.4" r="1.3" fill="currentColor" />
  </svg>
);

// Authentic Instagram Cursive Script Wordmark (Using Grand Hotel Font)
const InstagramWordmark = () => (
  <div className="flex items-center">
    <span 
      style={{ fontFamily: "'Grand Hotel', cursive, 'Brush Script MT', 'Segoe Script', sans-serif" }} 
      className="text-[20px] leading-none text-white tracking-wide font-normal select-none"
    >
      Instagram
    </span>
  </div>
);

// Official Instagram App Launch Icon (Radial Glow Gradient + Pixel-Perfect Glyph)
const OfficialInstagramAppIcon = ({ size = 56 }: { size?: number }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.25,
      background: "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285AEB 90%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      boxShadow: "0 10px 30px rgba(214, 36, 159, 0.4)"
    }}
  >
    <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="2" width="20" height="20" rx="5.5" stroke="#ffffff" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="4.3" stroke="#ffffff" strokeWidth="2.2" />
      <circle cx="17.6" cy="6.4" r="1.3" fill="#ffffff" />
    </svg>
  </div>
);

// Authentic High-Density QR Matrix SVG
const HighDensityQR = ({ color = "#2c1f1a" }: { color?: string }) => (
  <svg viewBox="0 0 130 130" className="w-full h-full fill-current" style={{ color }}>
    {/* 3 Main Corner Positioning Finders */}
    <path d="M10 10h35v35h-35zM16 16v23h23v-23zM22 22h11v11h-11z" />
    <path d="M85 10h35v35h-35zM91 16v23h23v-23zM97 22h11v11h-11z" />
    <path d="M10 85h35v35h-35zM16 91v23h23v-23zM22 97h11v11h-11z" />
    
    {/* Center Alignment Finder */}
    <path d="M88 88h22v22h-22zM92 92v14h14v-14zM96 96h6v6h-6z" />
    
    {/* Fine QR Data Matrix Pixels */}
    <path d="M50 12h5v5h-5zM60 12h8v5h-8zM72 12h6v5h-6zM50 20h10v5h-10zM66 20h6v5h-6zM76 20h5v5h-5zM50 28h6v5h-6zM62 28h12v5h-12zM50 36h8v5h-8zM64 36h6v5h-6zM74 36h7v5h-7z" />
    <path d="M12 50h5v8h-5zM22 50h8v5h-8zM35 50h6v6h-6zM46 50h12v5h-12zM62 50h6v6h-6zM74 50h10v5h-10zM88 50h6v5h-6zM100 50h8v5h-8zM114 50h5v8h-5z" />
    <path d="M12 62h8v6h-8zM24 62h5v5h-5zM34 62h7v6h-7zM46 62h6v5h-6zM56 62h12v6h-12zM72 62h8v5h-8zM86 62h8v6h-8zM100 62h6v5h-6zM112 62h7v6h-7z" />
    <path d="M12 74h6v5h-6zM22 74h10v6h-10zM36 74h6v5h-6zM48 74h10v5h-10zM62 74h6v6h-6zM74 74h8v5h-8zM88 74h6v6h-6zM100 74h10v5h-10zM115 74h5v5h-5z" />
    <path d="M50 86h6v5h-6zM62 86h8v6h-8zM74 86h6v5h-6zM50 96h10v6h-10zM66 96h6v5h-6zM76 96h5v6h-5zM50 106h6v5h-6zM62 106h12v5h-12zM50 115h8v5h-8zM64 115h6v5h-6zM75 115h6v5h-6z" />
  </svg>
);

// ── Official SocialCard Corner Scrollwork ──
const ScrollCorner = ({ deg, style }: { deg: number; style: React.CSSProperties }) => (
  <svg viewBox="0 0 72 72" fill="none" style={{ position: "absolute", width: 18, height: 18, transform: `rotate(${deg}deg)`, ...style }}>
    <g stroke="#c4816a" strokeWidth="1.2" strokeLinecap="round">
      <line x1="10" y1="10" x2="10" y2="56" strokeWidth="1.2"/>
      <line x1="10" y1="10" x2="56" y2="10" strokeWidth="1.2"/>
      <path d="M10,10 C10,22 20,26 20,22 C20,18 14,14 10,18"/>
      <path d="M10,10 C22,10 26,20 22,20 C18,20 14,14 18,10"/>
      <rect x="7" y="7" width="6" height="6" transform="rotate(45 10 10)" fill="#c4816a" stroke="none"/>
      <circle cx="10" cy="34" r="1.5" fill="#c4816a" stroke="none"/>
      <circle cx="34" cy="10" r="1.5" fill="#c4816a" stroke="none"/>
    </g>
  </svg>
);

// ── Official SocialCard Floral Side Vines ──
const FloralSide = ({ side }: { side: "left" | "right" }) => (
  <svg viewBox="0 0 80 260" fill="none" style={{ position: "absolute", [side]: -2, top: "18%", height: "60%", width: 18, opacity: 0.65, transform: side === "right" ? "scaleX(-1)" : undefined }}>
    <path d="M55,250 Q48,190 56,140 Q64,90 52,40" stroke="#b5a08a" strokeWidth="1.5" fill="none"/>
    <ellipse cx="42" cy="210" rx="13" ry="26" fill="#bec7a6" opacity="0.55" transform="rotate(-22 42 210)"/>
    <ellipse cx="64" cy="175" rx="11" ry="20" fill="#b5c09c" opacity="0.5" transform="rotate(28 64 175)"/>
    <ellipse cx="38" cy="135" rx="9" ry="18" fill="#bec7a6" opacity="0.5" transform="rotate(-18 38 135)"/>
    <ellipse cx="50" cy="88" rx="20" ry="20" fill="#f2c8c4" opacity="0.45"/>
    <ellipse cx="46" cy="84" rx="15" ry="14" fill="#edafa9" opacity="0.55"/>
    <ellipse cx="51" cy="89" rx="10" ry="10" fill="#e89e98" opacity="0.6"/>
    <ellipse cx="48" cy="185" rx="14" ry="14" fill="#f2c8c4" opacity="0.4"/>
    <circle cx="62" cy="155" r="3.5" fill="#d4a090" opacity="0.55"/>
  </svg>
);

// ── Compact Authentic Social Card Component (Original Pickabuuu Brand Logo!) ──
const AuthenticFloralCard = () => (
  <div className="relative w-full bg-[#FAF5EE] border border-[#C4816A]/70 rounded-2xl py-2.5 px-2 sm:py-1.5 sm:px-1.5 md:py-2 md:px-2 lg:py-3 lg:px-3 shadow-sm flex flex-col items-center text-center overflow-hidden shrink-0">
    {/* Inner border */}
    <div className="absolute inset-1 border border-[#C4816A]/40 rounded-xl pointer-events-none" />
    
    {/* Corner scrollwork */}
    <ScrollCorner deg={0} style={{ top: 2, left: 2 }} />
    <ScrollCorner deg={90} style={{ top: 2, right: 2 }} />
    <ScrollCorner deg={180} style={{ bottom: 2, right: 2 }} />
    <ScrollCorner deg={270} style={{ bottom: 2, left: 2 }} />

    {/* Floral sides */}
    <FloralSide side="left" />
    <FloralSide side="right" />

    {/* Header */}
    <div className="text-[5px] sm:text-[4px] md:text-[4.5px] lg:text-[5px] tracking-[0.18em] text-[#2C1F1A]/70 font-semibold uppercase mb-0.5 mt-0.5">
      YOU'RE INVITED TO GIFT
    </div>

    {/* Name & Event */}
    <h3 className="font-serif font-bold text-[10.5px] sm:text-[8.5px] md:text-[9.5px] lg:text-[11.5px] text-[#2C1F1A] leading-tight tracking-wide">
      PRIYA's
    </h3>
    <h3 className="font-serif font-bold text-[10.5px] sm:text-[8.5px] md:text-[9.5px] lg:text-[11.5px] text-[#2C1F1A] leading-tight tracking-wide mb-0.5">
      Birthday
    </h3>

    {/* Date in accent with diamonds */}
    <div className="flex items-center gap-1 text-[4.8px] sm:text-[4px] md:text-[4.5px] lg:text-[5px] tracking-[0.12em] text-[#C4816A] font-bold mb-0.5">
      <svg width="4" height="3" viewBox="0 0 12 8"><path d="M0 4 L4 0 L8 4 L4 8 Z" fill="#C4816A"/></svg>
      <span>24 OCT</span>
      <svg width="4" height="3" viewBox="0 0 12 8"><path d="M0 4 L4 0 L8 4 L4 8 Z" fill="#C4816A"/></svg>
    </div>

    {/* Thin rule + diamond */}
    <div className="flex items-center gap-1 w-[46%] mb-0.5">
      <div className="flex-1 h-[0.5px] bg-[#C4816A]/50" />
      <div className="w-0.5 h-0.5 bg-[#C4816A] rotate-45 opacity-70 shrink-0" />
      <div className="flex-1 h-[0.5px] bg-[#C4816A]/50" />
    </div>

    <div className="text-[4.2px] sm:text-[3.5px] md:text-[4px] lg:text-[4.5px] text-[#2C1F1A]/60 mb-0.5">
      Scan below to view the wishlist
    </div>

    {/* Small, Clean, Perfectly Proportioned QR Code Box */}
    <div 
      className="w-[36px] h-[36px] sm:w-[28px] sm:h-[28px] md:w-[32px] md:h-[32px] lg:w-[42px] lg:h-[42px] bg-white border-[1px] border-[#C4816A] rounded-lg p-0.5 flex items-center justify-center mb-0.5 shadow-2xs shrink-0"
    >
      <HighDensityQR color="#2C1F1A" />
    </div>

    {/* URL */}
    <div className="text-[4.5px] sm:text-[3.8px] md:text-[4.2px] lg:text-[5px] text-[#C4816A] font-bold tracking-tight">
      pickabuuu.com/w/priya-bday
    </div>

    {/* Dotted separator */}
    <div className="w-[38%] border-t border-dotted border-[#C4816A]/50 my-0.5" />

    {/* 100% Original Pickabuuu Brand Logo (No Invert / Authentic Colors!) */}
    <img src={coloredLogoSrc} alt="Pickabuuu" className="h-2.5 sm:h-2 md:h-2.5 lg:h-3 w-auto object-contain" />
  </div>
);

const Confetti = React.memo(() => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
    {[...Array(70)].map((_, i) => (
      <div
        key={i}
        className="absolute w-1.5 h-3 rounded-sm opacity-90 shadow-sm"
        style={{
          left: `${Math.random() * 100}%`,
          top: `-10%`,
          backgroundColor: ['#C4933A', '#3D0C15', '#4ADE80', '#F87171', '#60A5FA', '#FBBF24', '#A855F7', '#EC4899'][Math.floor(Math.random() * 8)],
          animation: `fall ${1.5 + Math.random()}s linear forwards`,
          animationDelay: `${Math.random() * 0.4}s`
        }}
      />
    ))}
    <style>{`
      @keyframes fall {
        0% { transform: translateY(0) rotate(0deg) scale(1); opacity: 1; }
        100% { transform: translateY(125vh) rotate(360deg) scale(0.8); opacity: 0; }
      }
    `}</style>
  </div>
));

export function HeroAppSimulator() {
  const [step, setStep] = useState<Step>('DASHBOARD');
  const [selectedOccasion, setSelectedOccasion] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [eventDate, setEventDate] = useState('');
  const [wishName, setWishName] = useState('');
  const [wishPrice, setWishPrice] = useState('');
  const [showTouch, setShowTouch] = useState(false);
  const [touchPos, setTouchPos] = useState({ top: '50%', left: '50%' });

  useEffect(() => {
    let isMounted = true;
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    
    // Smooth readable typing
    const typeText = async (text: string, setter: React.Dispatch<React.SetStateAction<string>>) => {
      setter('');
      let current = '';
      for (const char of text) {
        if (!isMounted) return;
        current += char;
        setter(current);
        await sleep(90);
      }
      await sleep(350);
    };

    // Smooth click pointer with accurate target coordinates
    const click = async (top: string, left: string) => {
      if (!isMounted) return;
      setTouchPos({ top, left });
      setShowTouch(true);
      await sleep(320);
      setShowTouch(false);
      await sleep(200);
    };

    const runSequence = async () => {
      while (isMounted) {
        // 1. Initial Empty Dashboard
        setStep('DASHBOARD');
        setSelectedOccasion('');
        setShowDropdown(false);
        setEventDate('');
        setWishName('');
        setWishPrice('');
        await sleep(2400);
        await click('89%', '88%'); // 1. Floating '+' Button (Dead-center)
        if (!isMounted) break;

        // 2. New Wishlist Creation Screen
        setStep('CREATE_LIST');
        await sleep(900);
        await click('28%', '50%'); // 2. "Choose an occasion" input pill (Dead-center)
        if (!isMounted) break;

        // Open Dropdown
        setShowDropdown(true);
        await sleep(900);
        await click('56%', '50%'); // 3. "🎂 Birthday" 3rd option in dropdown (Dead-center)
        if (!isMounted) break;

        setSelectedOccasion('Birthday 🎂');
        setShowDropdown(false);
        await sleep(600);

        // Type Event Date
        await click('42%', '50%'); // 4. "DD/MM/YYYY" Date Input box (Dead-center)
        await typeText("24/10/2026", setEventDate);
        await sleep(500);

        // Click "CREATE LIST" button
        await click('54%', '50%'); // 5. "Create List" button (Dead-center)
        if (!isMounted) break;

        // 3. Pickabuuu Dashboard with Newly Created Birthday Wishlist
        setStep('DASHBOARD_EVENTS');
        await sleep(2500);
        await click('56%', '50%'); // 6. "My Birthday" Card (Dead-center)
        if (!isMounted) break;

        // 4. Inside Birthday Wishlist (Authentic Pickabuuu Empty state)
        setStep('WISH_LIST_EMPTY');
        await sleep(2000);
        await click('57%', '50%'); // 7. "Add First Gift" Pill Button (Dead-center)
        if (!isMounted) break;

        // 5. Add Wish Screen
        setStep('ADD_WISH');
        await sleep(800);
        await typeText("AirPods Pro 2", setWishName);
        await typeText("24,900", setWishPrice);
        await sleep(400);
        await click('61%', '50%'); // 8. "Add to Wishlist" Button (Dead-center)
        if (!isMounted) break;

        // 6. Wishlist with 4 Unique Premium Gifts
        setStep('WISH_LIST_FULL');
        await sleep(2400);
        await click('19%', '85%'); // 9. "Share" Button in Header (Dead-center)
        if (!isMounted) break;

        // 7A. Share Modal: Link & QR Tab
        setStep('SHARE_MODAL_LINK');
        await sleep(2200);
        await click('27.5%', '73%'); // 10. "Social card" Tab in Switcher (Dead-center)
        if (!isMounted) break;

        // 7B. Share Modal: Social Card Tab
        setStep('SHARE_MODAL_CARD');
        await sleep(2400);
        await click('80%', '28%'); // 11. "Share Image" Button at bottom (Dead-center)
        if (!isMounted) break;

        // 7C. Social Picker Sheet Opens -> Taps Instagram!
        setStep('SHARE_CARD_SOCIAL_PICKER');
        await sleep(1500);
        await click('93.5%', '32%'); // 12. Instagram Icon in Drawer (Dead-center)
        if (!isMounted) break;

        // 8A. Authentic Official Instagram Splash Screen
        setStep('INSTA_SPLASH');
        await sleep(1500);
        if (!isMounted) break;

        // 8B. Authentic Instagram Feed & Top Stories Bar
        setStep('INSTA_FEED');
        await sleep(2000);
        await click('22.5%', '12%'); // 13. "Your story" Circle in Top Tray (Dead-center)
        if (!isMounted) break;

        // 8C. Instagram Story Editor
        setStep('INSTA_STORY_EDITOR');
        await sleep(2600);
        await click('94%', '28%'); // 14. "Your Story" Button at bottom (Dead-center)
        if (!isMounted) break;

        // 8D. Live Story View Player
        setStep('INSTA_STORY_VIEW');
        await sleep(2400);
        if (!isMounted) break;

        // 8E. Back to Instagram Home Feed with Rainbow Story Ring Active
        setStep('INSTA_FEED_POSTED');
        await sleep(1800);
        if (!isMounted) break;

        // 8F. Return to Pickabuuu Dashboard
        setStep('DASHBOARD_RETURN');
        await sleep(1100);
        if (!isMounted) break;

        // 9. Grand Finale: Celebration Modal
        setStep('GIFT_SUCCESS');
        await sleep(3800);
        await click('81%', '50%'); // 15. "View in Dashboard" Button (Dead-center)
        if (!isMounted) break;
      }
    };

    runSequence();
    return () => { isMounted = false; };
  }, []);

  const isInsta = 
    step === 'INSTA_SPLASH' || 
    step === 'INSTA_FEED' || 
    step === 'INSTA_STORY_EDITOR' || 
    step === 'INSTA_STORY_VIEW' || 
    step === 'INSTA_FEED_POSTED';

  const isShareModal = 
    step === 'SHARE_MODAL_LINK' || 
    step === 'SHARE_MODAL_CARD' || 
    step === 'SHARE_CARD_SOCIAL_PICKER';

  return (
    <div className="relative w-full h-full bg-[#FAF7F2] text-[#3D0C15] font-body text-[8px] lg:text-[9px] text-left overflow-hidden select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      
      {/* Pickabuuu Header (Visible on Pickabuuu screens) */}
      {!isInsta && (
        <div className="h-12 sm:h-12 md:h-13 lg:h-14 w-full bg-[#3D0C15] shrink-0 flex items-end sm:items-center justify-between px-3.5 pb-2 sm:pt-5 sm:pb-1 md:pt-5.5 lg:pt-6.5 shadow-sm z-30 relative">
          <Menu className="w-3 h-3 sm:w-2.5 sm:h-2.5 md:w-2.5 md:h-2.5 lg:w-3 lg:h-3 text-white/80 shrink-0 cursor-pointer" />
          <img src={whiteLogoSrc} alt="Pickabuuu" className="h-3 sm:h-2.5 md:h-2.5 lg:h-3.5 object-contain" />
          <Bell className="w-3 h-3 sm:w-2.5 sm:h-2.5 md:w-2.5 md:h-2.5 lg:w-3 lg:h-3 text-white/80 shrink-0 cursor-pointer" />
        </div>
      )}

      {/* Main Body Viewport */}
      <div className={`relative flex-1 ${isInsta ? 'h-full' : 'h-[calc(100%-76px)] sm:h-[calc(100%-80px)] lg:h-[calc(100%-88px)]'} w-full transition-all duration-300 overflow-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden`}>
        
        {/* ── STEP 1: INITIAL EMPTY DASHBOARD ── */}
        {step === 'DASHBOARD' && (
          <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-2 duration-500 overflow-hidden">
            {/* Pickabuuu Gradient Ink Header */}
            <div className="m-2.5 sm:m-2 md:m-2.5 lg:m-3 p-2.5 sm:p-2 md:p-2.5 lg:p-3 rounded-2xl bg-gradient-to-br from-[#3D0C15] via-[#2F0810] to-[#1F040A] text-white shadow-md relative overflow-hidden shrink-0 border border-white/10">
               <div className="flex items-center gap-2 md:gap-2.5 lg:gap-3">
                 <div className="w-7.5 h-7.5 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-9 lg:h-9 aspect-square rounded-full sm:rounded-xl shrink-0 bg-white/15 border border-white/20 flex items-center justify-center font-display text-xs md:text-sm font-bold text-[#F5E6CC] shadow-inner">P</div>
                 <div>
                   <h2 className="font-display text-[9.5px] sm:text-[8.5px] md:text-[9.5px] lg:text-[11px] font-bold">Hi, Priya!</h2>
                   <p className="text-[6px] sm:text-[5.5px] md:text-[6.5px] lg:text-[7.5px] text-white/70">Pick the moment, add wishes.</p>
                 </div>
               </div>
               <div className="flex justify-between mt-2 sm:mt-1.5 md:mt-2 lg:mt-3 pt-2 sm:pt-1.5 md:pt-2 lg:pt-2.5 border-t border-white/10">
                 <div className="text-center"><p className="text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px] font-bold text-white">0</p><p className="text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-white/60 uppercase tracking-wider">Views</p></div>
                 <div className="text-center"><p className="text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px] font-bold text-white">0</p><p className="text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-white/60 uppercase tracking-wider">Gifts</p></div>
                 <div className="text-center"><p className="text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px] font-bold text-white">0</p><p className="text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-white/60 uppercase tracking-wider">Value</p></div>
               </div>
            </div>

            {/* Empty State */}
            <div className="px-2.5 md:px-3 lg:px-3 pb-1 lg:pb-2 shrink-0">
              <div className="flex items-center justify-between mb-1.5 sm:mb-1 md:mb-1.5 lg:mb-2">
                <h3 className="font-bold text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px]">My Wishlists</h3>
                <span className="text-[6px] sm:text-[5.5px] md:text-[6.5px] lg:text-[7.5px] text-[#3D0C15] font-bold">Create</span>
              </div>
              <div className="bg-white py-3.5 px-3 sm:p-2.5 md:p-3 lg:p-3.5 rounded-2xl shadow-sm border border-black/5 text-center flex flex-col items-center justify-center gap-1 shrink-0">
                <div className="w-7.5 h-7.5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 rounded-full bg-[#FAF7F2] text-[#3D0C15] flex items-center justify-center mb-0.5 shadow-2xs border border-black/5">
                  <Gift className="w-3.5 h-3.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 text-[#3D0C15]" />
                </div>
                <div>
                  <p className="font-bold text-[8.5px] sm:text-[7.5px] md:text-[8px] lg:text-[9.5px]">No active lists</p>
                  <p className="text-[6px] sm:text-[5.5px] md:text-[6.5px] lg:text-[7.5px] opacity-70 leading-tight">Create your first wishlist for<br/>your next celebration!</p>
                </div>
              </div>
            </div>
            
            <div className="absolute bottom-3 right-3 sm:bottom-2.5 sm:right-2.5 lg:bottom-3 lg:right-3 w-8 h-8 sm:w-7 sm:h-7 lg:w-8 lg:h-8 bg-[#3D0C15] rounded-full shadow-lg flex items-center justify-center text-white ring-2 lg:ring-4 ring-white/50 animate-pulse">
              <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" />
            </div>
          </div>
        )}

        {/* ── STEP 2: CREATE LIST ── */}
        {step === 'CREATE_LIST' && (
          <div className="p-3 sm:p-2.5 lg:p-3.5 flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-500 relative">
            <div className="flex items-center gap-2 mb-2 lg:mb-3">
              <ChevronLeft size={15} className="text-[#3D0C15]" />
              <span className="font-bold text-[10.5px] sm:text-[9.5px] lg:text-[11px]">New Wishlist</span>
            </div>

            <div className="space-y-2.5 sm:space-y-2 lg:space-y-2.5 flex-1 relative">
              {/* Occasion Dropdown Field */}
              <div className="relative">
                <label className="text-[8px] sm:text-[7.5px] lg:text-[8.5px] font-bold opacity-80 mb-0.5 block">Select Occasion</label>
                <div className="w-full bg-white border border-black/15 rounded-xl p-2.5 sm:p-2 flex items-center justify-between shadow-2xs cursor-pointer">
                  <span className={`text-[8px] sm:text-[7.5px] lg:text-[8.5px] ${selectedOccasion ? 'text-[#3D0C15] font-bold' : 'text-neutral-400 font-medium'}`}>
                    {selectedOccasion || 'Choose an occasion'}
                  </span>
                  <ChevronDown size={12} className="text-[#3D0C15]/60" />
                </div>

                {/* Dropdown Options List */}
                {showDropdown && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-black/10 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="p-1 space-y-0.5 text-[7.5px] sm:text-[7px] md:text-[7.5px]">
                      <div className="p-1.5 rounded-lg hover:bg-black/5 text-[#3D0C15]/80">💍 Wedding</div>
                      <div className="p-1.5 rounded-lg hover:bg-black/5 text-[#3D0C15]/80">❤️ Anniversary</div>
                      <div className="p-1.5 rounded-lg hover:bg-black/5 text-[#3D0C15]/80">🎂 Birthday</div>
                      <div className="p-1.5 rounded-lg hover:bg-black/5 text-[#3D0C15]/80">👶 Baby Shower</div>
                      <div className="p-1.5 rounded-lg hover:bg-black/5 text-[#3D0C15]/80">🏡 Housewarming</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Single Event Date Field */}
              <div>
                <label className="text-[8px] sm:text-[7.5px] lg:text-[8.5px] font-bold opacity-80 mb-0.5 block">Event Date</label>
                <div className="w-full bg-white border border-black/15 rounded-xl p-2.5 sm:p-2 flex items-center justify-between shadow-2xs">
                  <span className={`text-[8px] sm:text-[7.5px] lg:text-[8.5px] font-medium ${eventDate ? 'text-[#3D0C15] font-bold' : 'text-neutral-400'}`}>
                    {eventDate || 'DD/MM/YYYY'}
                  </span>
                  <Calendar size={12} className="text-[#3D0C15]/60" />
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <div className="w-full py-2.5 sm:py-2 rounded-xl bg-[#3D0C15] text-[#FAF7F2] font-bold tracking-wider text-[8.5px] sm:text-[8px] lg:text-[9px] uppercase flex items-center justify-center shadow-md">
                  Create List
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 3 & STEP 8F: AUTHENTIC PICKABUUU DASHBOARD ── */}
        {(step === 'DASHBOARD_EVENTS' || step === 'DASHBOARD_RETURN' || step === 'GIFT_SUCCESS') && (
          <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-2 duration-500 overflow-hidden relative">
            {/* Pickabuuu Gradient Ink Header with Realistic Stats */}
            <div className="m-2.5 sm:m-2 md:m-2.5 lg:m-3 p-2.5 sm:p-2 md:p-2.5 lg:p-3 rounded-2xl bg-gradient-to-br from-[#3D0C15] via-[#2F0810] to-[#1F040A] text-white shadow-md relative overflow-hidden shrink-0 border border-white/10">
               <div className="flex items-center gap-2 md:gap-2.5 lg:gap-3">
                 <div className="w-7.5 h-7.5 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-9 lg:h-9 aspect-square rounded-full sm:rounded-xl shrink-0 bg-white/15 border border-white/20 flex items-center justify-center font-display text-xs md:text-sm font-bold text-[#F5E6CC] shadow-inner">P</div>
                 <div>
                   <h2 className="font-display text-[9.5px] sm:text-[8.5px] md:text-[9.5px] lg:text-[11px] font-bold">Hi, Priya!</h2>
                   <p className="text-[6px] sm:text-[5.5px] md:text-[6.5px] lg:text-[7.5px] text-white/70">1 active celebration</p>
                 </div>
               </div>
               <div className="flex justify-between mt-2 sm:mt-1.5 md:mt-2 lg:mt-3 pt-2 sm:pt-1.5 md:pt-2 lg:pt-2.5 border-t border-white/10">
                 <div className="text-center"><p className="text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px] font-bold text-white">1</p><p className="text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-white/60 uppercase tracking-wider">Wishlist</p></div>
                 <div className="text-center"><p className="text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px] font-bold text-white">{step === 'DASHBOARD_EVENTS' ? '0' : '4'}</p><p className="text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-white/60 uppercase tracking-wider">Wishes</p></div>
                 <div className="text-center"><p className="text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px] font-bold text-white">{step === 'DASHBOARD_EVENTS' ? '0' : '₹24,900'}</p><p className="text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-white/60 uppercase tracking-wider">Value</p></div>
               </div>
            </div>

            {/* Dashboard Tabs (Single Line Guaranteed with whitespace-nowrap) */}
            <div className="px-3 sm:px-1.5 md:px-2 lg:px-3.5 my-1.5 sm:my-1 lg:my-1.5 flex items-center gap-1.5 sm:gap-1 md:gap-1 lg:gap-1.5 shrink-0 overflow-hidden">
              <div className="bg-[#3D0C15] text-[#FAF7F2] text-[6.5px] sm:text-[5px] md:text-[5.5px] lg:text-[7px] font-bold px-2.5 py-1 sm:px-1.5 sm:py-0.5 md:px-2 lg:px-2.5 rounded-full shadow-xs flex items-center justify-center leading-none whitespace-nowrap">
                Active (1)
              </div>
              <div className="text-black/50 text-[6.5px] sm:text-[5px] md:text-[5.5px] lg:text-[7px] font-medium px-1.5 py-0.5 sm:px-1 sm:py-0.5 md:px-1.2 leading-none flex items-center justify-center whitespace-nowrap">
                Past (0)
              </div>
              <div className="text-black/50 text-[6.5px] sm:text-[5px] md:text-[5.5px] lg:text-[7px] font-medium px-1.5 py-0.5 sm:px-1 sm:py-0.5 md:px-1.2 leading-none flex items-center justify-center whitespace-nowrap">
                Commitments
              </div>
            </div>

            {/* Section Header */}
            <div className="px-3 sm:px-2.5 md:px-3 lg:px-3.5 py-1 sm:py-0.5 lg:py-1 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-[8.5px] sm:text-[7.5px] md:text-[8.5px] lg:text-[10px] text-[#3D0C15]">My Wishlists</h3>
              <span className="text-[6px] sm:text-[5.5px] md:text-[6.5px] lg:text-[7.5px] text-[#3D0C15] font-bold">+ New List</span>
            </div>

            {/* The Created Wishlist Card (ACTIVE BADGE FULLY INSIDE CARD) */}
            <div className="px-3 sm:px-2.5 md:px-3 lg:px-3.5 pb-2 sm:pb-1.5 lg:pb-2 flex-1 overflow-hidden">
              <div className="bg-white p-2.5 sm:p-1.5 md:p-2 lg:p-2.5 rounded-2xl shadow-sm border border-black/8 hover:border-black/15 flex flex-col gap-2 sm:gap-1.5 md:gap-2 cursor-pointer transition-all">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-2 sm:gap-1.5 md:gap-2 min-w-0 flex-1">
                    <div className="w-6 h-6 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-7 lg:h-7 rounded-lg bg-[#FAF7F2] border border-black/5 text-[#3D0C15] flex items-center justify-center font-bold text-[10px] sm:text-[8.5px] md:text-[9px] lg:text-[11px] shadow-2xs shrink-0">🎂</div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold text-[8px] sm:text-[7px] md:text-[7.8px] lg:text-[8.5px] text-[#3D0C15] leading-tight truncate">My Birthday</p>
                      <div className="flex items-center gap-1 sm:gap-0.5 md:gap-1 mt-0.5 text-[5.8px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-black/60 leading-none">
                        <Calendar size={7} className="text-[#3D0C15]/60 shrink-0" />
                        <span className="leading-none whitespace-nowrap">24 Oct 2026</span>
                      </div>
                    </div>
                  </div>
                  <span className="bg-emerald-50 text-emerald-700 font-bold text-[5px] sm:text-[4.5px] md:text-[5px] lg:text-[6px] px-2 py-0.5 sm:px-1.5 sm:py-0.5 rounded-full uppercase tracking-wider border border-emerald-200 shrink-0">
                    ACTIVE
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-black/5 h-1.5 sm:h-1 md:h-1.2 lg:h-1.5 rounded-full overflow-hidden">
                  <div className="bg-[#3D0C15] h-full rounded-full" style={{ width: step === 'DASHBOARD_EVENTS' ? '0%' : '25%' }} />
                </div>

                <div className="flex items-center justify-between text-[5.8px] sm:text-[5px] md:text-[5.5px] lg:text-[6px] text-black/50">
                  <span>{step === 'DASHBOARD_EVENTS' ? '0 gifts added' : '1 of 4 gifts claimed'}</span>
                  <span className="text-[#3D0C15] font-bold flex items-center gap-0.5">View Wishlist <ChevronRight size={8} /></span>
                </div>
              </div>
            </div>

            {/* Floating Action Button */}
            <div className="absolute bottom-3 right-3 sm:bottom-2.5 sm:right-2.5 lg:bottom-3 lg:right-3 w-8 h-8 sm:w-7 sm:h-7 lg:w-8 lg:h-8 bg-[#3D0C15] rounded-full shadow-lg flex items-center justify-center text-white ring-2 lg:ring-4 ring-white/50">
              <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" />
            </div>

            {/* ── STEP 9: AUTHENTIC PICKABUUU CELEBRATION MODAL ── */}
            {step === 'GIFT_SUCCESS' && (
              <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-2 sm:p-1.5 md:p-2 lg:p-2.5 z-50 animate-in fade-in zoom-in-95 duration-400 select-none">
                <Confetti />
                
                {/* Luxury Clean Card (Noticeably Taller & Elegant Layout) */}
                <div className="w-full bg-[#FAF7F2] rounded-2xl md:rounded-3xl py-3 px-2.5 sm:py-2 sm:px-2 md:py-2.5 md:px-2.5 lg:py-4 lg:px-3.5 shadow-xl border border-black/15 flex flex-col items-center text-center relative z-30 overflow-hidden">
                  
                  {/* Glowing Emerald Check Icon */}
                  <div className="w-8 h-8 sm:w-7 sm:h-7 md:w-8 md:h-8 lg:w-11 lg:h-11 aspect-square rounded-full bg-emerald-500 text-white flex items-center justify-center mb-1.5 sm:mb-1 md:mb-1.5 lg:mb-2 shadow-md ring-2 ring-white/60 animate-bounce shrink-0">
                    <CheckCircle2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 md:w-4 md:h-4 lg:w-6 lg:h-6" strokeWidth={2.5} />
                  </div>

                  <h2 className="font-display font-bold text-[10.5px] sm:text-[9.5px] md:text-[10.5px] lg:text-[13.5px] text-[#3D0C15] mb-0.5 leading-tight">
                    Gift Received! 🎉
                  </h2>
                  
                  <p className="text-[5.5px] sm:text-[4.8px] md:text-[5.5px] lg:text-[6.5px] text-[#3D0C15]/75 mb-2 sm:mb-1.5 md:mb-2 lg:mb-2.5 leading-tight max-w-[190px]">
                    Sneha V. clicked your Instagram Story sticker and reserved this gift for you!
                  </p>

                  {/* Expanded Product Card (Tall & Balanced Proportions) */}
                  <div className="w-full bg-white rounded-xl md:rounded-2xl py-1.5 pl-1.5 pr-2 sm:py-1 sm:pl-1 sm:pr-1.5 md:py-1.5 md:pl-1.5 md:pr-2 lg:py-2 lg:pl-2.5 lg:pr-3 border border-black/8 shadow-xs flex items-center gap-2 mb-2 sm:mb-1.5 md:mb-2 lg:mb-3 text-left">
                    <img src={airpodsImg} alt="AirPods" className="w-[32px] h-[32px] sm:w-[28px] sm:h-[28px] md:w-[32px] md:h-[32px] lg:w-[40px] lg:h-[40px] aspect-square rounded-lg object-cover shrink-0 border border-black/5" />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-[8px] sm:text-[7px] md:text-[7.5px] lg:text-[9px] text-[#1A1A1A] whitespace-nowrap truncate">AirPods Pro 2</p>
                      <p className="text-[7px] sm:text-[6px] md:text-[6.5px] lg:text-[8px] text-[#1A1A1A] font-bold mt-0.5">₹24,900</p>
                      <p className="text-[5.5px] sm:text-[4.8px] md:text-[5.2px] lg:text-[6px] text-black/60 mt-0.5 whitespace-nowrap">Gifted by <span className="font-bold text-[#3D0C15]">Sneha V.</span> 🎁</p>
                    </div>
                  </div>

                  {/* Primary Burgundy Action Button */}
                  <div className="w-full py-1.5 sm:py-1 md:py-1.5 lg:py-2 rounded-full bg-[#3D0C15] text-[#FAF7F2] font-bold tracking-wider text-[6.5px] sm:text-[5.8px] md:text-[6.5px] lg:text-[7.5px] uppercase flex items-center justify-center gap-1 shadow-md hover:bg-[#2F0810] transition-all cursor-pointer">
                     <span>View in Dashboard</span>
                     <ChevronRight size={8} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── STEP 4A: AUTHENTIC PICKABUUU WISHLIST EMPTY PAGE ── */}
        {step === 'WISH_LIST_EMPTY' && (
          <div className="flex flex-col h-full bg-[#FAF7F2] animate-in fade-in duration-300 overflow-hidden relative">
            
            {/* Authentic Pickabuuu Hero Section with Share Button Vertically Aligned to Priya Sharma's Row */}
            <div className="p-2.5 sm:p-1.5 md:p-2 lg:p-3 bg-gradient-to-b from-[#FAF7F2] to-white border-b border-black/5 shrink-0">
              <div className="flex items-center justify-between mb-1 sm:mb-1 md:mb-1.5">
                <div className="flex items-center gap-1.5 md:gap-2">
                  <div className="relative shrink-0">
                    <div className="w-7.5 h-7.5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-9 lg:h-9 aspect-square rounded-xl bg-gradient-to-br from-[#3D0C15] to-[#1F040A] text-[#F5E6CC] flex items-center justify-center font-display text-xs md:text-sm font-bold shadow-md border border-white/20 shrink-0">
                      P
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 rounded-full bg-white border border-black/10 shadow-2xs flex items-center justify-center text-[5px] sm:text-[6px] md:text-[7px] shrink-0">
                      🎂
                    </div>
                  </div>
                  <div>
                    <p className="font-bold text-[8px] sm:text-[7px] md:text-[7.5px] lg:text-[8.5px] text-[#3D0C15]">Priya Sharma</p>
                    <p className="text-[5px] sm:text-[4.5px] md:text-[5px] lg:text-[5.5px] uppercase tracking-widest text-black/50 font-bold">BIRTHDAY WISHLIST</p>
                  </div>
                </div>

                {/* Share Button */}
                <button className="inline-flex items-center justify-center gap-1 px-2.5 py-1 sm:px-2 sm:py-0.5 md:px-2.5 md:py-1 lg:px-3 lg:py-1.5 rounded-full bg-[#3D0C15] text-[#FAF7F2] font-bold text-[6.2px] sm:text-[5.8px] md:text-[6.5px] lg:text-[7px] shadow-xs shrink-0 hover:bg-[#2F0810] transition-colors">
                  <Share2 size={7} className="text-[#FAF7F2] shrink-0" />
                  <span className="whitespace-nowrap leading-none">Share</span>
                </button>
              </div>

              <h1 className="font-display font-bold text-[10.5px] sm:text-[9.5px] md:text-[10.5px] lg:text-[12px] text-[#3D0C15] leading-tight mb-0.5">
                My Birthday 🎂
              </h1>

              {/* Event Date Badge */}
              <div className="inline-flex items-center gap-1 text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-[#3D0C15]/70 bg-white px-2.5 py-0.5 sm:px-2 sm:py-0.5 rounded-full border border-black/10 shadow-2xs">
                <Calendar size={6.5} className="text-[#3D0C15]/70 shrink-0" />
                <span className="whitespace-nowrap leading-none font-medium">24 October 2026</span>
              </div>
            </div>

            {/* Real Pickabuuu Empty State Card (Clean Solid Border Matching 1st Img) */}
            <div className="p-3 sm:p-2.5 md:p-3 pt-2 sm:pt-1.5 md:pt-2 flex-1 flex flex-col justify-start">
              <div className="w-full bg-white py-4 px-3 sm:p-2.5 md:p-3 lg:p-3.5 rounded-2xl shadow-sm border border-black/5 flex flex-col items-center justify-center text-center">
                <div className="w-7.5 h-7.5 sm:w-6 sm:h-6 md:w-6.5 md:h-6.5 lg:w-8 lg:h-8 rounded-full bg-[#FAF7F2] text-[#3D0C15] flex items-center justify-center mb-1 sm:mb-0.5 md:mb-1 shadow-2xs border border-black/5">
                  <Gift className="w-3.5 h-3.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 text-[#3D0C15]" />
                </div>
                <p className="font-display font-bold text-[8.5px] sm:text-[7.5px] md:text-[8px] lg:text-[9.5px] text-[#3D0C15]">No gifts added yet</p>
                <p className="text-[6px] sm:text-[5.5px] md:text-[6px] lg:text-[7.5px] text-black/60 mt-0.5 max-w-[170px] leading-tight">
                  Add gifts from Amazon, Flipkart, Apple, or paste any product link!
                </p>
                <div className="mt-2.5 sm:mt-1.5 md:mt-2 px-3 py-1 sm:px-2.5 sm:py-0.5 md:px-3 md:py-1 rounded-full bg-[#3D0C15] text-[#FAF7F2] font-bold text-[6px] sm:text-[5.5px] md:text-[6px] lg:text-[6.5px] flex items-center gap-1 shadow-sm">
                  <Plus size={7} />
                  <span>Add First Gift</span>
                </div>
              </div>
            </div>

            {/* Floating Add Gift Action Button */}
            <div className="absolute bottom-3 right-3 sm:bottom-2.5 sm:right-2.5 lg:bottom-3 lg:right-3 w-8 h-8 sm:w-7 sm:h-7 lg:w-8 lg:h-8 bg-[#3D0C15] rounded-full shadow-lg flex items-center justify-center text-white ring-2 lg:ring-4 ring-white/50 cursor-pointer">
              <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" />
            </div>
          </div>
        )}

        {/* ── STEP 4B: ADD WISH SCREEN (CLASSIC CLEAN AIRPODS IMAGE) ── */}
        {step === 'ADD_WISH' && (
          <div className="p-3 sm:p-2.5 lg:p-3 flex flex-col h-full bg-[#FAF7F2] animate-in fade-in slide-in-from-bottom-8 duration-500">
             <div className="flex items-center justify-between mb-1.5">
               <span className="font-bold text-[10px] sm:text-[9px] lg:text-[10.5px] text-[#3D0C15]">Add New Gift</span>
             </div>

             {/* Upload Box */}
             <div className="w-full h-16 sm:h-14 lg:h-16 bg-white rounded-xl border border-black/15 flex flex-col items-center justify-center mb-2 relative overflow-hidden shrink-0 shadow-2xs">
               {wishName ? (
                 <img src={airpodsImg} alt="AirPods" className="w-full h-full object-cover animate-in fade-in zoom-in-95 duration-300" />
               ) : (
                 <div className="flex flex-col items-center text-[#3D0C15]/70">
                   <Sparkles size={14} className="mb-0.5 text-[#3D0C15]" />
                   <span className="text-[7px] sm:text-[6.5px] lg:text-[7.5px] font-bold text-neutral-500">Paste URL or Auto-Fetch</span>
                 </div>
               )}
             </div>

             <div className="space-y-2 sm:space-y-1.5 lg:space-y-2">
               <div>
                 <label className="text-[7.5px] sm:text-[7px] lg:text-[8px] font-bold text-[#3D0C15]/80 mb-0.5 block">Gift Name</label>
                 <div className="w-full bg-white border border-black/15 rounded-lg p-2 sm:p-1.5 text-[8px] sm:text-[7.5px] lg:text-[8.5px] font-medium text-[#3D0C15] shadow-2xs">
                   {wishName ? (
                     <span className="font-bold text-[#3D0C15]">{wishName}</span>
                   ) : (
                     <span className="text-neutral-400">e.g. AirPods Pro 2</span>
                   )}
                 </div>
               </div>
               
               {/* Estimated Price Input */}
               <div>
                 <label className="text-[7.5px] sm:text-[7px] lg:text-[8px] font-bold text-[#3D0C15]/80 mb-0.5 block">Estimated Price (₹)</label>
                 <div className="w-full bg-white border border-black/15 rounded-lg p-2 sm:p-1.5 text-[8px] sm:text-[7.5px] lg:text-[8.5px] shadow-2xs">
                   {wishPrice ? (
                     <span className="font-bold text-[#1A1A1A]">₹{wishPrice}</span>
                   ) : (
                     <span className="text-neutral-400">e.g. 24,900</span>
                   )}
                 </div>
               </div>

               <div className="pt-1.5">
                 <div className="w-full py-2.5 sm:py-2 rounded-xl bg-[#3D0C15] text-[#FAF7F2] font-bold tracking-wider text-[8px] sm:text-[7.5px] lg:text-[8.5px] uppercase flex items-center justify-center shadow-sm">
                   Add to Wishlist
                 </div>
               </div>
             </div>
          </div>
        )}

        {/* ── STEP 5: AUTHENTIC PICKABUUU WISHLIST WITH 4 GIFTS ── */}
        {(step === 'WISH_LIST_FULL' || isShareModal) && (
          <div className="flex flex-col h-full bg-[#FAF7F2] animate-in fade-in duration-300 overflow-hidden relative">
            
            {/* Authentic Pickabuuu Wishlist Header */}
            <div className="p-2.5 sm:p-1.5 md:p-2 lg:p-3 bg-gradient-to-b from-[#FAF7F2] to-white border-b border-black/5 shrink-0">
              <div className="flex items-center justify-between mb-1 sm:mb-1 md:mb-1.5">
                <div className="flex items-center gap-1.5 md:gap-2">
                  <div className="relative shrink-0">
                    <div className="w-7.5 h-7.5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-9 lg:h-9 aspect-square rounded-xl bg-gradient-to-br from-[#3D0C15] to-[#1F040A] text-[#F5E6CC] flex items-center justify-center font-display text-xs md:text-sm font-bold shadow-md border border-white/20 shrink-0">
                      P
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 rounded-full bg-white border border-black/10 shadow-2xs flex items-center justify-center text-[5px] sm:text-[6px] md:text-[7px] shrink-0">
                      🎂
                    </div>
                  </div>
                  <div>
                    <p className="font-bold text-[8px] sm:text-[7px] md:text-[7.5px] lg:text-[8.5px] text-[#3D0C15]">Priya Sharma</p>
                    <p className="text-[5px] sm:text-[4.5px] md:text-[5px] lg:text-[5.5px] uppercase tracking-widest text-black/50 font-bold">BIRTHDAY WISHLIST</p>
                  </div>
                </div>

                {/* Share Button */}
                <button className="inline-flex items-center justify-center gap-1 px-2.5 py-1 sm:px-2 sm:py-0.5 md:px-2.5 md:py-1 lg:px-3 lg:py-1.5 rounded-full bg-[#3D0C15] text-[#FAF7F2] font-bold text-[6.2px] sm:text-[5.8px] md:text-[6.5px] lg:text-[7px] shadow-xs shrink-0 hover:bg-[#2F0810] transition-colors">
                  <Share2 size={7} className="text-[#FAF7F2] shrink-0" />
                  <span className="whitespace-nowrap leading-none">Share</span>
                </button>
              </div>

              <h1 className="font-display font-bold text-[10.5px] sm:text-[9.5px] md:text-[10.5px] lg:text-[12px] text-[#3D0C15] leading-tight mb-0.5">
                My Birthday 🎂
              </h1>

              {/* Event Date Badge */}
              <div className="inline-flex items-center gap-1 text-[5.5px] sm:text-[5px] md:text-[5.5px] lg:text-[6.5px] text-[#3D0C15]/70 bg-white px-2.5 py-0.5 sm:px-2 sm:py-0.5 rounded-full border border-black/10 shadow-2xs">
                <Calendar size={6.5} className="text-[#3D0C15]/70 shrink-0" />
                <span className="whitespace-nowrap leading-none font-medium">24 October 2026</span>
              </div>
            </div>

            {/* 4 Unique Premium Trendy Gifts (All 4 Fully Visible with generous height on mobile!) */}
            <div className="flex-1 p-2 sm:p-1.5 md:p-1.5 lg:p-2.5 space-y-1.5 sm:space-y-1 overflow-hidden">
              {/* Gift 1: AirPods Pro 2 */}
              <div className="bg-white rounded-xl shadow-2xs border border-black/8 p-1.5 sm:p-1 flex items-center gap-2 md:gap-2">
                <img src={airpodsImg} alt="AirPods" className="w-[30px] h-[30px] sm:w-[26px] sm:h-[26px] md:w-[28px] md:h-[28px] lg:w-9 lg:h-9 rounded-lg object-cover shrink-0 border border-black/5" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[7.5px] sm:text-[6.8px] md:text-[7.2px] lg:text-[8.5px] text-[#1A1A1A] truncate">AirPods Pro 2</p>
                  <p className="text-[6.5px] sm:text-[5.8px] md:text-[6.2px] lg:text-[7.5px] text-[#1A1A1A] font-bold">₹24,900</p>
                </div>
              </div>

              {/* Gift 2: Marshall Emberton II Speaker */}
              <div className="bg-white rounded-xl shadow-2xs border border-black/8 p-1.5 sm:p-1 flex items-center gap-2 md:gap-2">
                <img src={marshallImg} alt="Marshall Speaker" className="w-[30px] h-[30px] sm:w-[26px] sm:h-[26px] md:w-[28px] md:h-[28px] lg:w-9 lg:h-9 rounded-lg object-cover shrink-0 border border-black/5" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[7.5px] sm:text-[6.8px] md:text-[7.2px] lg:text-[8.5px] text-[#1A1A1A] truncate">Marshall Emberton II Speaker</p>
                  <p className="text-[6.5px] sm:text-[5.8px] md:text-[6.2px] lg:text-[7.5px] text-[#1A1A1A] font-bold">₹14,999</p>
                </div>
              </div>

              {/* Gift 3: Kindle Paperwhite Signature */}
              <div className="bg-white rounded-xl shadow-2xs border border-black/8 p-1.5 sm:p-1 flex items-center gap-2 md:gap-2">
                <img src={kindleImg} alt="Kindle Paperwhite" className="w-[30px] h-[30px] sm:w-[26px] sm:h-[26px] md:w-[28px] md:h-[28px] lg:w-9 lg:h-9 rounded-lg object-cover shrink-0 border border-black/5" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[7.5px] sm:text-[6.8px] md:text-[7.2px] lg:text-[8.5px] text-[#1A1A1A] truncate">Kindle Paperwhite Signature</p>
                  <p className="text-[6.5px] sm:text-[5.8px] md:text-[6.2px] lg:text-[7.5px] text-[#1A1A1A] font-bold">₹17,999</p>
                </div>
              </div>

              {/* Gift 4: YSL Libre Luxury Perfume */}
              <div className="bg-white rounded-xl shadow-2xs border border-black/8 p-1.5 sm:p-1 flex items-center gap-2 md:gap-2">
                <img src={perfumeImg} alt="YSL Libre" className="w-[30px] h-[30px] sm:w-[26px] sm:h-[26px] md:w-[28px] md:h-[28px] lg:w-9 lg:h-9 rounded-lg object-cover shrink-0 border border-black/5" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[7.5px] sm:text-[6.8px] md:text-[7.2px] lg:text-[8.5px] text-[#1A1A1A] truncate">YSL Libre Eau De Parfum</p>
                  <p className="text-[6.5px] sm:text-[5.8px] md:text-[6.2px] lg:text-[7.5px] text-[#1A1A1A] font-bold">₹9,800</p>
                </div>
              </div>
            </div>

            {/* ── UNIFIED SHARE MODAL (PERFECTLY PROPORTIONED) ── */}
            {isShareModal && (
              <div className="absolute inset-0 bg-black/85 flex items-center justify-center p-1.5 sm:p-1 md:p-1 lg:p-2 z-40 animate-in fade-in zoom-in-95 duration-200">
                <div className="w-full bg-[#FAF7F2] rounded-2xl md:rounded-3xl py-2 px-2.5 sm:py-1.5 sm:px-2 md:py-2 md:px-2.5 lg:p-3 shadow-xl border border-black/15 flex flex-col relative overflow-hidden">
                  
                  {/* Top Bar: Title + Close X (Clearly Visible & Spaced!) */}
                  <div className="flex items-center justify-between mb-1 sm:mb-0.5 px-0.5">
                    <h2 className="font-display font-bold text-[9px] sm:text-[8px] md:text-[9px] lg:text-[10px] text-[#3D0C15]">Share your wishlist</h2>
                    <X size={10} className="text-[#3D0C15]/60 cursor-pointer" />
                  </div>

                  {/* Tabs Switcher */}
                  <div className="w-full bg-[#ECE5D8] p-0.5 rounded-xl flex items-center mb-1 sm:mb-0.5 text-[6px] sm:text-[5.5px] md:text-[6px] lg:text-[7px] font-bold border border-[#D8C5A2]/60">
                    <div className={`flex-1 py-1 sm:py-0.5 rounded-lg text-center transition-all ${step === 'SHARE_MODAL_LINK' ? 'bg-white text-[#3D0C15] shadow-xs border border-black/10 font-bold' : 'text-[#3D0C15]/60 cursor-pointer'}`}>
                      Link & QR
                    </div>
                    <div className={`flex-1 py-1 sm:py-0.5 rounded-lg text-center transition-all ${step !== 'SHARE_MODAL_LINK' ? 'bg-white text-[#3D0C15] shadow-xs border border-black/10 font-bold' : 'text-[#3D0C15]/60 cursor-pointer'}`}>
                      Social card
                    </div>
                  </div>

                  {/* TAB 1 CONTENT: Link & QR (Fixed: Spaced Out Icons With Clean Gap!) */}
                  {step === 'SHARE_MODAL_LINK' && (
                    <div className="flex flex-col animate-in fade-in duration-200">
                      {/* QR Code Container */}
                      <div className="w-full bg-[#EBD6B1] rounded-2xl py-2 sm:py-1.5 md:py-2 px-2.5 md:px-3 flex items-center justify-center shadow-inner mb-2 sm:mb-1.5 md:mb-2 border border-[#D8C5A2]">
                        <div className="w-[54px] h-[54px] sm:w-[50px] sm:h-[50px] md:w-[56px] md:h-[56px] lg:w-[60px] lg:h-[60px]">
                          <HighDensityQR color="#3B2E2A" />
                        </div>
                      </div>

                      {/* Clean Social Buttons Row with clear space & gap */}
                      <div className="w-full flex items-center justify-center gap-1 sm:gap-1 md:gap-1.2 lg:gap-2 px-0.5 mb-2">
                        <div className="w-6 h-6 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <WhatsAppIcon className="w-3.5 h-3.5 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3" />
                        </div>
                        <div className="w-6 h-6 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#229ED9] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <TelegramIcon className="w-3.5 h-3.5 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 ml-0.5" />
                        </div>
                        <div className="w-6 h-6 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <FacebookIcon className="w-3.5 h-3.5 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3" />
                        </div>
                        <div className="w-6 h-6 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 lg:w-6.5 lg:h-6.5 rounded-full bg-black text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <XIcon className="w-2.5 h-2.5 sm:w-2 sm:h-2 md:w-2.2 md:h-2.2" />
                        </div>
                        <div className="w-6 h-6 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#0A66C2] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <LinkedInIcon className="w-3.5 h-3.5 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3" />
                        </div>
                        <div className="w-6 h-6 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#4A332A] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <EmailIcon className="w-3.5 h-3.5 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3" />
                        </div>
                      </div>

                      {/* Copy Link Button */}
                      <div className="w-full py-1.5 sm:py-1 md:py-1.5 rounded-full border border-black/15 text-[7px] sm:text-[6.5px] md:text-[7px] font-semibold flex items-center justify-center gap-1 text-[#4A332A] bg-transparent hover:bg-black/5">
                        <Copy size={8.5} />
                        <span>Copy link</span>
                      </div>
                    </div>
                  )}

                  {/* TAB 2 CONTENT: Space-Optimized Authentic Floral Elegance Social Card */}
                  {(step === 'SHARE_MODAL_CARD' || step === 'SHARE_CARD_SOCIAL_PICKER') && (
                    <div className="flex flex-col animate-in fade-in duration-200">
                      {/* Theme Label Tag */}
                      <div className="flex items-center justify-between text-[6px] sm:text-[5.5px] md:text-[6px] text-[#3D0C15] px-1 mb-1 sm:mb-0.5 md:mb-1 font-bold">
                        <span className="font-display">Floral Elegance</span>
                        <span className="text-[#8C7B75] font-normal">Feminine</span>
                      </div>

                      {/* The Masterpiece Floral Elegance Invitation Card Component */}
                      <div className="relative">
                        <AuthenticFloralCard />
                        
                        {/* Carousel Arrows */}
                        <div className="absolute left-1 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 rounded-full bg-white shadow-md flex items-center justify-center text-[#3D0C15] opacity-90 z-10">
                          <ChevronLeft size={7.5} />
                        </div>
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-3 sm:h-3 md:w-3.5 md:h-3.5 rounded-full bg-white shadow-md flex items-center justify-center text-[#3D0C15] opacity-90 z-10">
                          <ChevronRight size={7.5} />
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-1.5 md:gap-1.5 mt-1 sm:mt-0.5 md:mt-1 lg:mt-1.5">
                        <div className="flex-1 py-1 sm:py-0.8 md:py-1 lg:py-1.2 rounded-full border border-black/20 bg-white text-[6.2px] sm:text-[5.5px] md:text-[6px] lg:text-[6.5px] font-bold flex items-center justify-center gap-1 text-[#3D0C15] shadow-xs cursor-pointer">
                          <Share2 size={7} />
                          <span>Share Image</span>
                        </div>
                        <div className="flex-1 py-1 sm:py-0.8 md:py-1 lg:py-1.2 rounded-full bg-[#3D0C15] text-[#FAF7F2] text-[6.2px] sm:text-[5.5px] md:text-[6px] lg:text-[6.5px] font-bold flex items-center justify-center gap-1 shadow-xs">
                          <Download size={7} />
                          <span>Download</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── STEP 7C: CLEAN SOCIAL SHARE DRAWER (ICON-ONLY CLEAN ROW) ── */}
                  {step === 'SHARE_CARD_SOCIAL_PICKER' && (
                    <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-3xl p-3 sm:p-2.5 md:p-3 shadow-[0_-10px_30px_rgba(0,0,0,0.25)] border-t border-black/10 z-50 animate-in slide-in-from-bottom duration-300 flex flex-col">
                      <div className="w-8 h-1 rounded-full bg-black/20 mx-auto mb-1.5" />
                      
                      <div className="flex items-center justify-between mb-2 px-1">
                        <span className="font-bold text-[8.5px] sm:text-[7.5px] md:text-[8px] text-[#3D0C15]">Share card to</span>
                        <X size={10} className="text-black/40" />
                      </div>

                      {/* 5 Clean, Perfectly Sized Social Icons Without Text Overlap */}
                      <div className="w-full flex items-center justify-around px-1 py-1">
                        {/* WhatsApp */}
                        <div className="w-6 h-6 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <WhatsAppIcon className="w-3 h-3 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 lg:w-3.5 lg:h-3.5" />
                        </div>

                        {/* Instagram */}
                        <div 
                          className="w-6 h-6 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer"
                        >
                          <InstagramGlyph className="w-3 h-3 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 lg:w-3.5 lg:h-3.5 text-white" />
                        </div>

                        {/* Telegram */}
                        <div className="w-6 h-6 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#229ED9] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <TelegramIcon className="w-3 h-3 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 lg:w-3.5 lg:h-3.5 ml-0.5" />
                        </div>

                        {/* Facebook */}
                        <div className="w-6 h-6 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full bg-[#1877F2] text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <FacebookIcon className="w-3 h-3 sm:w-2.5 sm:h-2.5 md:w-3 md:h-3 lg:w-3.5 lg:h-3.5" />
                        </div>

                        {/* X / Twitter */}
                        <div className="w-6 h-6 sm:w-5 sm:h-5 md:w-5.5 md:h-5.5 lg:w-6.5 lg:h-6.5 rounded-full bg-black text-white flex items-center justify-center shadow-xs shrink-0 cursor-pointer">
                          <XIcon className="w-2.5 h-2.5 sm:w-2 sm:h-2 md:w-2.5 md:h-2.5 lg:w-3 lg:h-3" />
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            )}
          </div>
        )}

        {/* ── STEP 8A: 100% AUTHENTIC OFFICIAL INSTAGRAM LAUNCH SPLASH SCREEN ── */}
        {step === 'INSTA_SPLASH' && (
          <div className="w-full h-full bg-[#000000] text-white flex flex-col items-center justify-between py-10 px-6 animate-in fade-in duration-300 relative select-none">
            <div className="h-4" />
            
            {/* Official Instagram App Icon (Sleek Proportional Size) */}
            <div className="flex flex-col items-center justify-center animate-in zoom-in-95 duration-400">
              <OfficialInstagramAppIcon size={40} />
            </div>
            
            {/* Official Meta Branding at Bottom */}
            <div className="flex flex-col items-center gap-1">
              <span className="text-[6.5px] text-white/50 uppercase tracking-[0.2em] font-medium">from</span>
              <div className="flex items-center gap-1">
                <svg className="w-3.5 h-3.5 text-[#0080FB]" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M16.92 6.08c-1.39 0-2.61.64-3.42 1.63-.8-1-2.02-1.63-3.41-1.63-2.69 0-4.88 2.27-4.88 5.06 0 2.8 2.19 5.07 4.88 5.07 1.39 0 2.61-.63 3.41-1.63.81 1 2.03 1.63 3.42 1.63 2.69 0 4.88-2.27 4.88-5.07 0-2.79-2.19-5.06-4.88-5.06zm-6.83 8.35c-1.74 0-3.15-1.46-3.15-3.28 0-1.81 1.41-3.28 3.15-3.28 1.13 0 2.13.62 2.68 1.54-.34.52-.56 1.1-.64 1.74h-.04c-.03-.22-.11-.42-.23-.59-.28-.39-.74-.65-1.27-.65-.87 0-1.57.73-1.57 1.63 0 .9.7 1.63 1.57 1.63.53 0 .99-.26 1.27-.65.12-.17.2-.37.23-.59h.04c.08.64.3 1.22.64 1.74-.55.92-1.55 1.54-2.68 1.54zm6.83 0c-1.13 0-2.13-.62-2.68-1.54.34-.52.56-1.1.64-1.74h.04c.03.22.11.42.23.59.28.39.74.65 1.27.65.87 0 1.57-.73 1.57-1.63 0-.9-.7-1.63-1.57-1.63-.53 0-.99.26-1.27.65-.12.17-.2.37-.23.59h-.04c-.08-.64-.3-1.22-.64-1.74.55-.92 1.55-1.54 2.68-1.54 1.74 0 3.15 1.47 3.15 3.28 0 1.82-1.41 3.28-3.15 3.28z"/>
                </svg>
                <span className="text-[9px] font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-[#0064e0] via-[#0080fb] to-[#009cff]">
                  Meta
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 8B & STEP 8E: 100% AUTHENTIC INSTAGRAM FEED & STORIES ── */}
        {(step === 'INSTA_FEED' || step === 'INSTA_FEED_POSTED') && (
          <div className="w-full h-full bg-[#000000] text-white flex flex-col justify-between animate-in fade-in duration-300 select-none overflow-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {/* Top Navigation Bar with Official Instagram Script Wordmark */}
            <div className="px-3.5 pt-8 sm:pt-7 md:pt-8 pb-2 flex items-center justify-between border-b border-white/10 shrink-0">
              <InstagramWordmark />
              <div className="flex items-center gap-3.5">
                <Heart size={14} className="text-white hover:text-pink-500 cursor-pointer" />
                <div className="relative">
                  <MessageCircle size={14} className="text-white" />
                  <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 text-[6px] font-bold flex items-center justify-center">1</div>
                </div>
              </div>
            </div>

            {/* Stories Tray */}
            <div className="px-2.5 sm:px-2 md:px-2.5 lg:px-3 py-2 sm:py-1.5 md:py-2 lg:py-2.5 flex items-center gap-2 sm:gap-2 md:gap-2.5 lg:gap-3 overflow-x-hidden border-b border-white/10 shrink-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              
              {/* Your Story */}
              <div className="flex flex-col items-center gap-1 cursor-pointer animate-pulse shrink-0">
                {step === 'INSTA_FEED_POSTED' ? (
                  /* Active Live Story with Rainbow Ring */
                  <div className="w-8 h-8 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-11 lg:h-11 rounded-full bg-gradient-to-tr from-[#FEDA75] via-[#FA7E1E] to-[#D62976] p-[1.5px] lg:p-[2px] shadow-lg">
                    <div className="w-full h-full rounded-full bg-black p-0.5 flex items-center justify-center font-display font-bold text-[10px] md:text-[11px] lg:text-[12px] text-white">
                      P
                    </div>
                  </div>
                ) : (
                  /* Initial State with + badge */
                  <div className="relative">
                    <div className="w-8 h-8 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-11 lg:h-11 rounded-full bg-zinc-800 p-0.5 border border-white/30 flex items-center justify-center font-display font-bold text-[10px] md:text-[11px] lg:text-[12px] text-white">
                      P
                    </div>
                    <div className="absolute bottom-0 right-0 w-3 h-3 md:w-3.5 md:h-3.5 lg:w-4 lg:h-4 rounded-full bg-[#0095F6] text-white flex items-center justify-center text-[8px] md:text-[9px] lg:text-[10px] font-bold border-2 border-black">
                      +
                    </div>
                  </div>
                )}
                <span className="text-[5.5px] md:text-[6px] lg:text-[6.5px] text-white/90 font-medium">Your story</span>
              </div>

              {/* Ananya's Story */}
              <div className="flex flex-col items-center gap-1 opacity-80 shrink-0">
                <div className="w-8 h-8 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-11 lg:h-11 rounded-full bg-gradient-to-tr from-[#FEDA75] via-[#FA7E1E] to-[#D62976] p-[1.5px] lg:p-[2px]">
                  <div className="w-full h-full rounded-full bg-black p-0.5 flex items-center justify-center text-[9px] md:text-[10px] lg:text-[11px]">
                    👩
                  </div>
                </div>
                <span className="text-[5.5px] md:text-[6px] lg:text-[6.5px]">ananya_r</span>
              </div>

              {/* Rohan's Story */}
              <div className="flex flex-col items-center gap-1 opacity-80 shrink-0">
                <div className="w-8 h-8 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-11 lg:h-11 rounded-full bg-gradient-to-tr from-[#FEDA75] via-[#FA7E1E] to-[#D62976] p-[1.5px] lg:p-[2px]">
                  <div className="w-full h-full rounded-full bg-black p-0.5 flex items-center justify-center text-[9px] md:text-[10px] lg:text-[11px]">
                    👦
                  </div>
                </div>
                <span className="text-[5.5px] md:text-[6px] lg:text-[6.5px]">rohan_k</span>
              </div>

              {/* Sneha's Story */}
              <div className="flex flex-col items-center gap-1 opacity-80 shrink-0">
                <div className="w-8 h-8 sm:w-8 sm:h-8 md:w-9 md:h-9 lg:w-11 lg:h-11 rounded-full bg-gradient-to-tr from-[#FEDA75] via-[#FA7E1E] to-[#D62976] p-[1.5px] lg:p-[2px]">
                  <div className="w-full h-full rounded-full bg-black p-0.5 flex items-center justify-center text-[9px] md:text-[10px] lg:text-[11px]">
                    ✨
                  </div>
                </div>
                <span className="text-[5.5px] md:text-[6px] lg:text-[6.5px]">sneha.v</span>
              </div>
            </div>

            {/* Feed Post Preview */}
            <div className="flex-1 p-2.5 sm:p-2 md:p-2.5 lg:p-3 flex flex-col justify-start overflow-hidden">
              <div className="flex items-center justify-between mb-1.5 md:mb-2">
                <div className="flex items-center gap-1.5 md:gap-2">
                  <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-gradient-to-tr from-[#F58529] to-[#DD2A7B] p-0.5">
                    <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-[7px] md:text-[8px]">🎁</div>
                  </div>
                  <div>
                    <span className="font-bold text-[6.5px] md:text-[7px] lg:text-[7.5px]">pickabuuu_official</span>
                    <span className="text-[5px] md:text-[5.5px] text-white/50 block">Sponsored</span>
                  </div>
                </div>
                <MoreHorizontal size={11} className="opacity-50" />
              </div>
              
              {/* Post Creative Card */}
              <div className="w-full h-24 sm:h-24 md:h-28 lg:h-32 rounded-2xl bg-gradient-to-br from-[#3D0C15] via-[#2F0810] to-[#1F040A] p-2.5 md:p-3 flex flex-col items-center justify-center text-center border border-white/10 shadow-inner">
                <p className="font-display font-bold text-[9.5px] md:text-[10.5px] lg:text-[11px] text-[#FAF7F2]">Wish Out Loud 🎁</p>
                <p className="text-[5.5px] md:text-[6.5px] lg:text-[7px] text-[#F5E6CC] mt-0.5">Share with family & friends directly on Instagram.</p>
              </div>

              {/* Post Engagement Bar */}
              <div className="flex items-center justify-between pt-1 md:pt-1.5 lg:pt-2">
                <div className="flex items-center gap-2.5 md:gap-3">
                  <Heart size={12} />
                  <MessageCircle size={12} />
                  <Send size={11} />
                </div>
                <Bookmark size={12} />
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 8C: INSTAGRAM STORY EDITOR (STRAIGHT CARD STICKER + ONLY 2 BUTTONS) ── */}
        {step === 'INSTA_STORY_EDITOR' && (
          <div className="w-full h-full bg-[#121212] text-white p-2.5 sm:p-2.5 md:p-3 flex flex-col justify-between animate-in fade-in duration-300 relative overflow-hidden select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            
            {/* Top Toolbar (Positioned comfortably below Dynamic Island / Status Bar) */}
            <div className="flex items-center justify-between pt-8 sm:pt-7 md:pt-8 px-1 z-10 shrink-0">
              <div className="w-6.5 h-6.5 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center border border-white/10">
                <ChevronLeft size={13} className="text-white cursor-pointer" />
              </div>
              <div className="flex items-center gap-2 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                <Type size={10} className="text-white" />
                <Smile size={10} className="text-white" />
                <Sparkle size={10} className="text-white" />
                <Music size={10} className="text-white" />
                <MoreHorizontal size={10} className="text-white" />
              </div>
            </div>

            {/* Center Canvas: Responsive Vertical Invitation Card Sticker */}
            <div className="relative flex-1 flex flex-col items-center justify-center py-1 px-2 z-10 overflow-hidden">
              {/* Vertical Card Sticker (Straight, No Tilt, Balanced Width & Clean Margins!) */}
              <div className="w-[144px] sm:w-[128px] md:w-[134px] lg:w-[145px] max-w-[88%] shadow-[0_12px_36px_rgba(0,0,0,0.9)] animate-in zoom-in duration-300">
                <AuthenticFloralCard />
              </div>

              {/* Authentic Instagram Interactive Link Sticker (Straight, No Tilt!) */}
              <div className="mt-1.5 md:mt-2 bg-white/95 backdrop-blur-md text-black px-2.5 py-0.5 md:px-3 md:py-1 rounded-full font-bold text-[5.8px] md:text-[6.5px] lg:text-[7.5px] flex items-center gap-1 shadow-2xl border border-black/10 whitespace-nowrap shrink-0">
                <span className="text-[#0095F6] text-[7px] md:text-[8px]">🔗</span>
                <span className="text-black font-extrabold tracking-tight whitespace-nowrap">pickabuuu.com/w/priya-bday</span>
              </div>
            </div>

            {/* Bottom Controls: EXACTLY 2 BUTTONS (Balanced Spacing, No Right Edge Overflow) */}
            <div className="flex items-center justify-between pb-1.5 z-10 px-1 gap-1 shrink-0">
              {/* Your Story (Target Tap!) */}
              <div className="flex-1 flex items-center justify-center gap-1 bg-black/60 backdrop-blur-md py-1 px-1 rounded-full border border-white/20 shadow-md cursor-pointer animate-pulse ring-1 ring-white/30">
                <div className="w-3 h-3 rounded-full bg-zinc-800 border border-white/40 flex items-center justify-center font-bold text-[5px]">P</div>
                <span className="text-[5.5px] md:text-[6px] font-bold text-white whitespace-nowrap">Your Story</span>
              </div>

              {/* Close Friends */}
              <div className="flex-1 flex items-center justify-center gap-1 bg-black/60 backdrop-blur-md py-1 px-1 rounded-full border border-white/20 shadow-md cursor-pointer">
                <div className="w-3 h-3 rounded-full bg-emerald-500 flex items-center justify-center text-[5px] font-bold text-white">★</div>
                <span className="text-[5.5px] md:text-[6px] font-bold text-white whitespace-nowrap">Close Friends</span>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 8D: LIVE INSTAGRAM STORY PLAYER (STRAIGHT CARD STICKER) ── */}
        {step === 'INSTA_STORY_VIEW' && (
          <div className="w-full h-full bg-[#121212] text-white p-2.5 sm:p-2.5 md:p-3 flex flex-col justify-between animate-in fade-in duration-300 relative overflow-hidden select-none">
            
            {/* Top Progress Bar & User Story Header (Positioned Clearly Below 9:41 Time & Status Bar) */}
            <div className="pt-8 sm:pt-7 md:pt-8 lg:pt-9 px-1 z-20 shrink-0">
              {/* Story Timer Bar */}
              <div className="w-full bg-white/30 h-0.5 rounded-full overflow-hidden mb-1.5">
                <div className="bg-white h-full rounded-full animate-[progress_2.4s_linear_forwards]" />
              </div>

              {/* Story Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-5.5 h-5.5 rounded-full bg-zinc-800 border border-white/50 flex items-center justify-center font-bold text-[7px]">P</div>
                  <span className="text-[7px] font-bold text-white">Your story</span>
                  <span className="text-[5.5px] text-white/50">Just now</span>
                </div>
                <div className="flex items-center gap-1.5 text-white/80">
                  <MoreHorizontal size={11} />
                  <X size={12} />
                </div>
              </div>
            </div>

            {/* Live Playing Story Content */}
            <div className="relative flex-1 flex flex-col items-center justify-center py-1 px-2 z-10">
              <div className="w-[144px] sm:w-[128px] md:w-[134px] lg:w-[145px] max-w-[88%] shadow-2xl">
                <AuthenticFloralCard />
              </div>

              {/* Instagram Link Sticker (Interactive) */}
              <div className="mt-1.5 md:mt-2 bg-white/95 backdrop-blur-md text-black px-2.5 py-0.5 md:px-3.5 md:py-1 rounded-full font-bold text-[5.8px] md:text-[6.5px] lg:text-[7.5px] flex items-center gap-1 shadow-2xl border border-black/10 whitespace-nowrap shrink-0">
                <span className="text-[#0095F6] text-[7px] md:text-[8px]">🔗</span>
                <span className="text-black font-extrabold tracking-tight whitespace-nowrap">pickabuuu.com/w/priya-bday</span>
              </div>
            </div>

            {/* Bottom Story Viewer Bar (Single Line Guaranteed) */}
            <div className="flex items-center justify-between pb-1.5 z-10 px-1 shrink-0">
              <div className="flex items-center gap-1 text-[5.5px] md:text-[6px] text-white/80 font-medium whitespace-nowrap">
                <Heart size={9} className="text-red-500 fill-current shrink-0" />
                <span className="whitespace-nowrap">Story active</span>
              </div>
              <div className="flex items-center gap-1 text-[5.5px] md:text-[6px] text-white/80 font-medium whitespace-nowrap">
                <Flame size={9} className="text-[#F58529] shrink-0" />
                <span className="whitespace-nowrap">Live on Instagram</span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Touch Indicator Pointer */}
      {showTouch && (
        <div 
          className="absolute w-6 h-6 rounded-full bg-white/60 border-2 border-white/90 shadow-[0_0_15px_rgba(255,255,255,0.8)] z-50 pointer-events-none animate-in zoom-in fade-in duration-200"
          style={{
            top: touchPos.top,
            left: touchPos.left,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="absolute inset-1 rounded-full bg-white/90 animate-ping" />
        </div>
      )}

      {/* Bottom Navigation Bar (Hidden on Instagram screens) - Slim & Compact */}
      {!isInsta && (
        <div className="absolute bottom-0 w-full h-[30px] sm:h-[28px] md:h-[30px] lg:h-[32px] bg-white border-t border-black/5 flex items-center justify-around px-2 z-20">
           {/* Gifts Tab - Always highlighted active tab */}
           <div className="flex flex-col items-center gap-[2px] text-[#3D0C15] transition-colors">
             <Heart className="w-3.5 h-3.5 sm:w-3 sm:h-3 lg:w-3.5 lg:h-3.5 fill-current" />
             <span className="text-[5.5px] sm:text-[5px] lg:text-[5.5px] font-bold leading-none">Gifts</span>
           </div>
           
           {/* Discover Tab - Muted / Never highlighted */}
           <div className="flex flex-col items-center gap-[2px] text-black/40">
             <Search className="w-3.5 h-3.5 sm:w-3 sm:h-3 lg:w-3.5 lg:h-3.5" strokeWidth={1.8} />
             <span className="text-[5.5px] sm:text-[5px] lg:text-[5.5px] font-medium leading-none">Discover</span>
           </div>
           
           {/* Profile Tab */}
           <div className="flex flex-col items-center gap-[2px] text-black/40">
             <User className="w-3.5 h-3.5 sm:w-3 sm:h-3 lg:w-3.5 lg:h-3.5" strokeWidth={1.8} />
             <span className="text-[5.5px] sm:text-[5px] lg:text-[5.5px] font-medium leading-none">Profile</span>
           </div>
        </div>
      )}

      <style>{`
        @keyframes progress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
      `}</style>

    </div>
  );
}
