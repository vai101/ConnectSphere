'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api, { assetUrl } from '../../../lib/api';
import PostCard from '../../../components/PostCard';
import { Camera, FileText, Flag, MessageCircle, ShieldOff, UserRound } from 'lucide-react';

export default function ProfilePage() {
  const { username } = useParams();
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [me, setMe] = useState(null);
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const [profileResult, meResult] = await Promise.all([
        api.get(`/users/${encodeURIComponent(username)}`), api.get('/users/me'),
      ]);
      setProfile(profileResult.data); setMe(meResult.data); setBio(profileResult.data.user.bio || '');
    } catch { setError('Could not load this profile.'); }
  }, [username]);
  useEffect(() => { load(); }, [load]);
  if (!profile) return <div className="surface-card mx-auto max-w-3xl p-10 text-center text-slate-500">{error || 'Loading profile...'}</div>;
  const ownProfile = me?._id === profile.user._id;
  const saveBio = async (event) => { event.preventDefault(); try { await api.patch('/users/me', { bio }); await load(); } catch { setError('Could not save your bio.'); } };
  const uploadPhoto = async (event, kind) => {
    const image = event.target.files?.[0]; if (!image) return;
    const data = new FormData(); data.append('kind', kind); data.append('image', image);
    try { await api.post('/users/me/photo', data); await load(); } catch (err) { setError(err.response?.data?.msg || 'Could not upload image.'); }
  };
  const toggleFollow = async () => { try { const { data } = await api.post(`/users/${encodeURIComponent(username)}/follow`); setProfile((value) => ({ ...value, isFollowing: data.following, user: { ...value.user, followers: Array(data.followers).fill(null) } })); } catch { setError('Could not update follow status.'); } };
  const blockUser = async () => { if (!window.confirm(`Block ${username}? They will no longer be able to follow, message, or call you.`)) return; try { await api.post(`/users/${encodeURIComponent(username)}/block`); router.push('/people'); } catch { setError('Could not block this account.'); } };
  const reportUser = async () => { const reason = window.prompt(`Why are you reporting ${username}?`); if (!reason?.trim()) return; try { await api.post('/users/report', { username, reason }); setError('Report submitted.'); } catch { setError('Could not submit this report.'); } };
  return <section className="mx-auto max-w-4xl">
    <div className="surface-card mb-7 overflow-hidden">
      <div className="relative h-48 bg-gradient-to-r from-brand-700 via-brand-500 to-aqua-500 sm:h-64">
        {profile.user.coverUrl && <img src={assetUrl(profile.user.coverUrl)} alt="Cover" className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 to-transparent" />
        {ownProfile && <label className="absolute right-4 top-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/50 bg-white/90 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur"><Camera size={16} />Change cover<input type="file" accept="image/*" className="sr-only" onChange={(e) => uploadPhoto(e, 'cover')} /></label>}
        <div className="absolute -bottom-12 left-6 h-28 w-28 overflow-hidden rounded-[1.6rem] border-4 border-white bg-brand-100 shadow-card sm:left-8 sm:h-32 sm:w-32">
          {profile.user.avatarUrl ? <img src={assetUrl(profile.user.avatarUrl)} alt="Profile" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-4xl font-extrabold text-brand-700">{profile.user.username[0].toUpperCase()}</div>}
        </div>
      </div>
      <div className="px-6 pb-6 pt-16 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{profile.user.username}</h1><div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-500"><span><strong className="text-slate-700">{profile.user.followers.length}</strong> followers</span><span><strong className="text-slate-700">{profile.user.following.length}</strong> following</span></div></div><div className="flex flex-wrap gap-2">{ownProfile ? <><label className="btn-secondary cursor-pointer !py-2.5 text-sm"><Camera size={16} />Update photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => uploadPhoto(e, 'avatar')} /></label><button onClick={() => router.push('/settings')} className="btn-secondary !py-2.5 text-sm">Privacy settings</button></> : <><button onClick={toggleFollow} className={profile.isFollowing ? 'btn-secondary' : 'btn-primary !bg-aqua-500 hover:!bg-aqua-600'}>{profile.isFollowing ? 'Following' : 'Follow'}</button><button onClick={() => router.push(`/messages?user=${profile.user._id}`)} className="btn-secondary"><MessageCircle size={17} />Message</button><button onClick={blockUser} title="Block account" aria-label="Block account" className="btn-secondary !px-3"><ShieldOff size={17} /></button><button onClick={reportUser} title="Report account" aria-label="Report account" className="btn-secondary !px-3"><Flag size={17} /></button></>}</div></div>
        {!ownProfile && <p className="mt-4 max-w-2xl leading-7 text-slate-600">{profile.user.bio || 'No bio yet.'}</p>}
      </div>
    </div>
    {ownProfile && <form onSubmit={saveBio} className="surface-card mb-7 p-5 sm:p-6"><div className="mb-3 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><UserRound size={19} /></span><div><label htmlFor="profile-bio" className="font-bold text-slate-800">A little about you</label><p className="text-xs text-slate-500">Help your people get to know you.</p></div></div><textarea id="profile-bio" value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} className="field min-h-24 resize-y bg-slate-50/70" placeholder="Tell people a little about yourself" /><div className="mt-3 flex items-center justify-between"><span className="text-xs font-medium text-slate-400">{bio.length}/300</span><button className="btn-primary !py-2.5">Save bio</button></div></form>}
    {profile.restricted ? <div className="surface-card p-6 text-sm text-slate-600">Follow {profile.user.username} to see their posts.</div> : <><div className="mb-4 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-coral-50 text-coral-500"><FileText size={18} /></span><div><h2 className="text-xl font-extrabold text-slate-900">Posts</h2><p className="text-sm text-slate-500">A few moments shared by {profile.user.username}.</p></div></div><div className="space-y-5">{profile.posts.length ? profile.posts.map((post) => <PostCard key={post._id} post={post} />) : <div className="surface-card p-6 text-sm text-slate-500">No posts yet.</div>}</div></>}{error && <p role="alert" className="mt-4 rounded-xl bg-coral-50 p-3 text-sm text-coral-600">{error}</p>}
  </section>;
}
