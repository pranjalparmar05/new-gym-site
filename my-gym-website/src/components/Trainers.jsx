import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

export default function Trainers({ onBookTrainer }) {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch data from Django API
    fetch(`${API_BASE_URL}/api/trainers/`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        setTrainers(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Error fetching trainers:', error);
        setLoading(false);
      });
  }, []);

  return (
    <section id="trainers" className="py-20 bg-neutral-950 border-b border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight mb-4">
            EXPERT <span className="text-lime-400">TRAINERS</span>
          </h2>
          <p className="text-neutral-400 text-base sm:text-lg">
            Train alongside certified elite coaches committed to pushing your performance limits safely.
          </p>
        </div>

        {loading ? (
          <div className="text-center text-neutral-400 py-10">Loading trainers from database...</div>
        ) : trainers.length === 0 ? (
          <div className="text-center text-neutral-400 py-10">
            No trainers found. Add them via the Django Admin panel at{' '}
            <a href={`${API_BASE_URL}/admin/`} target="_blank" rel="noreferrer" className="text-lime-400 underline">
              Django Admin
            </a>.
          </div>
        ) : (
          /* Trainers Grid */
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {trainers.map((trainer) => (
              <div
                key={trainer.id}
                className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden hover:border-lime-400/50 transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
              >
                <div>
                  {/* Trainer Image Banner */}
                  <div className="relative h-72 overflow-hidden bg-neutral-800">
                    <img
                      src={trainer.image_url}
                      alt={trainer.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-neutral-900 via-neutral-900/20 to-transparent" />
                    
                    {/* Experience Badge */}
                    <span className="absolute top-4 right-4 bg-neutral-950/80 backdrop-blur-md text-lime-400 text-xs font-bold px-3 py-1.5 rounded-lg border border-neutral-800 uppercase tracking-wider">
                      {trainer.experience}
                    </span>
                  </div>

                  {/* Trainer Info */}
                  <div className="p-6">
                    <h3 className="text-2xl font-bold text-white mb-1">
                      {trainer.name}
                    </h3>
                    <p className="text-lime-400 text-xs font-bold uppercase tracking-wider mb-4">
                      {trainer.role}
                    </p>
                    <p className="text-neutral-400 text-sm mb-6 leading-relaxed">
                      {trainer.bio}
                    </p>

                    {/* Specialties Pills */}
                    <div className="flex flex-wrap gap-2 mb-6">
                      {Array.isArray(trainer.specialties) && trainer.specialties.map((spec, idx) => (
                        <span
                          key={idx}
                          className="bg-neutral-950 text-neutral-300 text-[11px] font-medium px-3 py-1 rounded-md border border-neutral-800"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Button */}
                <div className="p-6 pt-0">
                  <button
                    onClick={() => onBookTrainer && onBookTrainer(`1-on-1 Session with ${trainer.name}`)}
                    className="w-full bg-lime-400 text-neutral-950 font-bold py-3 rounded-xl hover:bg-lime-300 transition-colors text-sm uppercase tracking-wider"
                  >
                    BOOK 1-ON-1 SESSION
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}