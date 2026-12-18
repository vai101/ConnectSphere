// app/components/CreatePost.jsx
'use client';

import { useState } from 'react';
import { ImagePlus, Sparkles } from 'lucide-react';
import api, { getApiError } from '../lib/api';

const CreatePost = ({ onPostCreated }) => {
  const [textContent, setTextContent] = useState('');
  const [isLoading, setIsLoading] = useState(false); // For loading state
  const [error, setError] = useState('');
  const [image, setImage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if ((!textContent.trim() && !image) || isLoading) return;

    setIsLoading(true);
    setError('');
    try {
      const data = new FormData();
      data.append('textContent', textContent.trim());
      if (image) data.append('image', image);
      await api.post('/posts', data);
      
      setTextContent(''); // Clear the textarea
      setImage(null);
      onPostCreated(); // Signal parent component to refetch posts

    } catch (err) {
      console.error('Error creating post:', err);
      setError(getApiError(err, 'Could not create the post. Please try again.'));
    } finally {
      setIsLoading(false); // Re-enable the button whether the request succeeded or failed
    }
  };

  return (
    <form onSubmit={handleSubmit} className="surface-card mb-6 p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-aqua-100 text-brand-700"><Sparkles size={18} /></span><div><p className="font-bold text-slate-800">Share a moment</p><p className="text-xs text-slate-500">What would you like your people to know?</p></div></div>
      <textarea
        className="field min-h-28 resize-y bg-slate-50/70"
        placeholder="What's on your mind?"
        rows="3"
        maxLength={2000}
        value={textContent}
        onChange={(e) => setTextContent(e.target.value)}
      ></textarea>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <label className="btn-secondary cursor-pointer !py-2.5 text-sm">
        <ImagePlus size={17} /> Add photo
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(event) => setImage(event.target.files?.[0] || null)} />
      </label>
      {image && <span className="min-w-0 flex-1 truncate text-sm text-slate-500">{image.name}</span>}
      <div className="ml-auto flex items-center gap-4">
        <span className="text-xs font-medium text-slate-400">{textContent.length}/2000</span>
        <button
          type="submit"
          disabled={isLoading || (!textContent.trim() && !image)}
          className="btn-primary !px-5 !py-2.5"
        >
          {isLoading ? 'Posting...' : 'Post'}
        </button>
      </div>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-coral-50 px-3 py-2 text-sm text-coral-600">{error}</p>}
    </form>
  );
};

export default CreatePost;
