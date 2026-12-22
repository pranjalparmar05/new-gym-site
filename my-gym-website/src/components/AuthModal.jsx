import React, { useState } from 'react';
import { API_BASE_URL } from '../api';

export default function AuthModal({
  isOpen,
  onClose,
  onAuthSuccess,
  initialResetParams = null,
  onClearResetParams,
}) {
  const hasResetParams = Boolean(initialResetParams?.uid && initialResetParams?.token);
  const [mode, setMode] = useState(hasResetParams ? 'reset' : 'login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetUid] = useState(initialResetParams?.uid || '');
  const [resetToken] = useState(initialResetParams?.token || '');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setShowPassword(false);
    setError('');
    setSuccessMessage('');
  };

  const handleClose = () => {
    if (mode === 'reset' && onClearResetParams) {
      onClearResetParams();
    }
    setShowPassword(false);
    setError('');
    setSuccessMessage('');
    onClose();
  };

  const parseJsonSafe = async (res) => {
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return {};
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (mode === 'forgot') {
      setLoading(true);
      fetch(`${API_BASE_URL}/api/password-reset/request/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
        .then(async (res) => {
          const data = await parseJsonSafe(res);
          if (!res.ok) {
            throw new Error(data.error || 'Unable to send password reset email.');
          }
          return data;
        })
        .then((data) => {
          setLoading(false);
          setSuccessMessage(
            data.message ||
              'If an account with that email exists, a password reset link has been sent.'
          );
        })
        .catch((err) => {
          setError(err.message);
          setLoading(false);
        });
      return;
    }

    if (mode === 'reset') {
      if (newPassword !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setLoading(true);
      fetch(`${API_BASE_URL}/api/password-reset/confirm/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: resetUid,
          token: resetToken,
          new_password: newPassword,
        }),
      })
        .then(async (res) => {
          const data = await parseJsonSafe(res);
          if (!res.ok) {
            throw new Error(data.error || 'Unable to reset password.');
          }
          return data;
        })
        .then((data) => {
          setLoading(false);
          setNewPassword('');
          setConfirmPassword('');
          if (onClearResetParams) {
            onClearResetParams();
          }
          setMode('login');
          setSuccessMessage(
            data.message || 'Password reset successful. You can now log in.'
          );
        })
        .catch((err) => {
          setError(err.message);
          setLoading(false);
        });
      return;
    }

    if (mode === 'register') {
      setLoading(true);
      fetch(`${API_BASE_URL}/api/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          password,
        }),
      })
        .then(async (res) => {
          const data = await parseJsonSafe(res);
          if (!res.ok) {
            throw new Error(
              data.error || Object.values(data)[0] || 'Registration failed.'
            );
          }
          return data;
        })
        .then((data) => {
          localStorage.setItem('token', data.token);
          localStorage.setItem('username', data.username);
          setLoading(false);
          onAuthSuccess(data.username);
          handleClose();
        })
        .catch((err) => {
          setError(err.message);
          setLoading(false);
        });
      return;
    }

    // Login flow
    setLoading(true);
    fetch(`${API_BASE_URL}/api/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password }),
    })
      .then(async (res) => {
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          throw new Error(
            data.error || Object.values(data)[0] || 'Authentication failed'
          );
        }
        return data;
      })
      .then((data) => {
        localStorage.setItem('token', data.token);
        localStorage.setItem('username', data.username);
        setLoading(false);
        onAuthSuccess(data.username);
        handleClose();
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
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-6 right-6 text-neutral-400 hover:text-white text-xl font-bold"
        >
          &times;
        </button>

        {/* Tabs or Reset Header */}
        {(mode === 'login' || mode === 'register') ? (
          <div className="flex gap-4 mb-6 border-b border-neutral-800 pb-4">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`font-bold text-sm pb-2 border-b-2 transition-all ${
                mode === 'login'
                  ? 'border-lime-400 text-lime-400'
                  : 'border-transparent text-neutral-400'
              }`}
            >
              LOGIN
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`font-bold text-sm pb-2 border-b-2 transition-all ${
                mode === 'register'
                  ? 'border-lime-400 text-lime-400'
                  : 'border-transparent text-neutral-400'
              }`}
            >
              REGISTER
            </button>
          </div>
        ) : (
          <div className="mb-6 border-b border-neutral-800 pb-4">
            <h3 className="font-bold text-sm text-lime-400 uppercase tracking-wider">
              {mode === 'forgot' ? 'FORGOT PASSWORD' : 'SET NEW PASSWORD'}
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              {mode === 'forgot'
                ? 'Enter your registered email address to receive a password reset link.'
                : 'Choose a new password for your account.'}
            </p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 text-red-400 text-xs rounded-xl">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 bg-lime-400/10 border border-lime-400/40 text-lime-300 text-xs rounded-xl">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(mode === 'login' || mode === 'register') && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                {mode === 'login' ? 'Username or Email' : 'Username'}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={mode === 'login' ? 'e.g. rahul_fit or email' : 'e.g. rahul_fit'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
                required
              />
            </div>
          )}

          {(mode === 'register' || mode === 'forgot') && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                Email Address
              </label>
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

          {(mode === 'login' || mode === 'register') && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-lime-400 hover:text-lime-300 transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 pr-16 text-white focus:border-lime-400 outline-none text-sm transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400 hover:text-white transition-colors"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
          )}

          {mode === 'reset' && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm transition-colors"
                  required
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm mt-4 disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'LOGIN TO ACCOUNT'
              : mode === 'register'
              ? 'CREATE ACCOUNT'
              : mode === 'forgot'
              ? 'SEND RESET LINK'
              : 'UPDATE PASSWORD'}
          </button>

          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-semibold text-neutral-400 hover:text-white pt-1 transition-colors"
            >
              Back to Login
            </button>
          )}
        </form>

      </div>
    </div>
  );
}
