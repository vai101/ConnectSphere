'use client';

import Link from 'next/link';
import { Flag, Heart, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import api, { assetUrl, getApiError } from '../lib/api';

export default function PostCard({ post }) {
  const [liked, setLiked] = useState(post.likes?.some((id) => String(id) === post.viewerId) || false);
  const [likeCount, setLikeCount] = useState(post.likes?.length || 0);
  const [comments, setComments] = useState(post.comments || []);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const toggleLike = async () => {
    try {
      const result = await api.post(`/posts/${post._id}/like`);
      setLiked(result.data.liked);
      setLikeCount(result.data.likeCount);
    } catch (err) { setError(getApiError(err)); }
  };

  const addComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    try {
      const result = await api.post(`/posts/${post._id}/comments`, { text: comment.trim() });
      setComments((items) => [...items, result.data]);
      setComment('');
    } catch (err) { setError(getApiError(err)); }
  };

  const reportPost = async () => {
    const reason = window.prompt('Why are you reporting this post?');
    if (!reason?.trim()) return;
    try { await api.post('/users/report', { postId: post._id, reason }); setError('Report submitted.'); }
    catch (err) { setError(getApiError(err, 'Could not submit this report.')); }
  };

  return (
    <article className="surface-card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        {post.author?.avatarUrl ? <img src={assetUrl(post.author.avatarUrl)} alt="" className="h-11 w-11 rounded-2xl object-cover ring-2 ring-brand-50" /> : <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-aqua-100 font-bold text-brand-700">{post.author?.username?.[0]?.toUpperCase() || '?'}</div>}
        <div>
          <Link href={`/profile/${encodeURIComponent(post.author?.username || '')}`} className="font-bold text-slate-800 hover:text-brand-700">{post.author?.username || 'Former member'}</Link>
          <p className="mt-0.5 text-xs text-slate-400">{new Date(post.createdAt).toLocaleString()}</p>
        </div>
        <button type="button" onClick={reportPost} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-coral-50 hover:text-coral-600" title="Report post" aria-label="Report post"><Flag size={17} /></button>
      </div>
      {post.textContent && <p className="my-5 whitespace-pre-wrap text-[15px] leading-7 text-slate-700">{post.textContent}</p>}
      {post.imageUrl && <div className="-mx-5 overflow-hidden bg-slate-50 sm:-mx-6"><img src={assetUrl(post.imageUrl)} alt="Post attachment" className="max-h-[600px] w-full object-contain" /></div>}
      <div className="mt-4 flex items-center justify-between border-b border-slate-100 pb-3 text-xs font-medium text-slate-400"><span>{likeCount} {likeCount === 1 ? 'like' : 'likes'}</span><span>{comments.length} {comments.length === 1 ? 'comment' : 'comments'}</span></div>
      <div className="flex gap-2 border-b border-slate-100 py-2">
        <button type="button" onClick={toggleLike} className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition hover:bg-slate-50 ${liked ? 'text-coral-600' : 'text-slate-500'}`}><Heart size={17} fill={liked ? 'currentColor' : 'none'} />{liked ? 'Liked' : 'Like'}</button>
        <a href={`#comment-${post._id}`} className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"><MessageCircle size={17} />Comment</a>
      </div>
      <div className="mt-4 space-y-2.5">
        {comments.map((item) => <p key={item._id || `${item.createdAt}-${item.text}`} className="rounded-xl bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600"><span className="mr-2 font-bold text-slate-800">{item.author?.username || 'Member'}</span>{item.text}</p>)}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-coral-600">{error}</p>}
      <form id={`comment-${post._id}`} onSubmit={addComment} className="mt-4 flex gap-2">
        <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Write a comment..." className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-50" />
        <button disabled={!comment.trim()} className="rounded-xl px-3 text-sm font-bold text-brand-700 hover:bg-brand-50 disabled:text-slate-300">Send</button>
      </form>
    </article>
  );
}
