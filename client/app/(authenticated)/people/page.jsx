'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, UsersRound } from 'lucide-react';
import api, { assetUrl } from '../../lib/api';

export default function PeoplePage() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() => api.get('/users/directory', { params: { q: query } }).then(({ data }) => setUsers(data)).catch(() => setError('Could not load people.')), [query]);
  useEffect(() => { load(); }, [load]);
  const follow = async (username) => {
    try {
      const { data } = await api.post(`/users/${encodeURIComponent(username)}/follow`);
      setUsers((items) => items.map((user) => user.username === username ? { ...user, isFollowing: data.following } : user));
    } catch { setError('Could not update follow status.'); }
  };

  return <section className="mx-auto max-w-4xl">
    <header className="mb-7 flex items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-600">Find your circle</p><h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">People</h1><p className="mt-2 text-slate-500">Meet members and grow your community.</p></div><span className="hidden h-12 w-12 place-items-center rounded-2xl bg-aqua-50 text-aqua-600 sm:grid"><UsersRound /></span></header>
    <div className="surface-card mb-5 flex items-center gap-3 p-3"><Search size={19} className="ml-2 shrink-0 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by username" className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-slate-400" />{query && <button onClick={() => setQuery('')} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100">Clear</button>}</div>
    {error && <p role="alert" className="mb-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-600">{error}</p>}
    <div className="grid gap-4 sm:grid-cols-2">{users.map((user) => <article key={user._id} className="surface-card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-card sm:p-5"><Link href={`/profile/${encodeURIComponent(user.username)}`} className="shrink-0">{user.avatarUrl ? <img src={assetUrl(user.avatarUrl)} alt="" className="h-14 w-14 rounded-2xl object-cover" /> : <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-aqua-100 text-lg font-bold text-brand-700">{user.username[0].toUpperCase()}</div>}</Link><div className="min-w-0 flex-1"><Link href={`/profile/${encodeURIComponent(user.username)}`} className="font-bold text-slate-800 hover:text-brand-700">{user.username}</Link><p className="mt-1 truncate text-sm text-slate-500">{user.bio || 'A new member of the community'}</p></div><button onClick={() => follow(user.username)} className={user.isFollowing ? 'btn-secondary !px-3 !py-2 text-xs' : 'rounded-xl bg-aqua-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-aqua-600'}>{user.isFollowing ? 'Following' : 'Follow'}</button></article>)}</div>
    {!users.length && !error && <div className="surface-card p-10 text-center"><p className="font-semibold text-slate-700">No members found</p><p className="mt-1 text-sm text-slate-500">Try another search.</p></div>}
  </section>;
}
