import React, { useState } from 'react';
import { API_BASE_URL } from '../api';

export default function PaymentModal({ isOpen, onClose, plan, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  // Return immediately if modal is closed or plan is not selected
  if (!isOpen || !plan) return null;

  // This function MUST ONLY run when the user manually clicks "PAY & ACTIVATE"
  const handleFakePayment = (e) => {
    e.preventDefault(); // Prevents any form auto-submission
    setLoading(true);
    setError('');

    const token = localStorage.getItem('token');

    if (!token) {
      setError('You must be logged in to activate a plan.');
      setLoading(false);
      return;
    }

    fetch(`${API_BASE_URL}/api/subscriptions/`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Token ${token}`
      },
      body: JSON.stringify({
        plan_name: plan.name,
        amount: plan.monthly_price,
        payment_method: 'Fake UPI / Card',
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.non_field_errors?.[0] || 
            data.detail || 
            data.error || 
            'Payment processing failed.'
          );
        }
        return data;
      })
      .then((data) => {
        setReceipt(data);
        setLoading(false);
        if (onSuccess) onSuccess(plan);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  const handleCloseModal = () => {
    setReceipt(null);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-neutral-950 border border-neutral-800 rounded-3xl max-w-md w-full p-8 relative shadow-2xl">
        
        <button 
          onClick={handleCloseModal} 
          className="absolute top-6 right-6 text-neutral-400 hover:text-white text-xl font-bold"
        >
          &times;
        </button>

        {receipt ? (
          <div className="text-center">
            <div className="w-16 h-16 bg-lime-400/10 border border-lime-400 text-lime-400 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
              ✓
            </div>
            <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Payment Successful!</h3>
            <p className="text-neutral-400 text-xs mb-6">Here is your official fee receipt.</p>

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 text-left space-y-3 mb-6 text-xs">
              <div className="flex justify-between border-b border-neutral-800 pb-2">
                <span className="text-neutral-500 uppercase font-semibold">Receipt No:</span>
                <span className="text-lime-400 font-bold">{receipt.receipt_number}</span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-2">
                <span className="text-neutral-500 uppercase font-semibold">Plan Selected:</span>
                <span className="text-white font-bold">{receipt.plan_name}</span>
              </div>
              <div className="flex justify-between border-b border-neutral-800 pb-2">
                <span className="text-neutral-500 uppercase font-semibold">Amount Paid:</span>
                <span className="text-white font-bold">₹{receipt.amount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500 uppercase font-semibold">Payment Mode:</span>
                <span className="text-white font-bold">{receipt.payment_method}</span>
              </div>
            </div>

            <button
              onClick={handleCloseModal}
              className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl uppercase tracking-wider text-sm hover:bg-lime-300 transition-colors"
            >
              Done & Close
            </button>
          </div>
        ) : (
          <div>
            <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">
              SECURE <span className="text-lime-400">CHECKOUT</span>
            </h3>
            <p className="text-neutral-400 text-xs mb-6">
              Selected Tier: <span className="text-white font-bold">{plan.name}</span> — <span className="text-lime-400 font-bold">₹{plan.monthly_price}/mo</span>
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 text-red-400 text-xs rounded-xl">
                {error}
              </div>
            )}

            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 mb-6 text-xs text-neutral-300 space-y-2">
              <div className="font-bold text-white uppercase tracking-wider mb-1">Simulated Gateway</div>
              <p className="text-neutral-400">Sandbox mode active. No actual charges will be made.</p>
            </div>

            <button
              type="button"
              onClick={handleFakePayment}
              disabled={loading}
              className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm disabled:opacity-50"
            >
              {loading ? 'Processing Payment...' : `PAY ₹${plan.monthly_price} & ACTIVATE`}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}