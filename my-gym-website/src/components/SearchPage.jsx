import React, { useState, useEffect, useRef } from 'react';
import { Search, User, UserPlus, UserCheck, X } from 'lucide-react';
import { API_BASE_URL } from '../api';

function HighlightedUsername({ username, query }) {
  const trimmed = query.trim();
  if (!trimmed) return username;

  const lowerName = username.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const matchIndex = lowerName.indexOf(lowerQuery);
  if (matchIndex === -1) return username;

  const before = username.slice(0, matchIndex);
  const match = username.slice(matchIndex, matchIndex + trimmed.length);
  const after = username.slice(matchIndex + trimmed.length);

  return (
    <>
      {before}
      <span className="text-lime-400">{match}</span>
      {after}
    </>
  );
}

export default function SearchPage({ onSelectProfile }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [brokenAvatars, setBrokenAvatars] = useState({});
  const abortRef = useRef(null);

  const runSearch = (rawQuery) => {
    const trimmed = rawQuery.trim();
    if (abortRef.current) {
      abortRef.current.abort();
    }

    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    const token = localStorage.getItem('token');

    fetch(`${API_BASE_URL}/api/profiles/search/?q=${encodeURIComponent(trimmed)}`, {
      signal: controller.signal,
      headers: {
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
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
        if (err.name === 'AbortError') return;
        console.error('Error searching profiles:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      setResults([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      runSearch(trimmed);
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    runSearch(query);
  };

  const handleToggleFollow = (profileId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please login to follow users.');
      return;
    }

    fetch(`${API_BASE_URL}/api/profiles/${profileId}/follow/`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setResults((prevResults) =>
          prevResults.map((profile) => {
            if (profile.id === profileId) {
              return {
                ...profile,
                is_following: data.is_following,
                followers_count: data.followers_count,
              };
            }
            return profile;
          })
        );
      })
      .catch((err) => console.error('Error toggling follow:', err));
  };

  const currentLoggedInUser = localStorage.getItem('username');
  const hasQuery = Boolean(query.trim());

  return (
    <div className="max-w-xl mx-auto px-4 py-8 text-white pb-32">
      <form onSubmit={handleSearch} className="relative mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search fitness users by username..."
          className="w-full bg-neutral-900 border border-neutral-800 rounded-2xl py-3.5 pl-12 pr-28 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-lime-400 shadow-lg transition-colors"
        />
        <Search className="absolute left-4 top-4 text-neutral-500" size={20} />
        {hasQuery && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-20 top-3.5 text-neutral-400 hover:text-white p-0.5 transition-colors"
          >
            <X size={18} />
          </button>
        )}
        <button
          type="submit"
          className="absolute right-2 top-2 bg-lime-400 text-neutral-950 font-bold px-4 py-2 rounded-xl text-xs hover:bg-lime-300 transition-colors"
        >
          Search
        </button>
      </form>

      {loading && results.length === 0 ? (
        <div className="text-center text-neutral-500 py-12 text-sm">Searching users...</div>
      ) : results.length === 0 ? (
        <div className="text-center text-neutral-600 py-12 text-sm">
          {hasQuery ? 'No users found.' : 'Type a username to discover fitness members.'}
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((profile) => {
            const isSelf = profile.username === currentLoggedInUser;

            return (
              <div
                key={profile.id}
                onClick={() => onSelectProfile?.(profile)}
                className="flex items-center justify-between p-4 bg-neutral-900/80 border border-neutral-800/80 hover:border-lime-400/50 rounded-2xl backdrop-blur-sm cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-neutral-800 border border-neutral-700 overflow-hidden flex items-center justify-center">
                    {profile.avatar_url && !brokenAvatars[profile.id] ? (
                      <img
                        src={profile.avatar_url}
                        alt={profile.username}
                        onError={() =>
                          setBrokenAvatars((prev) => ({ ...prev, [profile.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={20} className="text-lime-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-white">
                      <HighlightedUsername username={profile.username} query={query} />
                    </h3>
                    <p className="text-xs text-neutral-400">{profile.followers_count || 0} followers</p>
                  </div>
                </div>

                {!isSelf && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleFollow(profile.id);
                    }}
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