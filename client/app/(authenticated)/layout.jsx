'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '../components/Navbar';
import UnreadMessagesProvider from '../components/UnreadMessagesProvider';
import api from '../lib/api';

export default function AuthenticatedLayout({ children }) {
  const router = useRouter();
  const [sessionState, setSessionState] = useState('checking');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!window.localStorage.getItem('token')) {
      router.replace('/login');
      return;
    }
    api.get('/users/me').then(() => {
      setSessionState('ready');
    }).catch((error) => {
      if (error.response?.status === 401) {
        window.localStorage.removeItem('token');
        router.replace('/login');
      } else {
        setSessionState('unavailable');
      }
    });
  }, [retry, router]);

  if (sessionState === 'checking') return <main className="grid min-h-screen place-items-center bg-canvas text-sm font-medium text-slate-500">Checking your session...</main>;
  if (sessionState === 'unavailable') return <main className="grid min-h-screen place-items-center bg-canvas px-5"><section className="surface-card max-w-md p-8 text-center"><h1 className="text-xl font-extrabold text-slate-900">Can&apos;t verify your session</h1><p className="mt-2 text-sm leading-6 text-slate-500">The account service is unavailable right now. Try again in a moment.</p><button onClick={() => { setSessionState('checking'); setRetry((value) => value + 1); }} className="btn-primary mt-5">Retry</button></section></main>;

  return (
    <UnreadMessagesProvider>
      <div className="min-h-screen bg-canvas">
        <Navbar />
        <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-7 sm:px-7 lg:px-10 lg:pt-10">
          <main>{children}</main>
        </div>
      </div>
    </UnreadMessagesProvider>
  );
}
