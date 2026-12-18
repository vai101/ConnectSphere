'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import api, { assetUrl } from '../../lib/api';

export default function PeoplePage() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() => api.get('/users/directory', { params: { q: query } }).then(({ data }) => setUsers(data)).catch(() => setError('Could not load people.')), [query]);
  useEffect(() => { load(); }, [load]);
  const follow = async (username) => {
    try { const { data } = await api.post(`/users/${encodeURIComponent(username)}/follow`); setUsers((items) => items.map((user) => user.username === username ? { ...user, isFollowing: data.following } : user)); }
    catch { setError('Could not update follow status.'); }
  };
  return <section className="mx-auto max-w-3xl"><h1 className="mb-5 text-3xl font-bold">People</h1><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" className="mb-5 w-full rounded-lg border px-4 py-3" /><div className="space-y-3">{users.map((user) => <article key={user._id} className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm"><Link href={`/profile/${encodeURIComponent(user.username)}`} className="flex items-center gap-3">{user.avatarUrl ? <img src={assetUrl(user.avatarUrl)} alt="" className="h-12 w-12 rounded-full object-cover" /> : <div className="grid h-12 w-12 place-items-center rounded-full bg-blue-100 font-bold text-blue-700">{user.username[0].toUpperCase()}</div>}<div><p className="font-semibold">{user.username}</p><p className="text-sm text-gray-500">{user.bio}</p></div></Link><button onClick={() => follow(user.username)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">{user.isFollowing ? 'Following' : 'Follow'}</button></article>)}</div>{error && <p role="alert" className="mt-4 text-red-600">{error}</p>}</section>;
}
