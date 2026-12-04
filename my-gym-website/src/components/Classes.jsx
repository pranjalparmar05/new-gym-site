import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

export default function Classes({ onBookClass }) {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Strength', 'HIIT', 'Boxing'];

  useEffect(() => {
    setLoading(true);
    const url = selectedCategory === 'All'
      ? `${API_BASE_URL}/api/classes/`
      : `${API_BASE_URL}/api/classes/?category=${selectedCategory}`;

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setClasses(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching classes:', err);
        setLoading(false);
      });
  }, [selectedCategory]);

  return (
    <section id="classes" className="py-20 bg-neutral-950 border-b border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight mb-4">
            FEATURED <span className="text-lime-400">CLASSES</span>
          </h2>
          <p className="text-neutral-400 text-base sm:text-lg">
            High-octane group training sessions engineered for results. Pick your discipline and reserve your spot.
          </p>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap justify-center gap-2 mt-8">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                  selectedCategory === cat
                    ? 'bg-lime-400 text-neutral-950 shadow-lg shadow-lime-400/20'
                    : 'bg-neutral-900 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center text-neutral-400 py-12">Loading classes from database...</div>
        ) : classes.length === 0 ? (
          <div className="text-center text-neutral-400 py-12">
            No classes found for this category. Add them via{' '}
            <a href={`${API_BASE_URL}/admin/`} target="_blank" rel="noreferrer" className="text-lime-400 underline">
              Django Admin
            </a>.
          </div>
        ) : (
          /* Classes Grid */
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {classes.map((gymClass) => (
              <div
                key={gymClass.id}
                className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 flex flex-col justify-between hover:border-lime-400/50 transition-all duration-300 group hover:-translate-y-1"
              >
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <span className="bg-neutral-950 text-lime-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-neutral-800 uppercase tracking-wider">
                      {gymClass.category}
                    </span>
                    <span className="text-neutral-400 text-xs font-medium bg-neutral-950 px-3 py-1.5 rounded-lg border border-neutral-800">
                      {gymClass.level}
                    </span>
                  </div>

                  <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-lime-400 transition-colors">
                    {gymClass.title}
                  </h3>

                  <p className="text-neutral-400 text-sm mb-6 leading-relaxed">
                    {gymClass.description}
                  </p>

                  <div className="space-y-2 mb-8 border-t border-b border-neutral-800 py-4 text-xs text-neutral-300">
                    <div className="flex justify-between">
                      <span className="text-neutral-500 uppercase tracking-wider font-semibold">Time:</span>
                      <span className="font-bold text-white">{gymClass.time} ({gymClass.duration})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-500 uppercase tracking-wider font-semibold">Coach:</span>
                      <span className="font-bold text-lime-400">{gymClass.trainer_name}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onBookClass(gymClass.title)}
                  className="w-full bg-neutral-950 text-white border border-neutral-800 hover:border-lime-400 hover:text-lime-400 font-bold py-3 rounded-xl transition-all text-sm uppercase tracking-wider"
                >
                  BOOK CLASS SPOT
                </button>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}