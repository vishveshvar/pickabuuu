import { useNavigate } from "react-router-dom";
import { Heart, Lock, Users } from "lucide-react";
import heroBgSlide5 from "@/assets/hero_bg_slide_5.webp";
import heroBgSlide5MobileImg from "@/assets/hero section ref bg/slide_5_mobile.png";

export function HeroSlide5() {
  const navigate = useNavigate();

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        .bg-slide-5 {
          background-color: #FAF7F2;
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .bg-slide-5 {
            background-image: url(${heroBgSlide5});
            background-size: auto 100%;
            background-position: calc(100% + 140px) center;
            background-repeat: no-repeat;
          }
        }
        @media (min-width: 1024px) {
          .bg-slide-5 {
            background-image: linear-gradient(to right, #FAF7F2 20%, transparent 50%), url(${heroBgSlide5});
            background-size: auto 100%;
            background-position: right center;
            background-repeat: no-repeat;
          }
        }
      `}} />
      <div className="w-full h-full bg-[#FAF7F2] flex flex-col justify-start md:justify-center relative overflow-hidden bg-slide-5">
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
              Two people.<br />
              One wishlist.
            </h1>

            <p className="text-[#3D0C15]/75 font-body text-[16px] sm:text-[17px] md:text-[15.5px] leading-[1.5] max-w-[420px] mt-4 sm:mt-5 font-medium mx-auto md:mx-0 px-2 sm:px-0">
              Build your celebration list together, from every store you both love.
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-6 sm:mt-7 w-full sm:w-auto">
              <button
                onClick={() => navigate("/create")}
                className="h-[52px] bg-[#3D0C15] hover:bg-[#2A060B] text-[#FAF7F2] font-body font-bold text-[12.5px] sm:text-[13px] tracking-[0.14em] uppercase px-8 rounded-xl transition-all shadow-md flex items-center justify-center gap-2.5 cursor-pointer border border-[#C4933A]/30"
              >
                Create our list
              </button>
            </div>

          </div>

          {/* RIGHT COLUMN — empty spacer (bg image takes over for tablet and laptop) */}
          <div className="relative w-full h-full hidden md:block pointer-events-none md:-mr-8 lg:mr-0">
          </div>
        </div>

        {/* MOBILE ONLY IMAGE — aligned to bottom, full-bleed with seamless bottom background blend */}
        <div className="md:hidden flex-1 flex items-end justify-center py-1 min-h-0 -mx-4">
          <div className="relative w-[135%] max-w-[580px] min-[330px]:max-w-[435px] min-[420px]:max-w-[380px] sm:max-w-[500px] flex flex-col items-center">
            <img 
              src={heroBgSlide5MobileImg} 
              alt="Wishlist preview" 
              className="w-full h-auto object-contain scale-[1.25] origin-bottom translate-y-20 sm:translate-y-48" 
            />
          </div>
        </div>

      </div>
    </div>
    </>
  );
}
