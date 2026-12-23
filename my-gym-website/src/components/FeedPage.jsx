import React, { useState, useEffect } from 'react';
import { Heart, MessageCircle, Send, User } from 'lucide-react';
import { API_BASE_URL } from '../api';

export default function FeedPage({ currentUser = null }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});
  const [brokenAvatars, setBrokenAvatars] = useState({});

  const fetchPosts = () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    fetch(`${API_BASE_URL}/api/posts/`, {
      headers: {
        ...(token ? { Authorization: `Token ${token}` } : {}),
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setPosts(data);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching posts:', err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPosts();
  }, [currentUser]);

  const handleToggleLike = (postId) => {
    const token = localStorage.getItem('token');
    if (!token) return alert('Please login to like posts.');

    fetch(`${API_BASE_URL}/api/posts/${postId}/like/`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        setPosts(
          posts.map((post) => {
            if (post.id === postId) {
              return {
                ...post,
                likes_count: data.likes_count,
                is_liked: data.status === 'liked',
              };
            }
            return post;
          })
        );
      })
      .catch((err) => console.error('Error toggling like:', err));
  };

  const handleAddComment = (e, postId) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return alert('Please login to comment.');

    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    fetch(`${API_BASE_URL}/api/posts/${postId}/comment/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify({ text }),
    })
      .then((res) => res.json())
      .then((newComment) => {
        setPosts(
          posts.map((post) => {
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
        setCommentInputs({ ...commentInputs, [postId]: '' });
      })
      .catch((err) => console.error('Error adding comment:', err));
  };

  if (loading) {
    return <div className="text-center text-neutral-400 py-20">Loading feed...</div>;
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-8 text-white pb-32 space-y-6">
      {posts.length === 0 ? (
        <div className="text-center text-neutral-500 py-16">
          <p className="text-lg font-bold mb-2">No posts yet</p>
          <p className="text-sm">Be the first gym member to share your workout!</p>
        </div>
      ) : (
        posts.map((post) => {
          const resolvedImageUrl = post.image_url?.startsWith('http')
            ? post.image_url
            : `${API_BASE_URL}${post.image_url}`;
          const resolvedAvatarUrl = post.avatar_url
            ? post.avatar_url.startsWith('http')
              ? post.avatar_url
              : `${API_BASE_URL}${post.avatar_url}`
            : '';

          return (
            <div key={post.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="flex items-center gap-3 p-4">
                <div className="w-9 h-9 rounded-full bg-neutral-800 border border-neutral-700 overflow-hidden flex items-center justify-center shrink-0">
                  {resolvedAvatarUrl && !brokenAvatars[post.id] ? (
                    <img
                      src={resolvedAvatarUrl}
                      alt={post.username}
                      onError={() =>
                        setBrokenAvatars((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={18} className="text-lime-400" />
                  )}
                </div>
                <span className="font-bold text-sm text-white">{post.username}</span>
              </div>

              <div className="w-full bg-neutral-950 aspect-square">
                <img
                  src={resolvedImageUrl}
                  alt="Workout Post"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    className="flex items-center gap-1.5 transition-transform hover:scale-110"
                  >
                    <Heart
                      size={24}
                      className={post.is_liked ? 'text-red-500 fill-red-500' : 'text-neutral-400 hover:text-white'}
                    />
                  </button>
                  <div className="flex items-center gap-1.5 text-neutral-400">
                    <MessageCircle size={24} />
                  </div>
                </div>

                <p className="text-sm font-bold text-white">{post.likes_count} likes</p>

                {post.caption && (
                  <p className="text-sm text-neutral-300">
                    <strong className="text-white mr-2">{post.username}</strong>
                    {post.caption}
                  </p>
                )}

                <div className="space-y-2 pt-2 border-t border-neutral-800/60">
                  {post.comments.map((comment) => (
                    <p key={comment.id} className="text-xs text-neutral-300">
                      <strong className="text-white mr-2">{comment.username}</strong>
                      {comment.text}
                    </p>
                  ))}
                </div>

                <form onSubmit={(e) => handleAddComment(e, post.id)} className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    value={commentInputs[post.id] || ''}
                    onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                    placeholder="Add a comment..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-lime-400"
                  />
                  <button type="submit" className="text-lime-400 hover:text-lime-300 p-1">
                    <Send size={18} />
                  </button>
                </form>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}