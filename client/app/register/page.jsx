'use client';

import Link from 'next/link';
import { useState } from 'react';
import api, { getApiError } from '../lib/api';
import { useRouter } from 'next/navigation';
import AuthShell from '../components/AuthShell';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await api.post('/auth/register', formData);
      router.push('/login');
    } catch (err) {
      setError(getApiError(err, 'Registration failed. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Join ConnectSphere" title="Make a little room for your people." description="Create an account and start sharing with your community.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div><label htmlFor="username" className="mb-2 block text-sm font-semibold text-slate-700">Username</label><input id="username" name="username" type="text" minLength={3} maxLength={30} autoComplete="username" required value={formData.username} onChange={handleChange} className="field" placeholder="Choose a username" /></div>
        <div><label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label><input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleChange} className="field" placeholder="you@example.com" /></div>
        <div><label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label><input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required value={formData.password} onChange={handleChange} className="field" placeholder="At least 8 characters" /></div>
        {error && <p role="alert" className="rounded-xl bg-coral-50 px-4 py-3 text-sm text-coral-600">{error}</p>}
        <button type="submit" disabled={isLoading} className="btn-primary w-full !py-3.5">{isLoading ? 'Creating your account...' : 'Create your account'}</button>
      </form>
      <p className="mt-7 text-center text-sm text-slate-500">Already with us? <Link href="/login" className="font-bold text-brand-700 hover:text-brand-600">Log in</Link></p>
    </AuthShell>
  );
};

export default RegisterPage;
