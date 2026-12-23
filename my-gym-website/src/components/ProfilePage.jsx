import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Camera,
  Grid,
  Heart,
  MessageCircle,
  Send,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import FollowListModal from './FollowListModal';
import { API_BASE_URL } from '../api';

export default function ProfilePage({
  username,
  profileId = null,
  onBack = null,
  onSelectProfile = null,
}) {
  const [profile, setProfile] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');

  const [selectedPost, setSelectedPost] = useState(null);
  const [commentInput, setCommentInput] = useState('');
  const [followModal, setFollowModal] = useState({ open: false, type: null, title: '' });
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  const currentLoggedInUser = localStorage.getItem('username');

  useEffect(() => {
    setSelectedPost(null);
    setFollowModal({ open: false, type: null, title: '' });
    setActiveTab('posts');
    setLoading(true);
    fetchProfileAndPosts();
  }, [username, profileId]);

  const fetchProfileAndPosts = () => {
    const token = localStorage.getItem('token');
    if (!profileId && !token) {
      setProfile(null);
      setUserPosts([]);
      setLoading(false);
      return;
    }

    const endpoint = profileId
      ? `${API_BASE_URL}/api/profiles/${profileId}/`
      : `${API_BASE_URL}/api/profiles/me/`;
    const headers = token ? { Authorization: `Token ${token}` } : {};

    fetch(endpoint, { headers })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || 'Failed to load profile.');
        }
        return data;
      })
      .then((data) => {
        setProfile(data);
        setAvatarLoadError(false);
        const targetUsername = data.username || (!profileId ? username : '');
        if (!targetUsername) {
          return [];
        }
        return fetch(
          `${API_BASE_URL}/api/posts/?username=${encodeURIComponent(targetUsername)}`,
          { headers }
        ).then((res) => res.json());
      })
      .then((postsData) => {
        if (Array.isArray(postsData)) {
          setUserPosts(postsData);
        } else {
          setUserPosts([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching profile data:', err);
        setLoading(false);
      });
  };

  const handleToggleFollowProfile = () => {
    if (!profile?.id) return;
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please login to follow users.');
      return;
    }

    fetch(`${API_BASE_URL}/api/profiles/${profile.id}/follow/`, {
      method: 'POST',
      headers: { Authorization: `Token ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                is_following: data.is_following,
                followers_count: data.followers_count,
              }
            : prev
        );
      })
      .catch((err) => console.error('Error toggling follow:', err));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;

    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('avatar', file);

    fetch(`${API_BASE_URL}/api/profiles/me/`, {
      method: 'PATCH',
      headers: { Authorization: `Token ${token}` },
      body: formData,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || data.error || 'Failed to update profile photo.');
        }
        return data;
      })
      .then((updatedProfile) => {
        setAvatarLoadError(false);
        setProfile(updatedProfile);
      })
      .catch((err) => {
        console.error('Error updating avatar:', err);
        alert(err.message || 'Failed to update profile photo.');
      });
  };

  const handleDeletePost = (postId) => {
    const token = localStorage.getItem('token');
    if (!token || !window.confirm('Are you sure you want to delete this post?')) return;

    fetch(`${API_BASE_URL}/api/posts/${postId}/`, {
      method: 'DELETE',
      headers: { Authorization: `Token ${token}` },
    })
      .then((res) => {
        if (res.ok) {
          setUserPosts(userPosts.filter((p) => p.id !== postId));
          setSelectedPost(null);
        } else {
          alert('Failed to delete post.');
        }
      })
      .catch((err) => console.error('Error deleting post:', err));
  };

  const handleToggleLike = (postId) => {
    const token = localStorage.getItem('token');
    if (!token) return alert('Please login to like posts.');

    fetch(`${API_BASE_URL}/api/posts/${postId}/like/`, {
      method: 'POST',
      headers: { Authorization: `Token ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        const updatePost = (p) =>
          p.id === postId
            ? { ...p, likes_count: data.likes_count, is_liked: data.status === 'liked' }
            : p;
        setUserPosts(userPosts.map(updatePost));
        if (selectedPost && selectedPost.id === postId) {
          setSelectedPost((prev) => ({
            ...prev,
            likes_count: data.likes_count,
            is_liked: data.status === 'liked',
          }));
        }
      })
      .catch((err) => console.error('Error toggling like:', err));
  };

  const handleAddComment = (e, postId) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return alert('Please login to comment.');
    if (!commentInput.trim()) return;

    fetch(`${API_BASE_URL}/api/posts/${postId}/comment/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify({ text: commentInput }),
    })
      .then((res) => res.json())
      .then((newComment) => {
        setUserPosts(
          userPosts.map((post) => {
            if (post.id === postId) {
              return {
                ...post,
                comments_count: post.comments_count + 1,
                comments: [...post.comments, newComment],
              };
            }
            return post;
          })
        );
        setSelectedPost((prev) => ({
          ...prev,
          comments_count: prev.comments_count + 1,
          comments: [...prev.comments, newComment],
        }));
        setCommentInput('');
      })
      .catch((err) => console.error('Error adding comment:', err));
  };

  const displayUsername =
    profile?.username || (!profileId ? username : '') || 'User';
  const isOwnProfile =
    !profileId ||
    Boolean(currentLoggedInUser && profile?.username === currentLoggedInUser);

  if (loading) {
    return <div className="text-center text-neutral-400 py-20">Loading profile...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 text-white pb-32 relative z-10">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400 hover:text-lime-400 transition-colors mb-6"
        >
          <ArrowLeft size={16} /> Back
        </button>
      )}

      {/* Profile Header section */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 pb-8 border-b border-neutral-800">
        {/* Avatar with Upload Trigger */}
        <div className="relative group shrink-0">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-neutral-800 border-2 border-lime-400 overflow-hidden flex items-center justify-center">
            {profile?.avatar_url && !avatarLoadError ? (
              <img
                src={profile.avatar_url}
                alt="Profile"
                onError={() => setAvatarLoadError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-4xl font-bold text-lime-400">
                {displayUsername ? displayUsername[0].toUpperCase() : 'U'}
              </span>
            )}
          </div>
          {isOwnProfile && (
            <label className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <Camera size={24} className="text-lime-400 mb-1" />
              <span className="text-[10px] font-bold text-white uppercase tracking-wider">Change</span>
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
          )}
        </div>

        {/* User Info & Stats */}
        <div className="flex-1 text-center sm:text-left relative z-20">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
            <h2 className="text-2xl font-bold tracking-tight">
              {displayUsername}
            </h2>
            {!isOwnProfile && profile?.id && (
              <button
                type="button"
                onClick={handleToggleFollowProfile}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold transition-all self-center sm:self-auto ${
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

          <div className="flex justify-center sm:justify-start gap-8 mb-4 text-sm sm:text-base">
            <div>
              <span className="font-bold text-white">{userPosts.length}</span>{' '}
              <span className="text-neutral-400">posts</span>
            </div>

            <button
              type="button"
              onClick={() => setFollowModal({ open: true, type: 'followers', title: 'Followers' })}
              className="hover:opacity-80 transition-opacity cursor-pointer bg-transparent border-0 p-0 text-left"
            >
              <span className="font-bold text-white">{profile?.followers_count || 0}</span>{' '}
              <span className="text-neutral-400">followers</span>
            </button>

            <button
              type="button"
              onClick={() => setFollowModal({ open: true, type: 'following', title: 'Following' })}
              className="hover:opacity-80 transition-opacity cursor-pointer bg-transparent border-0 p-0 text-left"
            >
              <span className="font-bold text-white">{profile?.following_count || 0}</span>{' '}
              <span className="text-neutral-400">following</span>
            </button>
          </div>

          <p className="text-neutral-300 text-sm max-w-md">
            {profile?.bio || 'Fitness enthusiast building a better version every single day. 💪🔥'}
          </p>
        </div>
      </div>

      {/* Profile Tabs */}
      <div className="flex justify-center border-b border-neutral-800 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('posts')}
          className={`flex items-center gap-2 py-3 px-6 text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
            activeTab === 'posts'
              ? 'border-lime-400 text-lime-400'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
        >
          <Grid size={16} /> Posts
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className={`flex items-center gap-2 py-3 px-6 text-xs uppercase tracking-wider font-bold border-b-2 transition-all ${
            activeTab === 'saved'
              ? 'border-lime-400 text-lime-400'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
        >
          <Bookmark size={16} /> Saved
        </button>
      </div>

      {/* Grid of User Posts */}
      {userPosts.length === 0 ? (
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="col-span-3 aspect-[3/1] bg-neutral-900 border border-neutral-800 rounded-lg flex flex-col items-center justify-center text-neutral-500 text-center p-4">
            <Grid size={32} className="mb-2 opacity-50" />
            <p className="text-xs font-semibold uppercase">No posts yet</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {userPosts.map((post) => {
            const resolvedImg = post.image_url?.startsWith('http')
              ? post.image_url
              : `${API_BASE_URL}${post.image_url}`;

            return (
              <div
                key={post.id}
                onClick={() => setSelectedPost(post)}
                className="aspect-square bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden group relative cursor-pointer"
              >
                <img
                  src={resolvedImg}
                  alt="User Post"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Followers / Following Modal */}
      <FollowListModal
        isOpen={followModal.open}
        onClose={() => {
          setFollowModal({ open: false, type: null, title: '' });
          fetchProfileAndPosts();
        }}
        profileId={profile?.id || 'me'}
        type={followModal.type}
        title={followModal.title}
        onSelectProfile={(id) => {
          setFollowModal({ open: false, type: null, title: '' });
          onSelectProfile?.(id);
        }}
      />

      {/* Post Detail Modal */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-lg overflow-hidden relative shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b border-neutral-800">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center overflow-hidden">
                  {profile?.avatar_url && !avatarLoadError ? (
                    <img
                      src={profile.avatar_url}
                      alt="Avatar"
                      onError={() => setAvatarLoadError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={16} className="text-lime-400" />
                  )}
                </div>
                <span className="font-bold text-sm text-white">{selectedPost.username}</span>
              </div>

              <div className="flex items-center gap-3">
                {selectedPost.username === currentLoggedInUser && (
                  <button
                    type="button"
                    onClick={() => handleDeletePost(selectedPost.id)}
                    className="text-red-400 hover:text-red-300 p-1 transition-colors flex items-center gap-1 text-xs font-bold uppercase"
                    title="Delete Post"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPost(null)}
                  className="text-neutral-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="w-full bg-neutral-950 aspect-square">
              <img
                src={
                  selectedPost.image_url?.startsWith('http')
                    ? selectedPost.image_url
                    : `${API_BASE_URL}${selectedPost.image_url}`
                }
                alt="Selected Post"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-4 space-y-3 overflow-y-auto flex-1">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleToggleLike(selectedPost.id)}
                  className="flex items-center gap-1.5 transition-transform hover:scale-110"
                >
                  <Heart
                    size={22}
                    className={
                      selectedPost.is_liked
                        ? 'text-red-500 fill-red-500'
                        : 'text-neutral-400 hover:text-white'
                    }
                  />
                </button>
                <div className="flex items-center gap-1.5 text-neutral-400">
                  <MessageCircle size={22} />
                </div>
              </div>

              <p className="text-sm font-bold text-white">{selectedPost.likes_count} likes</p>

              {selectedPost.caption && (
                <p className="text-sm text-neutral-300">
                  <strong className="text-white mr-2">{selectedPost.username}</strong>
                  {selectedPost.caption}
                </p>
              )}

              <div className="space-y-2 pt-2 border-t border-neutral-800/60">
                {selectedPost.comments?.map((comment) => (
                  <p key={comment.id} className="text-xs text-neutral-300">
                    <strong className="text-white mr-2">{comment.username}</strong>
                    {comment.text}
                  </p>
                ))}
              </div>

              <form
                onSubmit={(e) => handleAddComment(e, selectedPost.id)}
                className="flex items-center gap-2 pt-2 border-t border-neutral-800"
              >
                <input
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Add a comment..."
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-lime-400"
                />
                <button type="submit" className="text-lime-400 hover:text-lime-300 p-1">
                  <Send size={18} />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}