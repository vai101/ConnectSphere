// app/components/CreatePost.jsx
'use client';

import { useState } from 'react';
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
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded-lg shadow-md mb-6">
      <textarea
        className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="What's on your mind?"
        rows="3"
        maxLength={2000}
        value={textContent}
        onChange={(e) => setTextContent(e.target.value)}
      ></textarea>
      <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
        Add photo
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(event) => setImage(event.target.files?.[0] || null)} />
      </label>
      {image && <span className="ml-3 text-sm text-gray-600">{image.name}</span>}
      <div className="mt-1 flex items-center justify-between text-sm">
        {error ? <p role="alert" className="text-red-600">{error}</p> : <span />}
        <span className="text-gray-500">{textContent.length}/2000</span>
      </div>
      <div className="flex justify-end mt-2">
        <button
          type="submit"
          disabled={isLoading || (!textContent.trim() && !image)}
          className="bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition-colors disabled:bg-blue-300 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Posting...' : 'Post'}
        </button>
      </div>
    </form>
  );
};

export default CreatePost;
