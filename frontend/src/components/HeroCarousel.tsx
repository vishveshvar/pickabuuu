import React, { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/utils";
import { HeroSlide1 } from "./hero/HeroSlide1";
import { HeroSlide2 } from "./hero/HeroSlide2";
import { HeroSlide3 } from "./hero/HeroSlide3";
import { HeroSlide4 } from "./hero/HeroSlide4";
import { HeroSlide5 } from "./hero/HeroSlide5";
import { HeroSlide6 } from "./hero/HeroSlide6";

export function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const [slideHeight, setSlideHeight] = useState<number | 'auto'>('auto');
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);

  const slides = [
    {
      id: "s1",
      theme: "dark",
      component: <HeroSlide1 />
    },
    {
      id: "s2",
      theme: "light",
      component: <HeroSlide2 />
    },
    {
      id: "s3",
      theme: "light",
      component: <HeroSlide3 />
    },
    {
      id: "s4",
      theme: "light",
      component: <HeroSlide4 />
    },
    {
      id: "s5",
      theme: "light",
      component: <HeroSlide5 />
    },
    {
      id: "s6",
      theme: "light",
      component: <HeroSlide6 />
    }
  ];

  const totalSlides = slides.length;

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  // Auto slide paused as requested (manual dot click & touch swipe navigation only)
  // useEffect(() => {
  //   const timer = setInterval(() => {
  //     setCurrentSlide((prev) => (prev + 1) % totalSlides);
  //   }, 6500);
  //   return () => clearInterval(timer);
  // }, [totalSlides]);

  // Touch swipe support for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 40) {
      nextSlide();
    } else if (diff < -40) {
      prevSlide();
    }
    touchStartX.current = 0;
    touchEndX.current = 0;
  };

  const activeTheme = slides[currentSlide].theme;

  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    
    const updateHeight = () => {
      // On mobile (less than 768px), explicitly use the height of Slide 1 to set container height for ALL slides.
      if (window.innerWidth < 768) {
        const slide1El = document.getElementById('slide-1-content');
        if (slide1El) {
          let h = slide1El.offsetHeight;
          // Force minimum heights on larger mobile screens to ensure space for tall images
          if (window.innerWidth >= 375 && window.innerWidth < 410) {
            h = Math.max(h, 680);
          } else if (window.innerWidth >= 410) {
            h = Math.max(h, 740);
          }
          setSlideHeight(h);
          
          // Setup ResizeObserver to watch for height changes on Slide 1
          if (resizeObserver) {
            resizeObserver.disconnect();
          }
          resizeObserver = new ResizeObserver((entries) => {
            for (let entry of entries) {
              if (entry.target === slide1El) {
                let rh = (entry.target as HTMLElement).offsetHeight;
                if (window.innerWidth >= 375 && window.innerWidth < 410) {
                  rh = Math.max(rh, 680);
                } else if (window.innerWidth >= 410) {
                  rh = Math.max(rh, 740);
                }
                setSlideHeight(rh);
              }
            }
          });
          resizeObserver.observe(slide1El);
        }
      } else {
        setSlideHeight('auto');
        if (resizeObserver) {
          resizeObserver.disconnect();
        }
      }
    };
    
    // Initial measurement
    updateHeight();
    
    // Allow image loads to trigger height updates
    const timer = setTimeout(updateHeight, 100);
    
    window.addEventListener('resize', updateHeight);
    return () => {
      window.removeEventListener('resize', updateHeight);
      clearTimeout(timer);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, []); // Only run once on mount

  return (
    <section
      aria-label="Hero Carousel"
      className={cn(
        "relative w-full md:min-h-[500px] md:h-[calc(100vh-136px)] mt-[56px] sm:mt-[64px] md:mt-[76px] overflow-hidden p-0 m-0 transition-all duration-800",
        activeTheme === "dark" ? "bg-[#2A060B]" : "bg-[#FAF7F2]"
      )}
      style={slideHeight !== 'auto' ? { height: slideHeight } : undefined}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Carousel Viewport */}
      <div 
        className="w-full h-full relative overflow-hidden"
      >
        {/* Carousel Track */}
        <div
          className="flex w-full h-full transition-transform duration-800 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform items-stretch"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              ref={(el) => (slideRefs.current[idx] = el)}
              className="w-full flex-shrink-0 flex-[0_0_100%] h-auto md:h-full flex flex-col relative p-0 m-0"
              aria-hidden={idx !== currentSlide}
            >
              {slide.component}
            </div>
          ))}
        </div>
      </div>

      {/* Navigation Indicators / Dots */}
      <div className="absolute bottom-8 md:bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 z-30 pointer-events-auto">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => goToSlide(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className={cn(
              "h-2 rounded-full transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C4933A]",
              idx === currentSlide
                ? "bg-[#C4933A] w-7 shadow-sm"
                : activeTheme === "dark"
                  ? "bg-white/30 hover:bg-white/50 w-2"
                  : "bg-[#3D0C15]/30 hover:bg-[#3D0C15]/50 w-2"
            )}
          />
        ))}
      </div>
    </section>
  );
}
