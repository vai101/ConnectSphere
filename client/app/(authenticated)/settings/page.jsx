'use client';

import { useEffect, useState } from 'react';
import { Shield, UserRound, UserX } from 'lucide-react';
import api, { assetUrl, getApiError } from '../../lib/api';

export default function SettingsPage() {
  const [privacy, setPrivacy] = useState({ profileVisibility: 'public', allowMessages: true, allowCalls: true });
  const [blocked, setBlocked] = useState([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api.get('/users/me'), api.get('/users/blocked')]).then(([me, users]) => {
      setPrivacy({ profileVisibility: me.data.privacy?.profileVisibility || 'public', allowMessages: me.data.privacy?.allowMessages !== false, allowCalls: me.data.privacy?.allowCalls !== false });
      setBlocked(users.data);
    }).catch(() => setError('Could not load settings.'));
  }, []);
  const update = async (next) => {
    setPrivacy(next); setStatus(''); setError('');
    try { const { data } = await api.patch('/users/me/privacy', next); setPrivacy((value) => ({ ...value, ...data })); setStatus('Privacy settings saved.'); }
    catch (err) { setError(getApiError(err, 'Could not save privacy settings.')); }
  };
  const unblock = async (user) => {
    try { await api.post(`/users/${encodeURIComponent(user.username)}/block`); setBlocked((items) => items.filter((item) => item._id !== user._id)); }
    catch (err) { setError(getApiError(err, 'Could not update blocked accounts.')); }
  };
  return <section className="mx-auto max-w-3xl">
    <header className="mb-7 flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Shield /></span><div><p className="text-sm font-bold uppercase tracking-[0.15em] text-brand-600">Your account</p><h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Privacy and safety</h1></div></header>
    <div className="surface-card mb-5 p-5 sm:p-6"><h2 className="font-bold text-slate-900">Who can see your profile and posts?</h2><p className="mt-1 text-sm text-slate-500">Followers-only profiles hide posts from people who don’t follow you.</p><select value={privacy.profileVisibility} onChange={(e) => update({ ...privacy, profileVisibility: e.target.value })} className="field mt-4 max-w-sm"><option value="public">Anyone signed in</option><option value="followers">Followers only</option></select>
      {[['allowMessages', 'Allow people to message you'], ['allowCalls', 'Allow people to call you']].map(([key, label]) => <label key={key} className="mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3"><span className="text-sm font-semibold text-slate-700">{label}</span><input type="checkbox" checked={privacy[key]} onChange={(e) => update({ ...privacy, [key]: e.target.checked })} className="h-4 w-4 accent-brand-600" /></label>)}{status && <p role="status" className="mt-3 text-sm text-emerald-700">{status}</p>}
    </div>
    <div className="surface-card p-5 sm:p-6"><div className="flex items-center gap-3"><UserX className="text-coral-500" /><div><h2 className="font-bold text-slate-900">Blocked accounts</h2><p className="text-sm text-slate-500">Blocked accounts can’t follow you, message you, or call you.</p></div></div><div className="mt-4 divide-y divide-slate-100">{blocked.map((user) => <div key={user._id} className="flex items-center gap-3 py-3">{user.avatarUrl ? <img src={assetUrl(user.avatarUrl)} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><UserRound size={18} /></span>}<span className="flex-1 text-sm font-semibold text-slate-700">{user.username}</span><button onClick={() => unblock(user)} className="btn-secondary !py-2 text-xs">Unblock</button></div>)}{!blocked.length && <p className="py-4 text-sm text-slate-500">No blocked accounts.</p>}</div></div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-600">{error}</p>}
  </section>;
}
