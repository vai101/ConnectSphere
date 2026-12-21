'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Compass, Home, LogOut, Menu, MessageSquare, Radio, UserRound, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useUnreadMessages } from './UnreadMessagesProvider';

const navItems = [
  { href: '/feed', label: 'Feed', Icon: Home },
  { href: '/people', label: 'People', Icon: Users },
  { href: '/messages', label: 'Messages', Icon: MessageSquare },
  { href: '/notifications', label: 'Notifications', Icon: Bell },
  { href: '/live', label: 'Live', Icon: Radio },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [noticeCount, setNoticeCount] = useState(0);
  const { unreadCount } = useUnreadMessages();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = Boolean(window.localStorage.getItem('token'));
    setIsLoggedIn(token);
    if (token) {
      api.get('/users/me').then(({ data }) => setUsername(data.username)).catch(() => {});
      const refresh = () => api.get('/notifications/unread-count').then(({ data }) => setNoticeCount(data.count)).catch(() => {});
      refresh(); const timer = window.setInterval(refresh, 30000);
      window.addEventListener('notifications:read', refresh);
      return () => { window.clearInterval(timer); window.removeEventListener('notifications:read', refresh); };
    }
  }, []);

  useEffect(() => { setIsOpen(false); }, [pathname]);

  const handleLogout = () => {
    window.localStorage.removeItem('token');
    setIsLoggedIn(false);
    setUsername('');
    setIsOpen(false);
    router.push('/login');
  };

  const renderLinks = () => isLoggedIn ? (
    <>
      {navItems.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return <Link key={href} href={href} className={`relative flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-brand-700'}`}>
          <Icon size={18} strokeWidth={active ? 2.4 : 2} />{label}
          {label === 'Messages' && unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-coral-500 px-1.5 py-0.5 text-center text-[10px] font-bold leading-4 text-white shadow-sm">{unreadCount > 99 ? '99+' : unreadCount}</span>}
          {label === 'Notifications' && noticeCount > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-coral-500 px-1.5 py-0.5 text-center text-[10px] font-bold leading-4 text-white shadow-sm">{noticeCount > 99 ? '99+' : noticeCount}</span>}
        </Link>;
      })}
      {username && <Link href={`/profile/${encodeURIComponent(username)}`} className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${pathname.startsWith('/profile') ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-brand-700'}`}><UserRound size={18} />Profile</Link>}
      <Link href="/settings" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-brand-700">Settings</Link>
      <button onClick={handleLogout} className="ml-1 flex items-center gap-2 rounded-xl border border-coral-100 bg-coral-50 px-3.5 py-2.5 text-sm font-semibold text-coral-600 transition hover:bg-coral-100"><LogOut size={17} />Log out</button>
    </>
  ) : (
    <>
      <Link href="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Log in</Link>
      <Link href="/register" className="btn-primary !rounded-xl !px-4 !py-2.5 text-sm">Join the community</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/75 bg-white/90 backdrop-blur-xl">
      <nav className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-4 sm:px-7 lg:px-10" aria-label="Main navigation">
        <Link href={isLoggedIn ? '/feed' : '/'} className="group flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-aqua-500 text-white shadow-md shadow-brand-100 transition group-hover:-rotate-6"><Compass size={22} strokeWidth={2.3} /></span>
          <span className="text-xl font-extrabold tracking-tight text-slate-800 sm:text-2xl">Connect<span className="text-brand-600">Sphere</span></span>
        </Link>
        <div className="hidden items-center gap-1 lg:flex">{renderLinks()}</div>
        <div className="hidden items-center gap-2 md:flex lg:hidden">{renderLinks()}</div>
        <button type="button" className="rounded-xl border border-slate-200 p-2.5 text-slate-700 hover:bg-slate-50 md:hidden" aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)}>
          {isOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </nav>
      {isOpen && <div className="border-t border-slate-100 bg-white px-4 pb-5 pt-3 md:hidden"><div className="mx-auto flex max-w-[1440px] flex-col gap-1">{renderLinks()}</div></div>}
    </header>
  );
}
