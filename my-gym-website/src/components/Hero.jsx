import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { API_BASE_URL } from '../api';

const AUTOPLAY_MS = 5500;
const TRANSITION_MS = 750;

export default function Hero() {
  const [stats, setStats] = useState({
    trainers_count: 3,
    classes_count: 3,
    plans_count: 3,
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(null);
  const [direction, setDirection] = useState('right');
  const [transitionKey, setTransitionKey] = useState(0);
  const [paused, setPaused] = useState(false);

  const touchStartXRef = useRef(null);
  const clearPrevTimerRef = useRef(null);

  const slides = [
    {
      id: 'ecosystem',
      image:
        'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1920&q=80',
      tag: 'The Ultimate Fitness Ecosystem',
      titleStart: 'FORGE YOUR ',
      titleHighlight: 'LIMITLESS',
      titleEnd: ' STRENGTH',
      subtitle:
        'Push past your boundaries with world-class equipment, elite trainers, and high-octane group programming engineered for maximum transformation.',
      primaryCta: { label: 'EXPLORE MEMBERSHIPS', href: '#pricing' },
      secondaryCta: { label: 'VIEW CLASSES', href: '#classes' },
      metrics: [
        { value: `${stats.trainers_count}+`, label: 'Expert Coaches' },
        { value: `${stats.classes_count}+`, label: 'Active Classes' },
        { value: `${stats.plans_count}`, label: 'Tier Plans' },
      ],
    },
    {
      id: 'training',
      image:
        'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1920&q=80',
      tag: 'High-Octane Group Sessions',
      titleStart: 'TRAIN ',
      titleHighlight: 'HARDER',
      titleEnd: ' EVERY SINGLE DAY',
      subtitle:
        'From heavy strength blocks to explosive HIIT and boxing circuits, every workout is structured to push endurance, power, and discipline.',
      primaryCta: { label: 'BOOK A CLASS', href: '#classes' },
      secondaryCta: { label: 'MEET TRAINERS', href: '#trainers' },
      metrics: [
        { value: `${stats.classes_count}+`, label: 'Daily Programs' },
        { value: '60 MIN', label: 'Pro Sessions' },
        { value: 'ALL LEVELS', label: 'Beginner To Pro' },
      ],
    },
    {
      id: 'coaching',
      image:
        'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1920&q=80',
      tag: 'Personal Coaching & Nutrition',
      titleStart: 'TRANSFORM BODY AND ',
      titleHighlight: 'MINDSET',
      titleEnd: '',
      subtitle:
        'Track your BMI, daily calorie targets, and body metrics while working 1-on-1 with certified coaches who tailor every plan to your goals.',
      primaryCta: { label: 'MEET OUR COACHES', href: '#trainers' },
      secondaryCta: { label: 'CALCULATORS', href: '#calculators' },
      metrics: [
        { value: `${stats.trainers_count}+`, label: 'Pro Trainers' },
        { value: '100%', label: 'Custom Focus' },
        { value: '24/7', label: 'Member Feed' },
      ],
    },
  ];

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/stats/`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setStats(data))
      .catch((err) => console.error('Error fetching stats:', err));
  }, []);

  const goToSlide = useCallback(
    (nextIdx, forcedDirection = null) => {
      const normalized = (nextIdx + slides.length) % slides.length;
      if (normalized === currentIndex) return;

      const resolvedDirection =
        forcedDirection || (normalized > currentIndex ? 'right' : 'left');

      setPrevIndex(currentIndex);
      setCurrentIndex(normalized);
      setDirection(resolvedDirection);
      setTransitionKey((k) => k + 1);

      if (clearPrevTimerRef.current) {
        clearTimeout(clearPrevTimerRef.current);
      }
      clearPrevTimerRef.current = setTimeout(() => {
        setPrevIndex(null);
      }, TRANSITION_MS);
    },
    [currentIndex, slides.length]
  );

  const handleNext = useCallback(() => {
    goToSlide(currentIndex + 1, 'right');
  }, [currentIndex, goToSlide]);

  const handlePrev = useCallback(() => {
    goToSlide(currentIndex - 1, 'left');
  }, [currentIndex, goToSlide]);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(handleNext, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [paused, handleNext]);

  useEffect(() => {
    return () => {
      if (clearPrevTimerRef.current) {
        clearTimeout(clearPrevTimerRef.current);
      }
    };
  }, []);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < 50) return;
    if (deltaX < 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  return (
    <section
      id="home"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative min-h-screen w-full overflow-hidden bg-neutral-950 border-b border-neutral-800"
    >
      {/* Full-Page Horizontal Slider Track */}
      <div className="relative min-h-screen w-full">
        {slides.map((slide, idx) => {
          const isCurrent = idx === currentIndex;
          const isPrevious = idx === prevIndex;

          if (!isCurrent && !isPrevious) {
            return null;
          }

          let animationClass = '';
          let zIndexClass = 'z-10';

          if (isCurrent && prevIndex !== null) {
            animationClass =
              direction === 'right'
                ? 'hero-slide-in-right'
                : 'hero-slide-in-left';
            zIndexClass = 'z-20';
          } else if (isPrevious) {
            animationClass =
              direction === 'right'
                ? 'hero-slide-out-left'
                : 'hero-slide-out-right';
            zIndexClass = 'z-10';
          }

          return (
            <div
              key={`${slide.id}-${isCurrent ? transitionKey : 'exit'}`}
              aria-hidden={!isCurrent}
              className={`${
                isCurrent ? 'relative' : 'absolute inset-0'
              } min-h-screen w-full flex items-center justify-center pt-24 pb-36 sm:pb-32 ${zIndexClass} ${animationClass}`}
            >
              {/* Slide Background Image + Zoom */}
              <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
                <img
                  src={slide.image}
                  alt=""
                  className={`w-full h-full object-cover object-center opacity-35 ${
                    isCurrent ? 'hero-bg-zoom' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/90 via-neutral-950/65 to-neutral-950/85" />
                <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/75 via-transparent to-neutral-950/95" />
              </div>

              {/* Ambient Lime Glow */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-lime-400/10 blur-[140px] rounded-full pointer-events-none" />

              {/* Slide Content */}
              <div className="max-w-7xl mx-auto px-6 sm:px-14 lg:px-16 relative z-10 text-center w-full">
                <div
                  className={`inline-flex items-center gap-2 bg-neutral-900/90 border border-neutral-800 rounded-full px-4 py-1.5 mb-5 sm:mb-7 ${
                    isCurrent ? 'hero-content-rise' : ''
                  }`}
                  style={isCurrent ? { animationDelay: '80ms' } : undefined}
                >
                  <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
                  <span className="text-xs font-bold text-neutral-300 uppercase tracking-widest">
                    {slide.tag}
                  </span>
                </div>

                <h1
                  className={`text-3xl sm:text-6xl lg:text-7xl font-black text-white uppercase tracking-tight mb-5 sm:mb-6 leading-none ${
                    isCurrent ? 'hero-content-rise' : ''
                  }`}
                  style={isCurrent ? { animationDelay: '160ms' } : undefined}
                >
                  {slide.titleStart}
                  <span className="text-lime-400">{slide.titleHighlight}</span>
                  {slide.titleEnd}
                </h1>

                <p
                  className={`max-w-2xl mx-auto text-neutral-300 text-sm sm:text-xl mb-8 sm:mb-10 leading-relaxed ${
                    isCurrent ? 'hero-content-rise' : ''
                  }`}
                  style={isCurrent ? { animationDelay: '240ms' } : undefined}
                >
                  {slide.subtitle}
                </p>

                <div
                  className={`flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 mb-10 sm:mb-12 ${
                    isCurrent ? 'hero-content-rise' : ''
                  }`}
                  style={isCurrent ? { animationDelay: '320ms' } : undefined}
                >
                  <a
                    href={slide.primaryCta.href}
                    className="bg-lime-400 text-neutral-950 font-extrabold px-8 py-4 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm shadow-lg shadow-lime-400/20"
                  >
                    {slide.primaryCta.label}
                  </a>
                  <a
                    href={slide.secondaryCta.href}
                    className="bg-neutral-900/90 text-white border border-neutral-800 hover:border-neutral-700 font-extrabold px-8 py-4 rounded-xl transition-colors uppercase tracking-wider text-sm"
                  >
                    {slide.secondaryCta.label}
                  </a>
                </div>

                <div
                  className={`grid grid-cols-3 gap-4 max-w-2xl mx-auto border-t border-neutral-800/90 pt-7 ${
                    isCurrent ? 'hero-content-rise' : ''
                  }`}
                  style={isCurrent ? { animationDelay: '400ms' } : undefined}
                >
                  {slide.metrics.map((metric) => (
                    <div key={metric.label}>
                      <div className="text-2xl sm:text-4xl font-black text-white mb-1">
                        {metric.value}
                      </div>
                      <div className="text-[11px] sm:text-xs text-neutral-400 uppercase tracking-widest font-semibold">
                        {metric.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Left / Right Full-Page Slide Controls */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Previous hero slide"
        className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-neutral-950/75 border border-neutral-800 flex items-center justify-center text-white hover:border-lime-400 hover:text-lime-400 transition-all cursor-pointer backdrop-blur-sm"
      >
        <ChevronLeft size={22} />
      </button>

      <button
        type="button"
        onClick={handleNext}
        aria-label="Next hero slide"
        className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-neutral-950/75 border border-neutral-800 flex items-center justify-center text-white hover:border-lime-400 hover:text-lime-400 transition-all cursor-pointer backdrop-blur-sm"
      >
        <ChevronRight size={22} />
      </button>

      {/* Bottom 3-Page Slide Indicators (positioned above bottom dock) */}
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2 rounded-full bg-neutral-950/70 border border-neutral-800/80 backdrop-blur-md">
        {slides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => goToSlide(idx, idx > currentIndex ? 'right' : 'left')}
              aria-label={`Go to slide ${idx + 1}: ${slide.tag}`}
              className="group flex items-center gap-2 cursor-pointer"
            >
              <span
                className={`text-[11px] font-bold tracking-wider transition-colors ${
                  isActive ? 'text-lime-400' : 'text-neutral-500 group-hover:text-neutral-300'
                }`}
              >
                0{idx + 1}
              </span>
              <span className="relative h-1.5 w-8 sm:w-12 rounded-full bg-neutral-800 overflow-hidden">
                {isActive && (
                  <span
                    key={`${currentIndex}-${paused ? 'paused' : 'play'}`}
                    className={`absolute inset-0 bg-lime-400 rounded-full ${
                      paused ? '' : 'hero-progress-fill'
                    }`}
                    style={
                      paused
                        ? undefined
                        : { animationDuration: `${AUTOPLAY_MS}ms` }
                    }
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
