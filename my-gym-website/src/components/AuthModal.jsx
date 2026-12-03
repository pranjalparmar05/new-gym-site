import React, { useState } from 'react';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const endpoint = isLogin 
      ? 'fetch(`${API_BASE_URL}/api/stats/`)/api/login/' 
      : 'fetch(`${API_BASE_URL}/api/stats/`)/api/register/';
    
    const payload = isLogin 
      ? { username, password } 
      : { username, password, email };

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || Object.values(data)[0] || 'Authentication failed');
        return data;
      })
      .then((data) => {
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.username);
        setLoading(false);
        onAuthSuccess(data.username);
        onClose();
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-neutral-950 border border-neutral-800 rounded-3xl max-w-md w-full p-8 relative shadow-2xl">
        
        {/* Close Button */}
        <button onClick={onClose} className="absolute top-6 right-6 text-neutral-400 hover:text-white text-xl font-bold">
          &times;
        </button>

        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-neutral-800 pb-4">
          <button 
            onClick={() => { setIsLogin(true); setError(''); }} 
            className={`font-bold text-sm pb-2 border-b-2 transition-all ${isLogin ? 'border-lime-400 text-lime-400' : 'border-transparent text-neutral-400'}`}
          >
            LOGIN
          </button>
          <button 
            onClick={() => { setIsLogin(false); setError(''); }} 
            className={`font-bold text-sm pb-2 border-b-2 transition-all ${!isLogin ? 'border-lime-400 text-lime-400' : 'border-transparent text-neutral-400'}`}
          >
            REGISTER
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 text-red-400 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Username</label>
            <input 
              type="text" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              placeholder="e.g. rahul_fit"
              className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
              required 
            />
          </div>

          {!isLogin && (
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
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="••••••••"
              className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
              required 
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm mt-4 disabled:opacity-50"
          >
            {loading ? 'Please wait...' : (isLogin ? 'LOGIN TO ACCOUNT' : 'CREATE ACCOUNT')}
          </button>
        </form>

      </div>
    </div>
  );
}