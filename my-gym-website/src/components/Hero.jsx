import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

const LOGO_URL =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTS2cH_dlonFTvncgz39puBfA7TDalCim7WwQJ2pWJVN-bdYwtYWEuoqug&s=10';

const HERO_BG_IMAGES = [
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1920&q=80',
];

export default function Hero() {
  const [stats, setStats] = useState({
    trainers_count: 3,
    classes_count: 3,
    plans_count: 3,
  });
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/stats/`)
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch((err) => console.error('Error fetching stats:', err));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % HERO_BG_IMAGES.length);
    }, 4500);

    return () => clearInterval(timer);
  }, []);

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center bg-neutral-950/60 pt-20 pb-16 overflow-hidden border-b border-neutral-800"
    >
      {/* Rotating Hero Background Images */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        {HERO_BG_IMAGES.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt=""
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out ${
              idx === bgIndex ? 'opacity-25 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/75 via-neutral-950/60 to-neutral-950/85" />
      </div>

      {/* Background Glow Effect */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-lime-400/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
        {/* Brand Logo & Name */}
        <div className="inline-flex items-center gap-3 bg-neutral-900/90 border border-neutral-800 rounded-2xl px-4 py-2 mb-6 shadow-lg">
          <img
            src={LOGO_URL}
            alt="Bhavnagar Fitness Factory Logo"
            className="w-10 h-10 rounded-xl object-cover border border-neutral-700"
          />
          <span className="text-sm sm:text-base font-black tracking-wider uppercase text-white">
            BHAVNAGAR <span className="text-lime-400">FITNESS FACTORY</span>
          </span>
        </div>

        {/* Top Tag */}
        <div className="block mb-8">
          <div className="inline-flex items-center gap-2 bg-neutral-900/90 border border-neutral-800 rounded-full px-4 py-1.5">
            <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
            <span className="text-xs font-bold text-neutral-300 uppercase tracking-widest">
              The Ultimate Fitness Ecosystem
            </span>
          </div>
        </div>

        {/* Main Title */}
        <h1 className="text-4xl sm:text-7xl font-black text-white uppercase tracking-tight mb-6 leading-none">
          FORGE YOUR <span className="text-lime-400">LIMITLESS</span> STRENGTH
        </h1>

        {/* Subtitle */}
        <p className="max-w-2xl mx-auto text-neutral-300 text-base sm:text-xl mb-10 leading-relaxed">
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
            className="bg-neutral-900/90 text-white border border-neutral-800 hover:border-neutral-700 font-extrabold px-8 py-4 rounded-xl transition-colors uppercase tracking-wider text-sm"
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
    </section>
  );
}