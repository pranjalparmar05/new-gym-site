import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../api';

export default function Membership({ onSelectPlan, onRequireLogin, activatedPlans = [] }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/membership-plans/`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setPlans(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching plans:', err);
        setLoading(false);
      });
  }, []);

  const handlePlanClick = (plan) => {
    const token = localStorage.getItem('token');
    if (!token) {
      onRequireLogin();
    } else {
      onSelectPlan(plan);
    }
  };

  return (
    <section id="pricing" className="py-20 bg-neutral-950 border-b border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight mb-4">
            MEMBERSHIP <span className="text-lime-400">TIERS</span>
          </h2>
          <p className="text-neutral-400 text-base sm:text-lg">
            Choose the ultimate plan that fits your lifestyle. No hidden fees. Cancel anytime.
          </p>
        </div>

        {loading ? (
          <div className="text-center text-neutral-400 py-12">Loading membership tiers...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {plans.map((plan) => {
              const isActivated = activatedPlans.includes(plan.name);

              return (
                <div
                  key={plan.id}
                  className={`bg-neutral-900 border rounded-3xl p-8 flex flex-col justify-between relative transition-all duration-300 hover:-translate-y-1 ${
                    plan.is_popular ? 'border-lime-400 shadow-xl shadow-lime-400/5' : 'border-neutral-800'
                  }`}
                >
                  {plan.is_popular && !isActivated && (
                    <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-lime-400 text-neutral-950 text-xs font-black uppercase px-4 py-1 rounded-full tracking-widest">
                      Most Popular
                    </span>
                  )}

                  <div>
                    <h3 className="text-2xl font-black text-white uppercase mb-2">{plan.name}</h3>
                    <p className="text-neutral-400 text-xs mb-6">{plan.tagline}</p>

                    <div className="text-4xl font-black text-white mb-6">
                      ₹{plan.monthly_price} <span className="text-xs font-normal text-neutral-400">/month</span>
                    </div>

                    <ul className="space-y-3 mb-8 border-t border-b border-neutral-800 py-6 text-xs text-neutral-300">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <span className="text-lime-400 font-bold">✓</span> {feature}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => !isActivated && handlePlanClick(plan)}
                    disabled={isActivated}
                    className={`w-full font-bold py-3.5 rounded-xl uppercase tracking-wider text-sm transition-all ${
                      isActivated
                        ? 'bg-neutral-800 text-lime-400 cursor-default border border-lime-400/30'
                        : plan.is_popular
                        ? 'bg-lime-400 text-neutral-950 hover:bg-lime-300 shadow-lg shadow-lime-400/20'
                        : 'bg-neutral-950 text-white border border-neutral-800 hover:border-lime-400 hover:text-lime-400'
                    }`}
                  >
                    {isActivated ? 'PLAN ACTIVATED' : 'SELECT PLAN'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}