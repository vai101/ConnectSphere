'use client';

import Link from 'next/link';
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

  return (
    <article className="rounded-xl bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        {post.author?.avatarUrl ? <img src={assetUrl(post.author.avatarUrl)} alt="" className="h-10 w-10 rounded-full object-cover" /> : <div className="grid h-10 w-10 place-items-center rounded-full bg-blue-100 font-semibold text-blue-700">{post.author?.username?.[0]?.toUpperCase() || '?'}</div>}
        <div>
          <Link href={`/profile/${encodeURIComponent(post.author?.username || '')}`} className="font-semibold text-gray-900 hover:underline">{post.author?.username || 'Former member'}</Link>
          <p className="text-xs text-gray-500">{new Date(post.createdAt).toLocaleString()}</p>
        </div>
      </div>
      {post.textContent && <p className="my-4 whitespace-pre-wrap text-gray-800">{post.textContent}</p>}
      {post.imageUrl && <img src={assetUrl(post.imageUrl)} alt="Post attachment" className="max-h-[600px] w-full rounded-lg object-contain" />}
      <div className="mt-3 flex items-center justify-between border-b pb-2 text-sm text-gray-500"><span>{likeCount} likes</span><span>{comments.length} comments</span></div>
      <div className="flex border-b py-1">
        <button type="button" onClick={toggleLike} className={`flex-1 rounded-md py-2 text-sm font-medium hover:bg-gray-50 ${liked ? 'text-blue-700' : 'text-gray-600'}`}>{liked ? 'Liked' : 'Like'}</button>
        <a href={`#comment-${post._id}`} className="flex-1 rounded-md py-2 text-center text-sm font-medium text-gray-600 hover:bg-gray-50">Comment</a>
      </div>
      <div className="mt-3 space-y-2">
        {comments.map((item) => <p key={item._id || `${item.createdAt}-${item.text}`} className="rounded-lg bg-gray-50 px-3 py-2 text-sm"><span className="mr-2 font-semibold">{item.author?.username || 'Member'}</span>{item.text}</p>)}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
      <form id={`comment-${post._id}`} onSubmit={addComment} className="mt-3 flex gap-2">
        <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Write a comment..." className="min-w-0 flex-1 rounded-full bg-gray-100 px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-300" />
        <button disabled={!comment.trim()} className="text-sm font-semibold text-blue-700 disabled:text-gray-400">Send</button>
      </form>
    </article>
  );
}
