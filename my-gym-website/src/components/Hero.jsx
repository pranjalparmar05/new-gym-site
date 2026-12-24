import React, { useState, useEffect, useRef } from 'react';
import { API_BASE_URL } from '../api';

const AUTOPLAY_MS = 5200;
const TRANSITION_MS = 850;
const SLIDE_COUNT = 3;

const SLIDE_IMAGES = {
  ecosystem:
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1920&q=80',
  strongBody:
    'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=1600&q=85',
  strongerEveryday:
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1600&q=85',
};

const PAGE_ENTER_CLASSES = [
  'hero-slide-in-right',
  'hero-diagonal-page-in',
  'hero-curtain-page-in',
];

export default function Hero() {
  const [stats, setStats] = useState({
    trainers_count: 3,
    classes_count: 3,
    plans_count: 3,
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(null);
  const [transitionKey, setTransitionKey] = useState(0);

  const clearPrevTimerRef = useRef(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/stats/`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => setStats(data))
      .catch((err) => console.error('Error fetching stats:', err));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = (prev + 1) % SLIDE_COUNT;
        setPrevIndex(prev);
        setTransitionKey((k) => k + 1);

        if (clearPrevTimerRef.current) {
          clearTimeout(clearPrevTimerRef.current);
        }
        clearPrevTimerRef.current = setTimeout(() => {
          setPrevIndex(null);
        }, TRANSITION_MS);

        return next;
      });
    }, AUTOPLAY_MS);

    return () => {
      clearInterval(timer);
      if (clearPrevTimerRef.current) {
        clearTimeout(clearPrevTimerRef.current);
      }
    };
  }, []);

  const getSlideWrapperProps = (idx) => {
    const isCurrent = idx === currentIndex;
    const isPrevious = idx === prevIndex;

    if (!isCurrent && !isPrevious) {
      return null;
    }

    let animationClass = '';
    let zIndexClass = 'z-10';

    if (isCurrent && prevIndex !== null) {
      animationClass = PAGE_ENTER_CLASSES[idx];
      zIndexClass = 'z-20';
    } else if (isPrevious) {
      animationClass = 'hero-slide-out-left';
      zIndexClass = 'z-10';
    }

    return {
      isCurrent,
      key: `slide-${idx}-${isCurrent ? transitionKey : 'exit'}`,
      className: `${
        isCurrent ? 'relative' : 'absolute inset-0'
      } min-h-screen w-full overflow-hidden flex items-center justify-center pt-24 pb-28 ${zIndexClass} ${animationClass}`,
    };
  };

  const renderPageOne = () => {
    const props = getSlideWrapperProps(0);
    if (!props) return null;
    const { isCurrent, key, className } = props;

    return (
      <div key={key} aria-hidden={!isCurrent} className={`${className} bg-neutral-950`}>
        {/* Rotating Hero Background Image with Zoom Animation */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={SLIDE_IMAGES.ecosystem}
            alt=""
            className={`w-full h-full object-cover object-center opacity-30 ${
              isCurrent ? 'hero-bg-zoom' : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/75 via-neutral-950/65 to-neutral-950/90" />
        </div>

        {/* Background Glow Effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-lime-400/10 blur-[140px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center w-full">
          <div
            className={`inline-flex items-center gap-2 bg-neutral-900/90 border border-neutral-800 rounded-full px-4 py-1.5 mb-6 sm:mb-8 ${
              isCurrent ? 'hero-content-rise' : ''
            }`}
            style={isCurrent ? { animationDelay: '80ms' } : undefined}
          >
            <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
            <span className="text-xs font-bold text-neutral-300 uppercase tracking-widest">
              The Ultimate Fitness Ecosystem
            </span>
          </div>

          <h1
            className={`text-4xl sm:text-7xl font-black text-white uppercase tracking-tight mb-6 leading-none ${
              isCurrent ? 'hero-content-rise' : ''
            }`}
            style={isCurrent ? { animationDelay: '160ms' } : undefined}
          >
            FORGE YOUR <span className="text-lime-400">LIMITLESS</span> STRENGTH
          </h1>

          <p
            className={`max-w-2xl mx-auto text-neutral-300 text-base sm:text-xl mb-10 leading-relaxed ${
              isCurrent ? 'hero-content-rise' : ''
            }`}
            style={isCurrent ? { animationDelay: '240ms' } : undefined}
          >
            Push past your boundaries with world-class equipment, elite trainers, and high-octane group programming engineered for maximum transformation.
          </p>

          <div
            className={`flex flex-col sm:flex-row justify-center gap-4 mb-12 sm:mb-16 ${
              isCurrent ? 'hero-content-rise' : ''
            }`}
            style={isCurrent ? { animationDelay: '320ms' } : undefined}
          >
            <a
              href="#pricing"
              className="bg-lime-400 text-neutral-950 font-extrabold px-8 py-4 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm shadow-lg shadow-lime-400/20"
            >
              EXPLORE MEMBERSHIPS
            </a>
            <a
              href="#classes"
              className="bg-neutral-900/90 text-white border border-neutral-800 hover:border-neutral-700 font-extrabold px-8 py-4 rounded-xl transition-colors uppercase tracking-wider text-sm"
            >
              VIEW CLASSES
            </a>
          </div>

          <div
            className={`grid grid-cols-3 gap-4 max-w-2xl mx-auto border-t border-neutral-800 pt-8 ${
              isCurrent ? 'hero-content-rise' : ''
            }`}
            style={isCurrent ? { animationDelay: '400ms' } : undefined}
          >
            <div>
              <div className="text-3xl sm:text-4xl font-black text-white mb-1">
                {stats.trainers_count}+
              </div>
              <div className="text-xs text-neutral-400 uppercase tracking-widest font-semibold">
                Expert Coaches
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black text-white mb-1">
                {stats.classes_count}+
              </div>
              <div className="text-xs text-neutral-400 uppercase tracking-widest font-semibold">
                Active Classes
              </div>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-black text-white mb-1">
                {stats.plans_count}
              </div>
              <div className="text-xs text-neutral-400 uppercase tracking-widest font-semibold">
                Tier Plans
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderPageTwo = () => {
    const props = getSlideWrapperProps(1);
    if (!props) return null;
    const { isCurrent, key, className } = props;

    return (
      <div key={key} aria-hidden={!isCurrent} className={`${className} bg-[#0a0908]`}>
        {/* Full-bleed Strength Athlete Image with Left-Pan Animation */}
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={SLIDE_IMAGES.strongBody}
            alt=""
            className={`w-full h-full object-cover object-left sm:object-center opacity-75 ${
              isCurrent ? 'hero-image-pan-left' : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/75 to-[#0b0907]/95" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/60" />

          {/* Sweeping Diagonal Amber/Dark Accent Panel */}
          <div
            className={`hidden md:block absolute top-0 right-[-10%] h-full w-[58%] bg-gradient-to-br from-orange-950/65 via-[#170c04]/85 to-black/95 border-l border-orange-500/25 ${
              isCurrent ? 'hero-diagonal-sweep' : ''
            }`}
          />
          <div
            className={`hidden md:block absolute top-0 right-[42%] h-full w-24 bg-orange-500/10 blur-2xl ${
              isCurrent ? 'hero-diagonal-sweep' : ''
            }`}
          />
        </div>

        {/* Body Content Only (Right-aligned like reference 1, zero header/footer) */}
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-14 relative z-10 w-full">
          <div className="md:w-1/2 md:ml-auto text-left">
            <p
              className={`text-xs sm:text-sm font-bold uppercase tracking-[0.35em] text-neutral-300 mb-5 ${
                isCurrent ? 'hero-kinetic-right' : ''
              }`}
              style={isCurrent ? { animationDelay: '120ms' } : undefined}
            >
              SHAPE YOUR BODY
            </p>

            <h2
              className={`text-5xl sm:text-7xl lg:text-8xl font-black uppercase tracking-tight leading-[0.95] text-white mb-8 ${
                isCurrent ? 'hero-kinetic-right' : ''
              }`}
              style={isCurrent ? { animationDelay: '240ms' } : undefined}
            >
              BE <span className="text-orange-500">STRONG</span>
              <span className="block mt-2">TRAINING HARD</span>
            </h2>

            <div
              className={isCurrent ? 'hero-button-pop' : ''}
              style={isCurrent ? { animationDelay: '380ms' } : undefined}
            >
              <a
                href="#classes"
                className="inline-block bg-orange-500 hover:bg-orange-400 text-white font-extrabold px-9 py-4 text-xs sm:text-sm uppercase tracking-[0.2em] transition-colors shadow-xl shadow-orange-500/25"
              >
                GET INFO
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderPageThree = () => {
    const props = getSlideWrapperProps(2);
    if (!props) return null;
    const { isCurrent, key, className } = props;

    return (
      <div key={key} aria-hidden={!isCurrent} className={`${className} bg-[#0b0d09]`}>
        {/* Architectural Grid Background with Node Accents (No Header / No Footer) */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none overflow-hidden ${
            isCurrent ? 'hero-grid-fade' : ''
          }`}
        >
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '25% 33.333%',
            }}
          />
          <div className="absolute -top-24 -left-24 w-[440px] h-[440px] bg-lime-400/12 blur-[140px] rounded-full" />
          <div className="hidden sm:block absolute left-1/4 top-1/3 w-1.5 h-1.5 bg-white/80 -translate-x-1/2 -translate-y-1/2" />
          <div className="hidden sm:block absolute left-1/2 top-1/3 w-1.5 h-1.5 bg-white/80 -translate-x-1/2 -translate-y-1/2" />
          <div className="hidden sm:block absolute left-1/2 top-2/3 w-1.5 h-1.5 bg-white/80 -translate-x-1/2 -translate-y-1/2" />
          <div className="hidden sm:block absolute left-3/4 top-2/3 w-1.5 h-1.5 bg-white/80 -translate-x-1/2 -translate-y-1/2" />
        </div>

        {/* Split Editorial Body Content */}
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 relative z-10 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-6">
            {/* Left Typography Column with Clip-Reveal Animation */}
            <div className="lg:col-span-7 text-left">
              <div
                className={`inline-flex items-center gap-2.5 mb-5 ${
                  isCurrent ? 'hero-clip-reveal-up' : ''
                }`}
                style={isCurrent ? { animationDelay: '100ms' } : undefined}
              >
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 bg-lime-400 rotate-45 inline-block" />
                  <span className="w-1.5 h-1.5 bg-lime-400/60 rotate-45 inline-block" />
                </span>
                <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.25em] text-neutral-300">
                  TRAIN WITH PURPOSE
                </span>
              </div>

              <h2 className="text-5xl sm:text-7xl lg:text-[6.2rem] font-black uppercase tracking-tight leading-[0.92] mb-9">
                <span
                  className={`block text-lime-400 ${
                    isCurrent ? 'hero-clip-reveal-up' : ''
                  }`}
                  style={isCurrent ? { animationDelay: '220ms' } : undefined}
                >
                  STRONGER
                </span>
                <span
                  className={`block text-white mt-1 ${
                    isCurrent ? 'hero-clip-reveal-up' : ''
                  }`}
                  style={isCurrent ? { animationDelay: '340ms' } : undefined}
                >
                  EVERYDAY
                </span>
              </h2>

              <div
                className={isCurrent ? 'hero-clip-reveal-up' : ''}
                style={isCurrent ? { animationDelay: '460ms' } : undefined}
              >
                <a
                  href="#pricing"
                  className="inline-flex items-center bg-neutral-900/95 hover:bg-neutral-800 border border-neutral-800 border-l-4 border-l-lime-400 text-white font-extrabold px-8 py-4 text-xs sm:text-sm uppercase tracking-[0.2em] transition-colors shadow-xl"
                >
                  VIEW MEMBERSHIP
                </a>
              </div>
            </div>

            {/* Right Athlete Portrait Column with Glide-In Animation */}
            <div className="lg:col-span-5 relative flex justify-center lg:justify-end">
              <div
                className={`relative w-full max-w-md lg:max-w-none h-[320px] sm:h-[440px] lg:h-[540px] overflow-hidden rounded-2xl border border-neutral-800/80 bg-neutral-900/40 ${
                  isCurrent ? 'hero-athlete-glide' : ''
                }`}
                style={isCurrent ? { animationDelay: '180ms' } : undefined}
              >
                <img
                  src={SLIDE_IMAGES.strongerEveryday}
                  alt="Athlete training with weights"
                  className="w-full h-full object-cover object-center grayscale contrast-125"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d09] via-transparent to-[#0b0d09]/40" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0b0d09]/70 via-transparent to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      id="home"
      className="relative min-h-screen w-full overflow-hidden bg-neutral-950 border-b border-neutral-800"
    >
      <div className="relative min-h-screen w-full">
        {renderPageOne()}
        {renderPageTwo()}
        {renderPageThree()}
      </div>
    </section>
  );
}
