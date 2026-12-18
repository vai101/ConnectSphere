'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '../components/Navbar';
import UnreadMessagesProvider from '../components/UnreadMessagesProvider';

export default function AuthenticatedLayout({ children }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!window.localStorage.getItem('token')) {
      router.replace('/login');
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) return <main className="min-h-screen bg-gray-100 pt-24 text-center text-gray-600">Checking your session…</main>;

  return (
    <UnreadMessagesProvider>
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      <div className="mx-auto max-w-5xl px-4 pb-8 pt-24 sm:px-6">
        <main>{children}</main>
      </div>
    </div>
    </UnreadMessagesProvider>
  );
}
