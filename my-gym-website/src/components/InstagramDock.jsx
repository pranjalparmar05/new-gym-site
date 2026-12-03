import React from 'react';
import { Home, Grid, Plus, Search, User } from 'lucide-react'; // Make sure lucide-react is installed, or use standard SVGs

export default function InstagramDock({ activeTab, setActiveTab, onOpenAddPost }) {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-full px-6 py-3 shadow-2xl flex items-center gap-6 sm:gap-8">
      
      {/* Home Button */}
      <button 
        onClick={() => setActiveTab('home')} 
        className="text-white hover:text-lime-400 transition-colors"
        title="Home"
      >
        <Home size={22} />
      </button>

      {/* Feed / Posts Button */}
      <button 
        onClick={() => setActiveTab('feed')} 
        className="text-neutral-400 hover:text-lime-400 transition-colors"
        title="Feed"
      >
        <Grid size={22} />
      </button>

      {/* Add / Create Post Button (Highlighted with Yellow/Lime Circle) */}
      <button 
        onClick={onOpenAddPost}
        className="bg-lime-400 text-neutral-950 w-11 h-11 rounded-full flex items-center justify-center font-bold hover:bg-lime-300 shadow-lg shadow-lime-400/20 hover:scale-105 transition-all"
        title="Create Post"
      >
        <Plus size={24} strokeWidth={3} />
      </button>

      {/* Search Button */}
      <button 
        onClick={() => setActiveTab('search')} 
        className="text-neutral-400 hover:text-lime-400 transition-colors"
        title="Search"
      >
        <Search size={22} />
      </button>

      {/* Profile Button */}
      <button 
        onClick={() => setActiveTab('profile')} 
        className="text-neutral-400 hover:text-lime-400 transition-colors"
        title="Profile"
      >
        <User size={22} />
      </button>

    </div>
  );
}