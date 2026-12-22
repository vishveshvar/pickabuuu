import { useNavigate } from "react-router-dom";
import { ChevronRight, Lock, ShoppingBag, ShieldCheck } from "lucide-react";
import heroBgSlide4 from "@/assets/hero_bg_slide_4.webp";
import heroBgSlide4MobileImg from "@/assets/hero section ref bg/slide_4_mobile.png";

export function HeroSlide4() {
  const navigate = useNavigate();

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .bg-slide-4 {
          background-color: #FAF7F2;
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .bg-slide-4 {
            background-image: url(${heroBgSlide4});
            background-size: auto 105%;
            background-position: calc(100% + 130px) center;
            background-repeat: no-repeat;
          }
        }
        @media (min-width: 1024px) {
          .bg-slide-4 {
            background-image: linear-gradient(to right, #FAF7F2 20%, transparent 50%), url(${heroBgSlide4});
            background-size: auto 100%;
            background-position: right center;
            background-repeat: no-repeat;
          }
        }
      `}} />
      <div className="w-full h-full bg-[#FAF7F2] flex flex-col justify-start md:justify-center relative overflow-hidden bg-slide-4">
        <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:block pt-32 md:pt-0 pb-16 md:pb-0 h-full flex-1">
        
        {/* TEXT SECTION — explicitly moved up with pt-1, larger text & spacing */}
        <div className="flex flex-col items-center text-center md:text-left pt-1 md:pt-0 md:grid md:grid-cols-2 lg:grid-cols-[1.1fr_0.9fr] md:gap-10 md:items-center md:h-full">
          
          <div className="flex flex-col items-center md:items-start w-full md:py-6">
            
            {/* Star */}
            <div className="text-[#C4933A] mb-3 flex justify-center md:justify-start w-full">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
              </svg>
            </div>
            
            <h1 className="font-display text-[2.6rem] sm:text-[3rem] md:text-[3.2rem] text-[#3D0C15] leading-[1.05] tracking-tight mb-2">
              Get what you want.<br />
              Without having to ask.
            </h1>

            <p className="text-[#3D0C15]/75 font-body text-[16px] sm:text-[17px] md:text-[15.5px] leading-[1.5] max-w-[420px] mt-4 sm:mt-5 font-medium mx-auto md:mx-0 px-2 sm:px-0">
              Build one thoughtful wishlist and share it when the moment feels right.
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-6 sm:mt-7 w-full sm:w-auto">
              <button
                onClick={() => navigate("/create")}
                className="h-[52px] bg-[#3D0C15] hover:bg-[#2A060B] text-[#FAF7F2] font-body font-bold text-[12.5px] sm:text-[13px] tracking-[0.14em] uppercase px-8 rounded-xl transition-all shadow-md flex items-center justify-center gap-2.5 cursor-pointer border border-[#C4933A]/30"
              >
                Create my wishlist <ChevronRight className="h-4 w-4 text-[#FAF7F2]" />
              </button>
            </div>

          </div>

          {/* RIGHT COLUMN — empty spacer (bg image takes over for tablet and laptop) */}
          <div className="relative w-full h-full hidden md:block pointer-events-none md:-mr-8 lg:mr-0">
          </div>
        </div>

        {/* MOBILE ONLY IMAGE — zoomed, pulled upwards, shifted left so right side isn't hidden, aligned to bottom */}
        <div className="md:hidden flex-1 flex items-end justify-center min-[505px]:justify-end -mt-12 sm:-mt-16 py-1 min-h-0 -mx-6 overflow-visible">
          <img 
            src={heroBgSlide4MobileImg} 
            alt="Wishlist preview" 
            className="w-[122%] max-w-[540px] min-[330px]:max-w-[390px] min-[410px]:max-w-[460px] sm:max-w-[480px] h-auto object-contain scale-[1.08] -translate-x-6 min-[410px]:translate-x-1 min-[505px]:translate-x-0 origin-bottom translate-y-24 min-[410px]:translate-y-32 sm:translate-y-40" 
          />
        </div>

      </div>
    </div>
    </>
  );
}
