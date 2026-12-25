import React, { useState } from 'react';
import { X, Image as ImageIcon, Upload } from 'lucide-react';
import { API_BASE_URL } from '../api';

export default function AddPostModal({ isOpen, onClose, onPostCreated }) {
  const [uploadType, setUploadType] = useState('file'); // 'file' or 'url'
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (uploadType === 'file' && !selectedFile) return;
    if (uploadType === 'url' && !imageUrl) return;

    setLoading(true);
    const token = localStorage.getItem('token');

    const formData = new FormData();
    if (uploadType === 'file' && selectedFile) {
      formData.append('image', selectedFile);
    } else {
      formData.append('image_url', imageUrl);
    }
    formData.append('caption', caption);

    fetch(`${API_BASE_URL}/api/posts/`, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${token}`
      },
      body: formData
    })
      .then((res) => res.json())
      .then((data) => {
        setLoading(false);
        setSelectedFile(null);
        setPreviewUrl('');
        setImageUrl('');
        setCaption('');
        onPostCreated(data);
        onClose();
      })
      .catch((err) => {
        console.error('Error creating post:', err);
        setLoading(false);
      });
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-md p-6 relative">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-neutral-400 hover:text-white"
        >
          <X size={20} />
        </button>

        <h3 className="text-xl font-bold text-white mb-4 uppercase tracking-wider">Create New Post</h3>

        {/* Upload Mode Selector */}
        <div className="flex border-b border-neutral-800 mb-6">
          <button
            type="button"
            onClick={() => setUploadType('file')}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
              uploadType === 'file' ? 'border-lime-400 text-lime-400' : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => setUploadType('url')}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
              uploadType === 'url' ? 'border-lime-400 text-lime-400' : 'border-transparent text-neutral-400 hover:text-white'
            }`}
          >
            Image URL
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {uploadType === 'file' ? (
            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase mb-2">Select Image File</label>
              <div className="border-2 border-dashed border-neutral-800 hover:border-lime-400/50 rounded-xl p-4 text-center cursor-pointer transition-colors bg-neutral-950">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-upload-input"
                />
                <label htmlFor="file-upload-input" className="cursor-pointer flex flex-col items-center justify-center">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Preview" className="h-40 object-cover rounded-lg mb-2" />
                  ) : (
                    <>
                      <Upload size={32} className="text-lime-400 mb-2" />
                      <span className="text-xs text-neutral-400">Click to choose image from your device</span>
                    </>
                  )}
                </label>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase mb-2">Image URL</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                  <ImageIcon size={18} />
                </span>
                <input
                  type="url"
                  required={uploadType === 'url'}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-10 pr-4 py-3 text-white placeholder-neutral-600 focus:outline-none focus:border-lime-400 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-neutral-400 uppercase mb-2">Caption</label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Crushed today's leg session! 💪🔥"
              rows="3"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white placeholder-neutral-600 focus:outline-none focus:border-lime-400 text-sm resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-lime-400 text-neutral-950 font-bold py-3 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm mt-4"
          >
            {loading ? 'Uploading...' : 'Share Post'}
          </button>
        </form>

      </div>
    </div>
  );
}