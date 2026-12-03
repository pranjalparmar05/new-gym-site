import React from 'react';

const LOGO_URL =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTS2cH_dlonFTvncgz39puBfA7TDalCim7WwQJ2pWJVN-bdYwtYWEuoqug&s=10';

export default function Navbar({ username, onLogout, onOpenAuth }) {
  return (
    <nav className="fixed top-0 left-0 right-0 z-40 bg-neutral-950/80 backdrop-blur-md border-b border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Logo */}
        <a href="#home" className="flex items-center gap-2.5 shrink-0">
          <img
            src={LOGO_URL}
            alt="Bhavnagar Fitness Factory Logo"
            className="w-9 h-9 rounded-lg object-cover border border-neutral-700"
          />
          <span className="text-sm sm:text-lg font-black text-white uppercase tracking-wider leading-tight">
            BHAVNAGAR <span className="text-lime-400">FITNESS FACTORY</span>
          </span>
        </a>

        {/* Nav Links */}
        <div className="hidden lg:flex items-center gap-8 text-xs font-bold uppercase tracking-widest text-neutral-300">
          <a href="#home" className="hover:text-lime-400 transition-colors">Home</a>
          <a href="#classes" className="hover:text-lime-400 transition-colors">Classes</a>
          <a href="#pricing" className="hover:text-lime-400 transition-colors">Pricing</a>
          <a href="#trainers" className="hover:text-lime-400 transition-colors">Trainers</a>
          <a href="#calculators" className="hover:text-lime-400 transition-colors">Calculators</a>
        </div>

        {/* Auth Actions */}
        <div className="shrink-0">
          {username ? (
            <div className="flex items-center gap-3 sm:gap-4">
              <span className="hidden sm:inline text-xs font-bold text-lime-400 uppercase tracking-wider">
                Hi, {username}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="bg-neutral-900 border border-neutral-800 text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider hover:border-neutral-700 transition-colors"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="bg-lime-400 text-neutral-950 px-4 sm:px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-lime-300 transition-colors shadow-lg shadow-lime-400/10"
            >
              Login / Register
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}