'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api, { assetUrl } from '../../../lib/api';
import PostCard from '../../../components/PostCard';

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
  if (!profile) return <p className="p-8 text-center">{error || 'Loading profile...'}</p>;
  const ownProfile = me?._id === profile.user._id;
  const saveBio = async (event) => { event.preventDefault(); try { await api.patch('/users/me', { bio }); await load(); } catch { setError('Could not save your bio.'); } };
  const uploadPhoto = async (event, kind) => {
    const image = event.target.files?.[0]; if (!image) return;
    const data = new FormData(); data.append('kind', kind); data.append('image', image);
    try { await api.post('/users/me/photo', data); await load(); } catch (err) { setError(err.response?.data?.msg || 'Could not upload image.'); }
  };
  const toggleFollow = async () => { try { const { data } = await api.post(`/users/${encodeURIComponent(username)}/follow`); setProfile((value) => ({ ...value, isFollowing: data.following, user: { ...value.user, followers: Array(data.followers).fill(null) } })); } catch { setError('Could not update follow status.'); } };
  return <section className="mx-auto max-w-3xl">
    <div className="relative mb-16 h-48 overflow-visible rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 sm:h-64">
      {profile.user.coverUrl && <img src={assetUrl(profile.user.coverUrl)} alt="Cover" className="h-full w-full rounded-xl object-cover" />}
      {ownProfile && <label className="absolute right-3 top-3 cursor-pointer rounded-lg bg-white/90 px-3 py-2 text-sm">Change cover<input type="file" accept="image/*" className="sr-only" onChange={(e) => uploadPhoto(e, 'cover')} /></label>}
      <div className="absolute -bottom-12 left-5 h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-blue-100">
        {profile.user.avatarUrl ? <img src={assetUrl(profile.user.avatarUrl)} alt="Profile" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-4xl font-bold text-blue-700">{profile.user.username[0].toUpperCase()}</div>}
      </div>
      {ownProfile && <label className="absolute -bottom-10 left-36 cursor-pointer rounded-lg border bg-white px-3 py-2 text-xs">Change photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => uploadPhoto(e, 'avatar')} /></label>}
    </div>
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-3xl font-bold">{profile.user.username}</h1><p className="mt-1 text-sm text-gray-500">{profile.user.followers.length} followers · {profile.user.following.length} following</p></div><div className="flex gap-2">{!ownProfile && <><button onClick={toggleFollow} className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">{profile.isFollowing ? 'Following' : 'Follow'}</button><button onClick={() => router.push(`/messages?user=${profile.user._id}`)} className="rounded-lg border bg-white px-4 py-2 font-semibold">Message</button></>}</div></div>
    {ownProfile ? <form onSubmit={saveBio} className="mb-6 rounded-xl bg-white p-4 shadow-sm"><label className="mb-2 block text-sm font-semibold">Bio</label><textarea value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} className="w-full rounded-lg border p-3" placeholder="Tell people a little about yourself" /><div className="mt-2 flex justify-between"><span className="text-xs text-gray-500">{bio.length}/300</span><button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save bio</button></div></form> : <p className="mb-6 rounded-xl bg-white p-4 text-gray-700 shadow-sm">{profile.user.bio || 'No bio yet.'}</p>}
    <h2 className="mb-3 text-xl font-bold">Posts</h2><div className="space-y-4">{profile.posts.length ? profile.posts.map((post) => <PostCard key={post._id} post={post} />) : <p className="rounded-xl bg-white p-5 text-gray-500">No posts yet.</p>}</div>{error && <p role="alert" className="mt-4 text-red-600">{error}</p>}
  </section>;
}
