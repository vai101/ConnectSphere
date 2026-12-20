'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import api from './lib/api';

export default function HomePage() {
  const router = useRouter();
  const [sessionState, setSessionState] = useState('checking');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const token = window.localStorage.getItem('token');
    if (!token) {
      setSessionState('guest');
      return () => { active = false; };
    }

    api.get('/users/me').then(() => {
      if (active) router.replace('/feed');
    }).catch((error) => {
      if (!active) return;
      if (error.response?.status === 401) {
        window.localStorage.removeItem('token');
        setSessionState('guest');
      } else {
        setSessionState('unavailable');
      }
    });

    return () => { active = false; };
  }, [retry, router]);

  if (sessionState === 'checking') {
    return <main className="grid min-h-screen place-items-center bg-canvas"><p className="rounded-2xl border border-white bg-white/80 px-6 py-4 text-sm font-semibold text-slate-500 shadow-card">Checking your session...</p></main>;
  }

  if (sessionState === 'unavailable') {
    return <main className="grid min-h-screen place-items-center bg-canvas px-5"><section className="surface-card max-w-md p-8 text-center"><h1 className="text-xl font-extrabold text-slate-900">Can&apos;t verify your session</h1><p className="mt-2 text-sm leading-6 text-slate-500">ConnectSphere couldn&apos;t reach the account service. Try again, or continue signed out.</p><div className="mt-5 flex justify-center gap-3"><button onClick={() => { setSessionState('checking'); setRetry((value) => value + 1); }} className="btn-primary !py-2.5">Try again</button><button onClick={() => { window.localStorage.removeItem('token'); setSessionState('guest'); }} className="btn-secondary">Continue signed out</button></div></section></main>;
  }

  return <main><Navbar /><HeroSection /></main>;
}
