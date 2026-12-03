import React, { useState, useEffect } from 'react';

const BG_IMAGES = [
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1920&q=80',
  'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1920&q=80',
];

export default function BackgroundSlideshow({ images = BG_IMAGES, intervalMs = 4500 }) {
  const slides = images && images.length > 0 ? images : BG_IMAGES;
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [slides.length, intervalMs]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-neutral-950"
    >
      {slides.map((src, idx) => {
        const isActive = idx === activeIndex;

        return (
          <img
            key={src}
            src={src}
            alt=""
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-25 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        );
      })}

      {/* Dark overlay so text, cards, and buttons stay easy to read */}
      <div className="absolute inset-0 bg-gradient-to-b from-neutral-950/75 via-neutral-950/65 to-neutral-950/85" />
    </div>
  );
}