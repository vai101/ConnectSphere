// app/(authenticated)/feed/page.jsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MessageSquare, Radio, Sparkles, UsersRound } from 'lucide-react';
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
    <div className="mx-auto grid max-w-7xl items-start gap-6 xl:grid-cols-[220px_minmax(0,1fr)_250px] xl:gap-8">
      <aside className="hidden xl:block"><div className="surface-card sticky top-28 p-4"><p className="px-3 pb-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Your space</p><nav className="space-y-1"><Link href="/people" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700"><UsersRound size={18} />Find people</Link><Link href="/messages" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700"><MessageSquare size={18} />Messages</Link><Link href="/live" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-brand-50 hover:text-brand-700"><Radio size={18} />Live rooms</Link></nav><div className="mt-5 rounded-xl bg-gradient-to-br from-brand-50 to-aqua-50 p-4"><Sparkles size={18} className="text-brand-600" /><p className="mt-3 text-sm font-bold text-slate-800">Make this space yours</p><p className="mt-1 text-xs leading-5 text-slate-500">Add a profile photo and a few words about yourself.</p></div></div></aside>
      <section className="min-w-0"><div className="mb-6"><p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-600">Your community</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Home feed</h1><p className="mt-1 text-sm text-slate-500">A little catch-up from the people you follow.</p></div><CreatePost onPostCreated={handlePostCreated} /><div className="mt-6 space-y-5">{isLoading && <div className="surface-card p-8 text-center text-sm text-slate-500">Gathering your latest posts...</div>}{error && <p role="alert" className="rounded-xl bg-coral-50 p-4 text-coral-600">{error}</p>}{!isLoading && !error && posts.length === 0 && <div className="surface-card p-8 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><UsersRound /></div><h2 className="mt-4 font-bold text-slate-800">Your feed is ready for a first hello</h2><p className="mt-1 text-sm text-slate-500">Follow someone or share a post to get started.</p><Link href="/people" className="btn-primary mt-5 !py-2.5">Find people</Link></div>}{posts.map((post) => <PostCard key={post._id} post={post} />)}</div></section>
      <aside className="hidden xl:block"><div className="surface-card overflow-hidden"><div className="bg-gradient-to-br from-brand-600 to-aqua-500 p-5 text-white"><span className="inline-flex rounded-full bg-white/15 p-2"><Radio size={17} /></span><h2 className="mt-4 text-lg font-bold">Moments, in real time</h2><p className="mt-1 text-sm leading-5 text-white/80">Drop into a live room and say hello.</p><Link href="/live" className="mt-4 inline-flex rounded-lg bg-white px-3 py-2 text-sm font-bold text-brand-700">Explore live</Link></div><div className="p-5"><p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">A small reminder</p><p className="mt-2 text-sm leading-6 text-slate-600">Good communities grow one thoughtful comment at a time.</p></div></div></aside>
    </div>
  );
};

export default FeedPage;
