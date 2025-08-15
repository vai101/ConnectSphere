// app/(authenticated)/feed/page.jsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import CreatePost from '../../components/CreatePost';

const FeedPage = () => {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Use useCallback to memoize the fetchPosts function
  const fetchPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const config = {
        headers: {
          'x-auth-token': token,
        },
      };
      const res = await axios.get('http://localhost:5000/api/posts', config);
      setPosts(res.data);
    } catch (err) {
      console.error('Error fetching posts:', err);
      setError('Could not load posts. Please try refreshing the page.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // This function now simply triggers a refetch of all posts
  const handlePostCreated = () => {
    fetchPosts();
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Home Feed</h1>
      <CreatePost onPostCreated={handlePostCreated} />

      {/* Post List */}
      <div className="space-y-4 mt-6">
        {isLoading && <p className="text-center text-gray-500">Loading posts...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && posts.length === 0 && (
          <p className="text-center text-gray-500">No posts yet. Be the first to share!</p>
        )}
        {posts.map((post) => (
          <div key={post._id} className="bg-white p-4 rounded-lg shadow-md">
            <div className="font-bold text-gray-800">{post.author.username}</div>
            <p className="text-gray-600 mt-2">{post.textContent}</p>
            <div className="text-xs text-gray-400 mt-2">
              {new Date(post.createdAt).toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FeedPage;