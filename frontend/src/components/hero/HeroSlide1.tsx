import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Gift, Check, ShieldCheck, Sparkles } from "lucide-react";
import lampImg from "@/assets/hero1_item_lamp.webp";
import coffeeImg from "@/assets/hero1_item_coffee.webp";
import dinnerImg from "@/assets/hero1_item_dinner.webp";
import plantImg from "@/assets/hero1_item_plant.webp";

export function HeroSlide1() {
  const navigate = useNavigate();

  const [items, setItems] = useState([
    { id: 1, name: "Brass table lamp", granted: true, image: lampImg },
    { id: 2, name: "Filter coffee set", granted: false, image: coffeeImg },
    { id: 3, name: "Dinner set for eight", granted: false, image: dinnerImg },
    { id: 4, name: "Money plant", granted: false, image: plantImg },
  ]);

  const grantedCount = items.filter((i) => i.granted).length;
  const totalCount = items.length;

  const burst = (e: React.MouseEvent<HTMLElement>) => {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    for (let i = 0; i < 8; i++) {
      const p = document.createElement('span');
      p.className = 'spark';
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.backgroundColor = '#C4933A';
      document.body.appendChild(p);
      const angle = Math.random() * Math.PI * 2;
      const dist = 30 + Math.random() * 50;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 20;
      p.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) scale(0.2)`, opacity: 0 }
      ], { duration: 500 + Math.random() * 200, easing: 'cubic-bezier(0.22,1,0.36,1)' })
        .onfinish = () => p.remove();
    }
  };

  const handleToggleGrant = (e: React.MouseEvent<HTMLElement>, id: number, currentStatus: boolean) => {
    e.stopPropagation();
    if (!currentStatus) {
      burst(e);
    }
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, granted: !currentStatus } : item)));
  };

  return (
    <div className="w-full h-full bg-[#2A060B] flex flex-col justify-start md:justify-center relative overflow-hidden">
      <div id="slide-1-content" className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:block pt-32 md:pt-0 pb-16 md:pb-0 h-auto md:h-full flex-none md:flex-1 min-[375px]:min-h-[620px] min-[410px]:min-h-[660px]">

        {/* TEXT SECTION — explicitly moved up with -mt-2 or pt-1, larger text & spacing */}
        <div className="flex flex-col items-center text-center md:text-left pt-1 md:pt-0 md:grid md:grid-cols-2 lg:grid-cols-[1fr_1.1fr] md:gap-10 md:items-center md:h-full">

          <div className="flex flex-col items-center md:items-start w-full md:py-2 lg:py-6">
            {/* Star */}
            <div className="text-[#C4933A] mb-2 lg:mb-3 flex justify-center md:justify-start w-full">
              <svg width="20" height="20" className="lg:w-6 lg:h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
              </svg>
            </div>

            {/* Larger Headline */}
            <h1 className="font-display font-normal text-[2.6rem] sm:text-[3rem] md:text-[2.2rem] lg:text-[3.6rem] leading-[1.05] text-[#FAF7F2]">
              See how easy<br />
              <span className="text-[#C4933A]">thoughtful gifting </span><br className="hidden sm:inline" />
              can be.
            </h1>

            {/* Larger Description with more top margin */}
            <p className="text-[#FAF7F2]/85 font-body text-[16px] sm:text-[17px] md:text-[13px] lg:text-[15.5px] leading-[1.5] max-w-[420px] mt-3 md:mt-3 lg:mt-5 font-medium mx-auto md:mx-0 px-2 sm:px-0">
              Create your list, share one link, and let every guest choose with confidence.
            </p>

            {/* Buttons with more top margin */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-5 md:mt-4 lg:mt-7 w-full sm:w-auto">
              <button
                onClick={() => navigate("/create")}
                className="h-[52px] md:h-[44px] lg:h-[52px] bg-[#C4933A] hover:bg-[#b0802c] text-[#3D0C15] font-body font-bold text-[12.5px] sm:text-[13px] md:text-[11px] lg:text-[13px] tracking-[0.14em] uppercase px-8 md:px-6 lg:px-8 rounded-xl transition-all shadow-md flex items-center justify-center cursor-pointer"
              >
                Create a wishlist
              </button>
            </div>

            {/* Trust Pill with more top margin */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 md:gap-3 lg:gap-4 mt-5 md:mt-4 lg:mt-5 py-1.5 px-3.5 md:py-1.5 md:px-3 lg:py-2 lg:px-5 rounded-full border border-[#FAF7F2]/15 bg-[#FAF7F2]/5 text-[#FAF7F2]/90 text-[10px] lg:text-[12px] font-body font-medium tracking-wide">
              <span className="flex items-center gap-1.5 md:gap-1.5 lg:gap-2">
                <Gift className="h-3.5 w-3.5 md:h-3 md:w-3 lg:h-4 lg:w-4 text-[#C4933A]" /> Free to begin
              </span>
              <span className="w-1.5 h-1.5 md:w-1 md:h-1 lg:w-1.5 lg:h-1.5 rounded-full bg-[#C4933A]/60" />
              <span className="flex items-center gap-1.5 md:gap-1.5 lg:gap-2">
                <ShieldCheck className="h-3.5 w-3.5 md:h-3 md:w-3 lg:h-4 lg:w-4 text-[#C4933A]" /> No duplicate gifts
              </span>
            </div>
          </div>

          {/* DESKTOP CARD */}
          <div className="hidden md:flex justify-end items-center w-full">
            <div className="w-full max-w-[360px] lg:max-w-[480px] bg-[#FAF7F2] rounded-2xl lg:rounded-3xl shadow-xl overflow-visible relative border border-[#3D0C15]/8 p-4 lg:p-6 pt-3 lg:pt-4">
              <div className="flex items-center gap-1.5 mb-2 lg:mb-2.5">
                <div className="w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full bg-[#FF5F56]" />
                <div className="w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full bg-[#FFBD2E]" />
                <div className="w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full bg-[#27C93F]" />
              </div>
              <div className="flex items-baseline justify-between mb-1.5">
                <h2 className="font-display text-[1.1rem] lg:text-[1.6rem] text-[#3D0C15] leading-none">Arjun's Housewarming</h2>
                <span className="text-[#C4933A] font-body text-[10px] lg:text-[11.5px] font-medium tracking-wide">
                  <span className="font-bold">{grantedCount}</span> of {totalCount} granted
                </span>
              </div>
              <div className="w-full h-[2px] lg:h-[3px] bg-[#E6DEC8] mb-2 lg:mb-3 relative rounded-full overflow-hidden">
                <div 
                  className="h-full bg-[#C4933A] rounded-full transition-all duration-500 ease-out" 
                  style={{ width: `${(grantedCount / totalCount) * 100}%` }}
                />
              </div>
              <div className="flex flex-col gap-2 lg:gap-2.5">
                {items.map((item, idx) => (
                  <div key={item.id} className={cn(
                    "flex items-center justify-between p-2 lg:p-2.5 px-2.5 lg:px-3.5 rounded-xl lg:rounded-2xl border transition-all duration-300",
                    item.granted ? "bg-[#F3EEE3] border-[#3D0C15]/6" : "bg-[#FFFFFF] border-[#3D0C15]/8 hover:border-[#C4933A]/40"
                  )}>
                    <div className="flex items-center gap-2 lg:gap-3 min-w-0">
                      <div className="h-[34px] w-[34px] lg:h-[46px] lg:w-[46px] rounded-lg lg:rounded-xl overflow-hidden shrink-0 bg-[#FAF7F2] shadow-xs border border-[#3D0C15]/5"><img src={item.image} alt={item.name} className="w-full h-full object-cover" /></div>
                      <span className="font-body text-[#3D0C15] font-medium text-[12px] lg:text-[14px] whitespace-nowrap">{item.name}</span>
                    </div>
                    {item.granted ? (
                      <div onClick={(e) => handleToggleGrant(e, item.id, item.granted)} className="flex items-center gap-1 bg-[#C4933A] hover:bg-[#b0802c] text-white px-2 py-1 lg:px-3 lg:py-1.5 rounded-lg lg:rounded-xl text-[9px] lg:text-[11px] font-bold tracking-wide shadow-xs shrink-0 cursor-pointer transition-colors">Granted <Check className="h-2.5 w-2.5 lg:h-3 lg:w-3" /></div>
                    ) : (
                      <button onClick={(e) => handleToggleGrant(e, item.id, item.granted)} className="px-2.5 py-1 lg:px-3.5 lg:py-1.5 rounded-lg lg:rounded-xl text-[9px] lg:text-[11px] font-bold tracking-wide transition-all shadow-xs cursor-pointer shrink-0 border border-[#3D0C15]/20 text-[#3D0C15] hover:border-[#C4933A] hover:bg-[#C4933A] hover:text-white bg-transparent">
                        Gift this
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE ONLY CARD — flex-1 stretches to fill remaining space, aligned to bottom using mt-auto */}
        <div className="md:hidden flex-1 flex flex-col justify-end mt-6 min-h-0">
          <div className="w-full bg-[#FAF7F2] rounded-3xl shadow-xl border border-[#3D0C15]/8 p-4 pt-4 flex flex-col mt-auto max-h-[500px]">
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="font-display text-[1.4rem] text-[#3D0C15] leading-none">Arjun's Housewarming</h2>
              <span className="text-[#C4933A] font-body text-[11px] font-medium tracking-wide">
                <span className="font-bold">{grantedCount}</span> of {totalCount} granted
              </span>
            </div>
            <div className="flex items-center justify-start gap-1.5 mb-2.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
              <div className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
              <div className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
            </div>
            <div className="w-full h-[3px] bg-[#E6DEC8] mb-3 relative rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#C4933A] rounded-full transition-all duration-500 ease-out" 
                style={{ width: `${(grantedCount / totalCount) * 100}%` }}
              />
            </div>
            {/* Items fill remaining card space, larger padding and spacing */}
            <div className="flex flex-col gap-2.5 flex-1 justify-evenly">
              {items.map((item, idx) => (
                <div key={item.id} className={cn(
                  "flex items-center justify-between p-2.5 px-3 rounded-2xl border transition-all duration-300",
                  item.granted ? "bg-[#F3EEE3] border-[#3D0C15]/6" : "bg-[#FFFFFF] border-[#3D0C15]/8 hover:border-[#C4933A]/40"
                )}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-[36px] w-[36px] rounded-xl overflow-hidden shrink-0 bg-[#FAF7F2] shadow-xs border border-[#3D0C15]/5">
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <span className="font-body text-[#3D0C15] font-medium text-[12px] truncate">{item.name}</span>
                  </div>
                  {item.granted ? (
                    <div onClick={(e) => handleToggleGrant(e, item.id, item.granted)} className="flex items-center gap-1 bg-[#C4933A] hover:bg-[#b0802c] text-white px-2.5 py-1.5 rounded-xl text-[10px] font-bold tracking-wide shadow-xs shrink-0 cursor-pointer transition-colors">Granted <Check className="h-3 w-3" /></div>
                  ) : (
                    <button onClick={(e) => handleToggleGrant(e, item.id, item.granted)} className="px-2.5 py-1.5 rounded-xl text-[10px] font-bold tracking-wide transition-all shadow-xs cursor-pointer shrink-0 border border-[#3D0C15]/20 text-[#3D0C15] hover:border-[#C4933A] hover:bg-[#C4933A] hover:text-white bg-transparent">
                      Gift this
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
