import React from 'react';
import { Iphone16Pro } from './lightswind/iphone16-pro';
import { HeroAppSimulator } from './hero/HeroAppSimulator';
import heroBg from '@/assets/hero-bg-new.jpg';
import heroBgTablet from '@/assets/hero-bg-new-tablet.png';
import heroBgMobile from '@/assets/hero-bg-new-mobille.png';
import { useNavigate } from 'react-router-dom';

export const HeroDemo: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div id="hero" className="relative w-full h-auto min-h-[720px] sm:min-h-[550px] sm:h-[calc(100vh-118px)] md:min-h-[435px] md:h-[calc(100vh-128px)] lg:h-[calc(100vh-128px)] xl:min-h-[505px] xl:h-[calc(100vh-128px)] 2xl:min-h-[680px] 2xl:h-[calc(100vh-130px)] mt-[56px] sm:mt-[64px] md:mt-[76px] bg-[#FAF7F2] overflow-hidden font-['Inter']">
      {/* Desktop & Tablet Background (640px+) */}
      <img
        src={heroBg}
        alt="Background Desktop"
        className="hidden sm:block absolute inset-0 w-full h-full object-cover object-[center_bottom]"
      />
      {/* Mobile Background (<640px) */}
      <img
        src={heroBgMobile}
        alt="Background Mobile"
        className="block sm:hidden absolute inset-0 w-full h-full object-cover object-[center_bottom]"
      />

      {/* Lightswind iPhone 16 Pro Mockup with Video */}
      <div
        className="absolute z-[15] hidden sm:block -translate-y-1/2 sm:right-[15%] sm:w-[160px] md:right-[18%] md:w-[168px] lg:right-[30%] lg:w-[190px] xl:right-[27.5%] xl:w-[225px] 2xl:right-[26%] 2xl:w-[280px]"
        style={{ top: 'calc(50% + 7px)' }}
      >
        <Iphone16Pro
          finish="black"
          showIsland={true}
          showStatusBar={true}
          glassReflection={false}
          shadow={true}
          time="9:41"
        >
          <HeroAppSimulator />
        </Iphone16Pro>
      </div>

      {/* Hero Content Layer */}
      <div className="relative sm:absolute inset-0 z-10 flex flex-col justify-start sm:justify-center pt-24 sm:pt-0 pb-8 sm:pb-0 items-center sm:items-start text-center sm:text-left px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-24 max-w-2xl xl:max-w-3xl 2xl:max-w-5xl">

        <h1 className="font-display text-[1.85rem] sm:text-[2rem] md:text-[2.25rem] lg:text-[2.85rem] xl:text-[clamp(3.1rem,4.2vh,3.85rem)] 2xl:text-[clamp(3.7rem,5.4vh,4.5rem)] text-[#3D0C15] leading-[1.05] xl:leading-[1.07] 2xl:leading-[1.06] tracking-tight mb-1.5 sm:mb-2 xl:mb-2.5 2xl:mb-3.5">
          Finally, get<br />
          exactly what<br className="hidden sm:inline" /> you asked for.
        </h1>

        <p className="text-[#3D0C15]/75 font-body text-[13.5px] sm:text-[13.5px] md:text-[14px] xl:text-[clamp(14.5px,1.8vh,16.5px)] 2xl:text-[clamp(16px,2vh,18px)] leading-[1.4] sm:leading-[1.5] 2xl:leading-[1.55] max-w-[340px] sm:max-w-[270px] md:max-w-[310px] lg:max-w-[320px] xl:max-w-[330px] 2xl:max-w-[420px] mt-2 sm:mt-3 xl:mt-3.5 2xl:mt-5 font-medium mx-auto sm:mx-0 px-2 sm:px-0">
          Create your own wish list and<br className="hidden sm:inline" /> never get a duplicate gift again.
        </p>

        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 sm:gap-4 mt-3 sm:mt-5 xl:mt-6 2xl:mt-8 w-full sm:w-auto">
          <button 
            onClick={() => navigate('/create')}
            className="h-[40px] sm:h-[46px] md:h-[48px] xl:h-[clamp(48px,6vh,58px)] 2xl:h-[clamp(54px,6.8vh,64px)] bg-[#3D0C15] hover:bg-[#2A060B] text-[#FAF7F2] font-body font-bold text-[10px] sm:text-[12px] xl:text-[clamp(12px,1.5vh,14px)] 2xl:text-[clamp(13.5px,1.7vh,15px)] tracking-[0.14em] uppercase px-5 sm:px-7 xl:px-9 2xl:px-11 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer border border-[#C4933A]/30"
          >
            Create My List
          </button>
        </div>

        {/* Mobile iPhone Mockup (Clean balanced gap below button) */}
        <div className="block sm:hidden mt-6 mb-2 w-[215px] z-[15]">
          <Iphone16Pro
            finish="black"
            showIsland={true}
            showStatusBar={true}
            glassReflection={false}
            shadow={true}
            time="9:41"
          >
            <HeroAppSimulator />
          </Iphone16Pro>
        </div>
      </div>
    </div>
  );
};
