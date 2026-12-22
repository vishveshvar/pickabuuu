import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import heroBgSlide6 from "@/assets/hero_bg_slide_6.webp";
import heroBgSlide6MobileImg from "@/assets/hero section ref bg/slide_6_mobile.png";

export function HeroSlide6() {
  const navigate = useNavigate();

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
        .bg-slide-6 {
          background-color: #FAF7F2;
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .bg-slide-6 {
            background-image: url(${heroBgSlide6});
            background-size: auto 100%;
            background-position: calc(100% + 105px) center;
            background-repeat: no-repeat;
          }
        }
        @media (min-width: 1024px) {
          .bg-slide-6 {
            background-image: linear-gradient(to right, #FAF7F2 20%, transparent 50%), url(${heroBgSlide6});
            background-size: auto 100%;
            background-position: right center;
            background-repeat: no-repeat;
          }
        }
      `}} />
      <div className="w-full h-full bg-[#FAF7F2] flex flex-col justify-start md:justify-center relative overflow-hidden bg-slide-6">
        <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:block pt-32 md:pt-0 pb-16 md:pb-0 h-full flex-1">

          {/* TEXT SECTION — explicitly moved up with pt-1, larger text & spacing */}
          <div className="flex flex-col items-center text-center md:text-left pt-1 md:pt-0 md:grid md:grid-cols-2 lg:grid-cols-[1.15fr_0.85fr] md:gap-10 md:items-center md:h-full">

            <div className="flex flex-col items-center md:items-start w-full md:py-6">

              {/* Height matched to Slide 1 Star (24px + 12px margin = 36px) */}
              <div className="mb-3 flex items-center justify-center md:justify-start gap-1.5 text-[#C4933A] font-body text-[11px] sm:text-[12px] font-bold tracking-[0.18em] uppercase h-[24px]">
                <Sparkles className="h-3.5 w-3.5" />
                It's this simple
              </div>

              <h1 className="font-display text-[2.6rem] sm:text-[3rem] md:text-[3.2rem] text-[#3D0C15] leading-[1.05] tracking-tight mb-2">
                Make a wish.<br />
                Send it.<br className="hidden sm:inline" />
                <span className="italic text-[#C4933A]">Receive it.</span>
              </h1>

              <p className="text-[#3D0C15]/75 font-body text-[16px] sm:text-[17px] md:text-[15.5px] leading-[1.5] max-w-[440px] mt-4 sm:mt-5 font-medium mx-auto md:mx-0 px-2 sm:px-0">
                Build one wishlist for any celebration. Share one link and receive exactly what you want—without duplicate gifts.
              </p>

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-6 sm:mt-7 w-full sm:w-auto">
                <button
                  onClick={() => navigate("/create")}
                  className="h-[52px] bg-[#3D0C15] hover:bg-[#2A060B] text-[#FAF7F2] font-body font-bold text-[12.5px] sm:text-[13px] tracking-[0.14em] uppercase px-8 rounded-xl transition-all shadow-md flex items-center justify-center gap-2.5 cursor-pointer border border-[#C4933A]/30"
                >
                  Make my wishlist
                </button>
              </div>

            </div>

            {/* RIGHT COLUMN — empty spacer (bg image takes over for tablet and laptop) */}
            <div className="relative w-full h-full hidden md:block pointer-events-none md:-mr-8 lg:mr-0">
            </div>
          </div>

          {/* MOBILE ONLY IMAGE — centered between button and dots */}
          <div className="md:hidden flex-1 flex items-center justify-center py-4 min-h-0 -mx-4">
            <img 
              src={heroBgSlide6MobileImg} 
              alt="Wishlist preview" 
              className="w-[70%] max-w-[220px] sm:max-w-[260px] h-auto object-contain" 
            />
          </div>

        </div>
      </div>
    </>
  );
}
