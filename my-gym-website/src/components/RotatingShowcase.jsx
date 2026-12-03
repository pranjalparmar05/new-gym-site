import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';

const IMAGES = [
  {
    src: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1600&q=85',
    alt: 'Strength training session',
    tag: 'Strength & Conditioning',
  },
  {
    src: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1600&q=85',
    alt: 'High intensity workout',
    tag: 'High Intensity Burn',
  },
  {
    src: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1600&q=85',
    alt: 'Personal coaching and mobility',
    tag: 'Guided Performance',
  },
];

export default function RotatingShowcase() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % IMAGES.length);
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + IMAGES.length) % IMAGES.length);
  }, []);

  useEffect(() => {
    if (paused || isFullscreen) return;

    const timer = setInterval(handleNext, 3400);
    return () => clearInterval(timer);
  }, [paused, isFullscreen, handleNext]);

  useEffect(() => {
    if (!isFullscreen) return;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsFullscreen(false);
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, handleNext, handlePrev]);

  const getCardStyle = (index) => {
    const offset = (index - currentIndex + IMAGES.length) % IMAGES.length;

    if (offset === 0) {
      return {
        transform: 'translate3d(0px, 0px, 0px) scale(1) rotate(0deg)',
        opacity: 1,
        zIndex: 30,
      };
    }

    if (offset === 1) {
      return {
        transform: 'translate3d(24px, 14px, 0px) scale(0.95) rotate(2.5deg)',
        opacity: 0.75,
        zIndex: 20,
      };
    }

    return {
      transform: 'translate3d(48px, 28px, 0px) scale(0.9) rotate(5deg)',
      opacity: 0.4,
      zIndex: 10,
    };
  };

  const activeSlide = IMAGES[currentIndex];

  return (
    <>
      <section
        className="w-full px-4 sm:px-8 lg:px-12 py-12 bg-neutral-950 text-white"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
          <div className="w-full lg:w-1/4 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-widest text-lime-400">
              Inside Pulse
            </p>
            <h3 className="text-2xl font-bold text-white leading-snug">
              Built for daily consistency and real results.
            </h3>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Hover over the stack to pause, click a card to bring it forward, or expand full screen.
            </p>
          </div>

          <div className="w-full lg:w-3/4 pr-8 sm:pr-12 pb-8">
            <div className="relative w-full h-[320px] sm:h-[440px] lg:h-[520px]">
              {IMAGES.map((item, idx) => {
                const isFront = idx === currentIndex;

                return (
                  <div
                    key={item.src}
                    role="button"
                    tabIndex={0}
                    onClick={() => setCurrentIndex(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setCurrentIndex(idx);
                      }
                    }}
                    style={getCardStyle(idx)}
                    aria-label={`View ${item.tag}`}
                    className="absolute inset-0 rounded-2xl overflow-hidden border border-lime-400/70 bg-neutral-900 shadow-2xl transition-all duration-500 ease-out cursor-pointer will-change-transform focus:outline-none focus:ring-2 focus:ring-lime-400"
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      className="w-full h-full object-cover select-none"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/15 to-transparent" />

                    {isFront && (
                      <>
                        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4">
                          <span className="text-xs font-bold uppercase tracking-wider bg-neutral-950/85 border border-neutral-800 text-lime-400 px-3 py-1.5 rounded-full">
                            {item.tag}
                          </span>

                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                              {IMAGES.map((dot, dotIdx) => (
                                <button
                                  key={dot.src}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCurrentIndex(dotIdx);
                                  }}
                                  aria-label={`Show slide ${dotIdx + 1}`}
                                  className={`h-2 rounded-full transition-all cursor-pointer ${
                                    dotIdx === currentIndex
                                      ? 'w-6 bg-lime-400'
                                      : 'w-2 bg-neutral-400/60 hover:bg-neutral-300'
                                  }`}
                                />
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsFullscreen(true);
                              }}
                              aria-label="Open full screen"
                              className="w-9 h-9 rounded-full bg-neutral-950/85 border border-neutral-700 flex items-center justify-center text-white hover:border-lime-400 hover:text-lime-400 transition-colors cursor-pointer"
                            >
                              <Maximize2 size={16} />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePrev();
                          }}
                          aria-label="Previous image"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-neutral-950/80 border border-neutral-800 flex items-center justify-center text-white hover:border-lime-400 hover:text-lime-400 transition-colors cursor-pointer"
                        >
                          <ChevronLeft size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNext();
                          }}
                          aria-label="Next image"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-neutral-950/80 border border-neutral-800 flex items-center justify-center text-white hover:border-lime-400 hover:text-lime-400 transition-colors cursor-pointer"
                        >
                          <ChevronRight size={18} />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={() => setIsFullscreen(false)}
        >
          <div
            className="relative w-full h-full max-h-[90vh] rounded-2xl overflow-hidden border border-lime-400/60 bg-neutral-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeSlide.src}
              alt={activeSlide.alt}
              className="w-full h-full object-cover select-none"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-transparent to-neutral-950/40" />

            <div className="absolute top-4 right-4">
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                aria-label="Exit full screen"
                className="px-3.5 py-2 rounded-full bg-neutral-950/85 border border-neutral-700 flex items-center gap-2 text-xs font-bold text-white hover:border-lime-400 hover:text-lime-400 transition-colors cursor-pointer"
              >
                <Minimize2 size={15} />
                <span>CLOSE</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-neutral-950/85 border border-neutral-700 flex items-center justify-center text-white hover:border-lime-400 hover:text-lime-400 transition-colors cursor-pointer"
            >
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-neutral-950/85 border border-neutral-700 flex items-center justify-center text-white hover:border-lime-400 hover:text-lime-400 transition-colors cursor-pointer"
            >
              <ChevronRight size={22} />
            </button>

            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider bg-neutral-950/85 border border-neutral-800 text-lime-400 px-4 py-2 rounded-full">
                {activeSlide.tag}
              </span>

              <div className="flex items-center gap-2">
                {IMAGES.map((dot, dotIdx) => (
                  <button
                    key={dot.src}
                    type="button"
                    onClick={() => setCurrentIndex(dotIdx)}
                    aria-label={`Show slide ${dotIdx + 1}`}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      dotIdx === currentIndex
                        ? 'w-7 bg-lime-400'
                        : 'w-2.5 bg-neutral-400/60 hover:bg-neutral-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}