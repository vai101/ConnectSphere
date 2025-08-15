// app/components/CreatePost.jsx
'use client';

import { useState } from 'react';
import axios from 'axios';

const CreatePost = ({ onPostCreated }) => {
  const [textContent, setTextContent] = useState('');
  const [isLoading, setIsLoading] = useState(false); // For loading state

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!textContent.trim() || isLoading) return;

    setIsLoading(true);
    try {
      // Get token from localStorage
      const token = localStorage.getItem('token');
      if (!token) {
        // A more user-friendly notification would be better here later
        alert('You must be logged in to post.');
        return;
      }

      // Configure headers
      const config = {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
      };

      // Send post data to the backend
      await axios.post('http://localhost:5000/api/posts', { textContent }, config);
      
      setTextContent(''); // Clear the textarea
      onPostCreated(); // Signal parent component to refetch posts

    } catch (err) {
      if (err.response) {
        console.error("Server Response Error:", err.response.data);
        alert('Error creating post: ' + (err.response.data.msg || 'Please try again.'));
      } else {
        console.error("Request Error:", err.message);
        alert('An error occurred. Please check your connection or try again.');
      }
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
        value={textContent}
        onChange={(e) => setTextContent(e.target.value)}
      ></textarea>
      <div className="flex justify-end mt-2">
        <button
          type="submit"
          disabled={isLoading} // Disable button when loading
          className="bg-blue-500 text-white py-2 px-4 rounded-md hover:bg-blue-600 transition-colors disabled:bg-blue-300 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Posting...' : 'Post'}
        </button>
      </div>
    </form>
  );
};

export default CreatePost;