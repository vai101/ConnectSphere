'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api, { getApiError } from '../lib/api';
import Link from 'next/link';
import AuthShell from '../components/AuthShell';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const router = useRouter(); 
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await api.post('/auth/login', formData);
      const { token } = res.data;
      window.localStorage.setItem('token', token);
      router.push('/feed');
    } catch (err) {
      setError(getApiError(err, 'Login failed. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell eyebrow="Welcome back" title="Good to see you again." description="Log in to catch up with your people.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div><label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label><input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleChange} className="field" placeholder="you@example.com" /></div>
        <div><label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required value={formData.password} onChange={handleChange} className="field" placeholder="Your password" /></div>
        {error && <p role="alert" className="rounded-xl bg-coral-50 px-4 py-3 text-sm text-coral-600">{error}</p>}
        <button type="submit" disabled={isLoading} className="btn-primary w-full !py-3.5">{isLoading ? 'Signing in...' : 'Log in to your account'}</button>
      </form>
      <p className="mt-7 text-center text-sm text-slate-500">Don&apos;t have an account? <Link href="/register" className="font-bold text-brand-700 hover:text-brand-600">Create one</Link></p>
    </AuthShell>
  );
};

export default LoginPage;
