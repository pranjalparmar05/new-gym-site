import React, { useState, useEffect } from 'react';

export default function Hero() {
  const [stats, setStats] = useState({
    trainers_count: 3,
    classes_count: 3,
    plans_count: 3,
  });

  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/stats/')
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch((err) => console.error('Error fetching stats:', err));
  }, []);

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center bg-neutral-950 pt-20 pb-16 overflow-hidden border-b border-neutral-800">
      
      {/* Background Glow Effect */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-lime-400/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
        
        {/* Top Tag */}
        <div className="inline-flex items-center gap-2 bg-neutral-900 border border-neutral-800 rounded-full px-4 py-1.5 mb-8">
          <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
          <span className="text-xs font-bold text-neutral-300 uppercase tracking-widest">
            The Ultimate Fitness Ecosystem
          </span>
        </div>

        {/* Main Title */}
        <h1 className="text-4xl sm:text-7xl font-black text-white uppercase tracking-tight mb-6 leading-none">
          FORGE YOUR <span className="text-lime-400">LIMITLESS</span> STRENGTH
        </h1>

        {/* Subtitle */}
        <p className="max-w-2xl mx-auto text-neutral-400 text-base sm:text-xl mb-10 leading-relaxed">
          Push past your boundaries with world-class equipment, elite trainers, and high-octane group programming engineered for maximum transformation.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row justify-center gap-4 mb-16">
          <a
            href="#pricing"
            className="bg-lime-400 text-neutral-950 font-extrabold px-8 py-4 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm shadow-lg shadow-lime-400/20"
          >
            EXPLORE MEMBERSHIPS
          </a>
          <a
            href="#classes"
            className="bg-neutral-900 text-white border border-neutral-800 hover:border-neutral-700 font-extrabold px-8 py-4 rounded-xl transition-colors uppercase tracking-wider text-sm"
          >
            VIEW CLASSES
          </a>
        </div>

        {/* Live Database Stats Counter */}
        <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto border-t border-neutral-800 pt-8">
          <div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-1">
              {stats.trainers_count}+
            </div>
            <div className="text-xs text-neutral-500 uppercase tracking-widest font-semibold">
              Expert Coaches
            </div>
          </div>
          <div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-1">
              {stats.classes_count}+
            </div>
            <div className="text-xs text-neutral-500 uppercase tracking-widest font-semibold">
              Active Classes
            </div>
          </div>
          <div>
            <div className="text-3xl sm:text-4xl font-black text-white mb-1">
              {stats.plans_count}
            </div>
            <div className="text-xs text-neutral-500 uppercase tracking-widest font-semibold">
              Tier Plans
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}