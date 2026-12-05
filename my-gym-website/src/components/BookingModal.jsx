import React, { useState } from 'react';
import { API_BASE_URL } from '../api';

export default function BookingModal({ isOpen, onClose, selectedItem }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    fetch(`${API_BASE_URL}/api/bookings/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name,
        email,
        phone,
        selected_item: selectedItem || 'General Booking',
      }),
    })
      .then((res) => {
        if (res.ok) {
          setSuccess(true);
          setLoading(false);
        } else {
          throw new Error('Failed to submit booking');
        }
      })
      .catch((err) => {
        console.error('Error submitting booking:', err);
        setLoading(false);
        alert('Something went wrong. Please check your backend and try again.');
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-neutral-950 border border-neutral-800 rounded-3xl max-w-md w-full p-8 relative shadow-2xl">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 text-neutral-400 hover:text-white text-xl font-bold"
        >
          &times;
        </button>

        {success ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-lime-400/10 border border-lime-400 text-lime-400 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
              ✓
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Booking Confirmed!</h3>
            <p className="text-neutral-400 text-sm mb-6">
              We have received your reservation for <span className="text-lime-400 font-bold">{selectedItem}</span>. See you at the gym!
            </p>
            <button
              onClick={() => {
                setSuccess(false);
                onClose();
              }}
              className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl uppercase tracking-wider text-sm hover:bg-lime-300 transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <div>
            <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">
              RESERVE <span className="text-lime-400">SPOT</span>
            </h3>
            <p className="text-neutral-400 text-xs mb-6">
              Securing: <span className="text-white font-semibold">{selectedItem || 'General Membership'}</span>
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. rahul@example.com"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm mt-4 disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'CONFIRM RESERVATION'}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}