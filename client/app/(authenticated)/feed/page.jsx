// app/(authenticated)/feed/page.jsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import CreatePost from '../../components/CreatePost';
import PostCard from '../../components/PostCard';
import api from '../../lib/api';
import { getApiError } from '../../lib/api';

const FeedPage = () => {
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  // Use useCallback to memoize the fetchPosts function
  const fetchPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get('/posts');
      setPosts(res.data);
    } catch (err) {
      console.error('Error fetching posts:', err);
      if (err.response?.status === 401) {
        window.localStorage.removeItem('token');
        router.replace('/login');
      } else {
        setError(getApiError(err, 'Could not load posts. Please try refreshing the page.'));
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // This function now simply triggers a refetch of all posts
  const handlePostCreated = () => {
    fetchPosts();
  };

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Home Feed</h1>
      <CreatePost onPostCreated={handlePostCreated} />

      {/* Post List */}
      <div className="space-y-4 mt-6">
        {isLoading && <p className="text-center text-gray-500">Loading posts...</p>}
        {error && <p className="text-center text-red-500">{error}</p>}
        {!isLoading && !error && posts.length === 0 && (
          <p className="text-center text-gray-500">No posts yet. Be the first to share!</p>
        )}
        {posts.map((post) => <PostCard key={post._id} post={post} />)}
      </div>
    </div>
  );
};

export default FeedPage;
