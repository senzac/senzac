"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

export type Slide = {
  id: string;
  imageUrl: string;
  mobileUrl: string | null;
  href: string | null;
};

export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [playing, setPlaying] = useState(true);
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  // Shob banner-er mobile chhobi thakle phone-e lomba (4:5), na hole 4:3
  const allMobile = slides.every((s) => !!s.mobileUrl);

  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(
    () => setIndex((i) => (i - 1 + count) % count),
    [count]
  );

  useEffect(() => {
    if (count < 2 || !playing || hover) return;
    const timer = setInterval(next, 6000);
    return () => clearInterval(timer);
  }, [count, playing, hover, next, index]);

  function onTouchStart(e: React.TouchEvent) {
    touchX.current = e.touches[0].clientX;
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touchX.current;
    touchX.current = null;
    if (start === null || count < 2) return;
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) > 40) {
      if (dx < 0) next();
      else prev();
    }
  }

  return (
    <section
      className={`relative w-full overflow-hidden bg-foreground md:h-[calc(100svh-7rem)] md:max-h-[860px] md:min-h-[440px] ${
        allMobile ? "aspect-[4/5]" : "aspect-[4/3]"
      }`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-label="Featured banners"
    >
      {slides.map((slide, i) => {
        const active = i === index;
        return (
          <div
            key={slide.id}
            aria-hidden={!active}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              active ? "z-10 opacity-100" : "z-0 opacity-0"
            }`}
          >
            <picture>
              {slide.mobileUrl && (
                <source media="(max-width: 767px)" srcSet={slide.mobileUrl} />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.imageUrl}
                alt="SENZAC banner"
                className={`h-full w-full object-cover ease-out ${
                  active
                    ? "scale-[1.05] duration-[9000ms] transition-transform"
                    : "scale-100 duration-1000 transition-transform"
                }`}
                loading={i === 0 ? "eager" : "lazy"}
                draggable={false}
              />
            </picture>
            {slide.href && active && (
              <Link
                href={slide.href}
                className="absolute inset-0"
                aria-label="Open banner link"
              />
            )}
          </div>
        );
      })}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous banner"
            className="absolute left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black backdrop-blur transition hover:bg-white md:flex"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next banner"
            className="absolute right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black backdrop-blur transition hover:bg-white md:flex"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 md:bottom-6">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              className="flex h-6 w-6 items-center justify-center text-white"
            >
              {playing ? (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                  <rect x="2" y="1" width="3" height="10" />
                  <rect x="7" y="1" width="3" height="10" />
                </svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                  <path d="M3 1l8 5-8 5z" />
                </svg>
              )}
            </button>
            <div className="flex gap-2">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Go to banner ${i + 1}`}
                  className="py-2"
                >
                  <span
                    className={`block h-[3px] rounded-full transition-all duration-500 ${
                      i === index ? "w-8 bg-white" : "w-4 bg-white/50"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}