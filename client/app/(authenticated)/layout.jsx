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

  if (!ready) return <main className="grid min-h-screen place-items-center bg-canvas text-sm font-medium text-slate-500">Checking your session...</main>;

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
