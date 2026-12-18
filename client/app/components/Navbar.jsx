'use client';

import Link from 'next/link';
import { Menu, MessageSquare, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../lib/api';
import { useUnreadMessages } from './UnreadMessagesProvider';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const { unreadCount } = useUnreadMessages();
  const router = useRouter();

  useEffect(() => {
    const token = Boolean(window.localStorage.getItem('token'));
    setIsLoggedIn(token);
    if (token) api.get('/users/me').then(({ data }) => setUsername(data.username)).catch(() => {});
  }, []);

  const handleLogout = () => {
    window.localStorage.removeItem('token');
    setIsLoggedIn(false);
    setUsername('');
    setIsOpen(false);
    router.push('/login');
  };

  const closeMenu = () => setIsOpen(false);
  const links = isLoggedIn ? (
    <>
      <Link href="/feed" onClick={closeMenu} className="text-gray-700 hover:text-blue-600">Feed</Link>
      <Link href="/people" onClick={closeMenu} className="text-gray-700 hover:text-blue-600">People</Link>
      <Link href="/messages" onClick={closeMenu} className="relative inline-flex items-center gap-2 text-gray-700 hover:text-blue-600"><MessageSquare size={17} />Messages{unreadCount > 0 && <span className="min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-center text-xs font-bold leading-4 text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}</Link>
      <Link href="/live" onClick={closeMenu} className="text-gray-700 hover:text-blue-600">Live</Link>
      {username && <Link href={`/profile/${encodeURIComponent(username)}`} onClick={closeMenu} className="text-gray-700 hover:text-blue-600">Profile</Link>}
      <button onClick={handleLogout} className="rounded-md bg-red-500 px-4 py-2 text-white hover:bg-red-600">Log out</button>
    </>
  ) : (
    <>
      <Link href="/login" onClick={closeMenu} className="text-gray-700 hover:text-blue-600">Log in</Link>
      <Link href="/register" onClick={closeMenu} className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">Sign up</Link>
    </>
  );

  return (
    <nav className="fixed left-0 top-0 z-50 w-full bg-white shadow-md">
      <div className="container mx-auto flex items-center justify-between px-6 py-3">
        <Link href="/" className="text-2xl font-bold text-gray-800" onClick={closeMenu}>ConnectSphere</Link>
        <div className="hidden items-center space-x-6 md:flex">{links}</div>
        <button
          type="button"
          className="rounded p-2 text-gray-700 hover:bg-gray-100 md:hidden"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      {isOpen && <div className="flex flex-col gap-4 border-t px-6 py-4 md:hidden">{links}</div>}
    </nav>
  );
}
