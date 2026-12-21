'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Heart, MessageCircle, PhoneMissed, UserPlus } from 'lucide-react';
import api, { assetUrl } from '../../lib/api';

const details = {
  follow: { text: 'started following you', Icon: UserPlus },
  comment: { text: 'commented on your post', Icon: MessageCircle },
  like: { text: 'liked your post', Icon: Heart },
  missed_call: { text: 'tried to call you', Icon: PhoneMissed },
};

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/notifications').then(({ data }) => setItems(data)).catch(() => setError('Could not load notifications.'));
    api.patch('/notifications/read').then(() => window.dispatchEvent(new Event('notifications:read'))).catch(() => {});
  }, []);
  return <section className="mx-auto max-w-3xl">
    <header className="mb-7 flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Bell /></span><div><p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-600">Stay in the loop</p><h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Notifications</h1></div></header>
    {error && <p role="alert" className="mb-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-600">{error}</p>}
    <div className="surface-card divide-y divide-slate-100">{items.map((item) => { const detail = details[item.type] || details.follow; const Icon = detail.Icon; return <article key={item._id} className={`flex items-start gap-3 p-4 sm:p-5 ${item.readAt ? '' : 'bg-brand-50/40'}`}>
      <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-50 text-brand-600">{item.actor?.avatarUrl ? <img src={assetUrl(item.actor.avatarUrl)} alt="" className="h-full w-full object-cover" /> : <Icon size={18} />}</span>
      <div className="min-w-0 flex-1"><p className="text-sm leading-6 text-slate-700"><Link href={`/profile/${encodeURIComponent(item.actor?.username || '')}`} className="font-bold text-slate-900 hover:text-brand-700">{item.actor?.username || 'A member'}</Link> {detail.text}{item.post ? <>: <span className="text-slate-500">{item.post.textContent?.slice(0, 90) || 'your photo post'}</span></> : null}</p><p className="mt-1 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString()}</p></div>
    </article>; })}{!items.length && !error && <div className="p-10 text-center"><Bell className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">You’re all caught up</p><p className="mt-1 text-sm text-slate-500">Follows, comments, likes, and missed calls will show up here.</p></div>}</div>
  </section>;
}
