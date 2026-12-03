import React, { useState } from 'react';
import { Search, User, UserPlus, UserCheck } from 'lucide-react';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    const token = localStorage.getItem('token');
    
    // Fetch profiles matching the search query
    fetch(`fetch(`${API_BASE_URL}/api/stats/`)/api/profiles/search/?q=${encodeURIComponent(query)}`, {
      headers: {
        'Authorization': token ? `Token ${token}` : undefined
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setResults(data);
        } else {
          setResults([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error searching profiles:', err);
        setLoading(false);
      });
  };

  const handleToggleFollow = (profileId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please login to follow users.');
      return;
    }

    fetch(`fetch(`${API_BASE_URL}/api/stats/`)/api/profiles/${profileId}/follow/`, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${token}`
      }
    })
      .then((res) => res.json())
      .then((data) => {
        // Update the specific user's follow state and follower count in the results list
        setResults((prevResults) =>
          prevResults.map((profile) => {
            if (profile.id === profileId) {
              return {
                ...profile,
                is_following: data.is_following,
                followers_count: data.followers_count
              };
            }
            return profile;
          })
        );
      })
      .catch((err) => console.error('Error toggling follow:', err));
  };

  const currentLoggedInUser = localStorage.getItem('username');

  return (
    <div className="max-w-xl mx-auto px-4 py-8 text-white pb-32">
      
      {/* Search Input Bar */}
      <form onSubmit={handleSearch} className="relative mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search fitness users by username..."
          className="w-full bg-neutral-900 border border-neutral-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-lime-400 shadow-lg transition-colors"
        />
        <Search className="absolute left-4 top-4 text-neutral-500" size={20} />
        <button 
          type="submit" 
          className="absolute right-2 top-2 bg-lime-400 text-neutral-950 font-bold px-4 py-2 rounded-xl text-xs hover:bg-lime-300 transition-colors"
        >
          Search
        </button>
      </form>

      {/* Results Section */}
      {loading ? (
        <div className="text-center text-neutral-500 py-12 text-sm">Searching users...</div>
      ) : results.length === 0 ? (
        <div className="text-center text-neutral-600 py-12 text-sm">
          {query ? 'No users found.' : 'Type a username to discover fitness members.'}
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((profile) => {
            const isSelf = profile.username === currentLoggedInUser;

            return (
              <div 
                key={profile.id} 
                className="flex items-center justify-between p-4 bg-neutral-900/80 border border-neutral-800/80 rounded-2xl backdrop-blur-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-neutral-800 border border-neutral-700 overflow-hidden flex items-center justify-center">
                    {profile.avatar_url ? (
                      <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User size={20} className="text-lime-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">{profile.username}</h3>
                    <p className="text-xs text-neutral-400">{profile.followers_count || 0} followers</p>
                  </div>
                </div>

                {/* Follow / Unfollow Button (Hidden for self) */}
                {!isSelf && (
                  <button
                    onClick={() => handleToggleFollow(profile.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      profile.is_following
                        ? 'bg-neutral-800 text-white hover:bg-neutral-700 border border-neutral-700'
                        : 'bg-lime-400 text-neutral-950 hover:bg-lime-300'
                    }`}
                  >
                    {profile.is_following ? (
                      <>
                        <UserCheck size={14} /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus size={14} /> Follow
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}