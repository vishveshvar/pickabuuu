import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Lock, Share2, Gift, Plus } from "lucide-react";
import heroBgSlide2 from "@/assets/hero_bg_slide_2.webp";
import heroBgSlide2Mobile from "@/assets/hero section ref bg/hero_bg_slide_2_mobile.webp";
import { cn } from "@/lib/utils";

export function HeroSlide2() {
  const navigate = useNavigate();

  const [items, setItems] = useState([
    { id: 1, name: "Leather Tote", desc: "Burgundy", price: "₹8,490", emoji: "👜", liked: true },
    { id: 2, name: "Classic Watch", desc: "Gold", price: "₹6,990", emoji: "⌚", liked: true },
    { id: 3, name: "Noise Cancelling Headphones", desc: "Ivory", price: "₹11,999", emoji: "🎧", liked: true },
    { id: 4, name: "Scented Candle", desc: "Amber Oud", price: "₹1,290", emoji: "🕯️", liked: true },
  ]);

  const toggleLike = (id: number) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, liked: !item.liked } : item)));
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
        .bg-slide-2 {
          background-image: url(${heroBgSlide2Mobile});
          background-size: cover;
          background-position: center bottom;
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .bg-slide-2 {
            background-image: linear-gradient(to right, #FAF7F2 40%, #FAF7F2 50%, transparent 70%), url(${heroBgSlide2});
            background-size: auto 105%;
            background-position: right center;
            background-repeat: no-repeat;
          }
        }
        @media (min-width: 1024px) {
          .bg-slide-2 {
            background-image: linear-gradient(to right, #FAF7F2 20%, transparent 50%), url(${heroBgSlide2});
            background-size: auto 100%;
            background-position: right center;
            background-repeat: no-repeat;
          }
        }
      `}} />
      <div className="w-full h-full bg-[#FAF7F2] flex flex-col justify-start md:justify-center relative overflow-hidden bg-slide-2">
        <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:block pt-32 md:pt-0 pb-16 md:pb-0 h-full flex-1">

          {/* TEXT SECTION — explicitly moved up with pt-1, larger text & spacing */}
          <div className="flex flex-col items-center text-center md:text-left pt-1 md:pt-0 md:grid md:grid-cols-2 lg:grid-cols-[1.1fr_0.9fr] md:gap-10 md:items-center md:h-full">

            <div className="flex flex-col items-center md:items-start w-full md:py-6">

              {/* Gold 8-Point Floral Divider (Height matched to Slide 1 Star) */}
              <div className="flex items-center justify-center md:justify-start gap-2.5 mb-3 w-full h-[24px]">
                <div className="h-[1px] w-8 bg-[#C4933A]/60" />
                <span className="text-[#C4933A] text-[12px] leading-none">✻</span>
                <div className="h-[1px] w-8 bg-[#C4933A]/60" />
              </div>

              {/* Larger Headline */}
              <h1 className="font-display font-normal text-[2.6rem] sm:text-[3rem] md:text-[2.9rem] lg:text-[3.6rem] leading-[1.05] text-[#3D0C15]">
                Make room only<br />
                for gifts you'll love.
              </h1>

              {/* Larger Description with more top margin */}
              <p className="text-[#3D0C15]/75 font-body text-[16px] sm:text-[17px] md:text-[15.5px] leading-[1.5] max-w-[420px] mt-4 sm:mt-5 font-medium mx-auto md:mx-0 px-2 sm:px-0">
                Create your list now and leave duplicate, unwanted gifts behind.
              </p>

              {/* Buttons with more top margin */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-6 sm:mt-7 w-full sm:w-auto">
                <button
                  onClick={() => navigate("/create")}
                  className="h-[52px] bg-[#3D0C15] hover:bg-[#2A060B]  text-[#FAF7F2] font-body font-bold text-[12.5px] sm:text-[13px] tracking-[0.14em] uppercase px-8 rounded-xl transition-all shadow-md flex items-center justify-center gap-2.5 cursor-pointer border border-[#C4933A]/30"
                >
                  <Gift className="h-4 w-4  text-[#FAF7F2]" /> Build my wishlist
                </button>
              </div>

            </div>

            {/* DESKTOP CARD (unchanged) */}
            <div className="hidden md:flex justify-end items-center w-full">
              <div className="w-full max-w-[360px] bg-white/95 sm:bg-[#FAF7F2]/95 backdrop-blur-sm rounded-3xl p-6 shadow-xl border border-[#3D0C15]/10">
                {/* Card Header */}
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-display text-[1.4rem] text-[#3D0C15]">My Wishlist</h2>
                  <Heart className="h-4 w-4 text-[#C4933A]" />
                </div>

                <div className="flex items-center gap-2 justify-center mb-3">
                  <div className="h-[1px] w-7 bg-[#C4933A]/40" />
                  <span className="text-[#C4933A] text-[10px]">✻</span>
                  <div className="h-[1px] w-7 bg-[#C4933A]/40" />
                </div>

                {/* Product List */}
                <div className="flex flex-col gap-2.5">
                  {items.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2.5 bg-[#FAF7F2]/80 sm:bg-white/85 rounded-2xl border border-[#3D0C15]/5 hover:border-[#C4933A]/40 transition-all shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#EBE4D5]/80 flex items-center justify-center text-base shadow-inner shrink-0">
                          {p.emoji}
                        </div>
                        <div>
                          <div className="text-[#3D0C15] font-body font-semibold text-[13px] leading-tight">{p.name}</div>
                          <div className="text-[#3D0C15]/60 font-body text-[11px]">{p.desc}</div>
                          <div className="text-[#3D0C15] font-body font-bold text-[12px] mt-0.5">{p.price}</div>
                        </div>
                      </div>
                      <Heart
                        onClick={() => toggleLike(p.id)}
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors cursor-pointer",
                          p.liked ? "fill-[#8B1E3F] text-[#8B1E3F]" : "text-[#3D0C15]/40 hover:text-[#8B1E3F]"
                        )}
                      />
                    </div>
                  ))}
                </div>

                {/* Add Wish Button */}
                <button
                  onClick={() => navigate("/create")}
                  className="w-full mt-3 py-2 bg-[#EBE4D5]/60 hover:bg-[#EBE4D5] text-[#3D0C15] font-body font-semibold text-[12px] rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> Add another wish
                </button>
              </div>
            </div>
          </div>

          {/* MOBILE ONLY CARD — flex-1 stretches to fill remaining space, aligned to bottom */}
          <div className="md:hidden flex-1 flex flex-col justify-end mt-6 min-h-0">
            <div className="w-full bg-white/95 backdrop-blur-sm rounded-3xl shadow-xl border border-[#3D0C15]/10 p-4 pt-3.5 flex flex-col h-full max-h-[500px]">
              {/* Card Header */}
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-[1.4rem] text-[#3D0C15]">My Wishlist</h2>
                <Heart className="h-4 w-4 text-[#C4933A]" />
              </div>

              <div className="flex items-center gap-2 justify-center mb-3">
                <div className="h-[1px] w-7 bg-[#C4933A]/40" />
                <span className="text-[#C4933A] text-[10px]">✻</span>
                <div className="h-[1px] w-7 bg-[#C4933A]/40" />
              </div>

              {/* Product List fills space */}
              <div className="flex flex-col gap-2.5 flex-1 justify-evenly">
                {items.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2.5 px-3 bg-[#FAF7F2]/80 rounded-2xl border border-[#3D0C15]/5 hover:border-[#C4933A]/40 transition-all shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-[36px] h-[36px] rounded-xl bg-[#EBE4D5]/80 flex items-center justify-center text-base shadow-inner shrink-0">
                        {p.emoji}
                      </div>
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="text-[#3D0C15] font-body font-semibold text-[12px] leading-tight truncate">{p.name}</div>
                        <div className="text-[#3D0C15]/60 font-body text-[10px] mt-0.5 truncate">{p.desc}</div>
                        <div className="text-[#3D0C15] font-body font-bold text-[11px] mt-0.5">{p.price}</div>
                      </div>
                    </div>
                    <Heart
                      onClick={() => toggleLike(p.id)}
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors cursor-pointer",
                        p.liked ? "fill-[#8B1E3F] text-[#8B1E3F]" : "text-[#3D0C15]/40 hover:text-[#8B1E3F]"
                      )}
                    />
                  </div>
                ))}
              </div>

              {/* Add Wish Button */}
              <button
                onClick={() => navigate("/create")}
                className="w-full mt-3 py-3 bg-[#EBE4D5]/60 hover:bg-[#EBE4D5] text-[#3D0C15] font-body font-semibold text-[13px] rounded-2xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Add another wish
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
