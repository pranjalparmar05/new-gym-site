import React, { useState, useEffect } from 'react';
import { X, User, UserPlus, UserCheck } from 'lucide-react';
import { API_BASE_URL } from '../api';

export default function FollowListModal({
  isOpen,
  onClose,
  profileId,
  type,
  title,
  onSelectProfile = null,
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [brokenAvatars, setBrokenAvatars] = useState({});
  const currentLoggedInUser = localStorage.getItem('username');

  useEffect(() => {
    if (!isOpen || !profileId || !type) return;

    setLoading(true);
    const token = localStorage.getItem('token');

    fetch(`${API_BASE_URL}/api/profiles/${profileId}/${type}/`, {
      headers: {
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setUsers(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        console.error(`Error fetching ${type}:`, err);
        setUsers([]);
        setLoading(false);
      });
  }, [isOpen, profileId, type]);

  const handleToggleFollow = (targetProfileId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please login to follow users.');
      return;
    }

    fetch(`${API_BASE_URL}/api/profiles/${targetProfileId}/follow/`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === targetProfileId
              ? { ...u, is_following: data.is_following, followers_count: data.followers_count }
              : u
          )
        );
      })
      .catch((err) => console.error('Error toggling follow:', err));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[75vh]">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-neutral-800">
          <h3 className="font-bold text-sm uppercase tracking-wider text-white">{title}</h3>
          <button type="button" onClick={onClose} className="text-neutral-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {loading ? (
            <p className="text-center text-neutral-500 text-sm py-8">Loading...</p>
          ) : users.length === 0 ? (
            <p className="text-center text-neutral-500 text-sm py-8">No {type} yet.</p>
          ) : (
            users.map((u) => {
              const isSelf = u.username === currentLoggedInUser;
              return (
                <div
                  key={u.id}
                  onClick={() => {
                    if (onSelectProfile) {
                      onSelectProfile(u.id);
                      onClose();
                    }
                  }}
                  className={`flex items-center justify-between p-3 bg-neutral-950/70 border border-neutral-800 rounded-xl ${
                    onSelectProfile ? 'cursor-pointer hover:border-lime-400/50 transition-colors' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-neutral-800 border border-neutral-700 overflow-hidden flex items-center justify-center">
                      {u.avatar_url && !brokenAvatars[u.id] ? (
                        <img
                          src={u.avatar_url}
                          alt={u.username}
                          onError={() =>
                            setBrokenAvatars((prev) => ({ ...prev, [u.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User size={18} className="text-lime-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-white">{u.username}</p>
                      <p className="text-xs text-neutral-400">{u.followers_count || 0} followers</p>
                    </div>
                  </div>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFollow(u.id);
                      }}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        u.is_following
                          ? 'bg-neutral-800 text-white hover:bg-neutral-700 border border-neutral-700'
                          : 'bg-lime-400 text-neutral-950 hover:bg-lime-300'
                      }`}
                    >
                      {u.is_following ? (
                        <>
                          <UserCheck size={13} /> Following
                        </>
                      ) : (
                        <>
                          <UserPlus size={13} /> Follow
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}