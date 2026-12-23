'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Compass, Home, LogOut, Menu, MessageSquare, Radio, Settings, UserRound, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../lib/api';
import { useUnreadMessages } from './UnreadMessagesProvider';

const sidebarItems = [
  { href: '/feed', label: 'Feed', Icon: Home },
  { href: '/people', label: 'People', Icon: Users },
  { href: '/live', label: 'Live rooms', Icon: Radio },
  { href: '/settings', label: 'Settings', Icon: Settings },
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
    if (!token) return undefined;
    api.get('/users/me').then(({ data }) => setUsername(data.username)).catch(() => {});
    const refresh = () => api.get('/notifications/unread-count').then(({ data }) => setNoticeCount(data.count)).catch(() => {});
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('notifications:read', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('notifications:read', refresh); };
  }, []);

  useEffect(() => { setIsOpen(false); }, [pathname]);
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleLogout = () => {
    window.localStorage.removeItem('token');
    setIsLoggedIn(false);
    setUsername('');
    setIsOpen(false);
    router.push('/login');
  };

  const activeClass = (href) => pathname === href || pathname.startsWith(`${href}/`);
  const topLinkClass = (href) => `relative inline-flex items-center gap-2 rounded-xl px-1 py-2.5 text-sm font-semibold transition sm:px-3 ${activeClass(href) ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-brand-700'}`;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/75 bg-white/90 backdrop-blur-xl">
        <nav className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-2 sm:px-7 lg:px-10" aria-label="Main navigation">
          <div className="flex items-center gap-2 sm:gap-3">
            {isLoggedIn && <button type="button" onClick={() => setIsOpen(true)} aria-label="Open sidebar" aria-expanded={isOpen} aria-controls="app-sidebar" className="rounded-xl border border-slate-200 p-2 text-slate-700 transition hover:bg-slate-50 sm:p-2.5"><Menu size={21} /></button>}
            <Link href={isLoggedIn ? '/feed' : '/'} className="group flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-aqua-500 text-white shadow-md shadow-brand-100 transition group-hover:-rotate-6"><Compass size={22} strokeWidth={2.3} /></span>
              <span className="text-lg font-extrabold tracking-tight text-slate-800 sm:text-2xl">Connect<span className="text-brand-600">Sphere</span></span>
            </Link>
          </div>

          {isLoggedIn ? <div className="flex items-center gap-0.5 sm:gap-2">
            {username && <Link href={`/profile/${encodeURIComponent(username)}`} aria-label="Profile" title="Profile" className={topLinkClass('/profile')}><UserRound size={19} /><span className="hidden sm:inline">Profile</span></Link>}
            <Link href="/messages" aria-label="Messages" title="Messages" className={topLinkClass('/messages')}><span className="relative"><MessageSquare size={19} />{unreadCount > 0 && <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-coral-500 px-1 text-center text-[9px] font-bold leading-4 text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}</span><span className="hidden sm:inline">Messages</span></Link>
            <Link href="/notifications" aria-label="Notifications" title="Notifications" className={topLinkClass('/notifications')}><span className="relative"><Bell size={19} />{noticeCount > 0 && <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-coral-500 px-1 text-center text-[9px] font-bold leading-4 text-white">{noticeCount > 99 ? '99+' : noticeCount}</span>}</span><span className="hidden sm:inline">Notifications</span></Link>
          </div> : <div className="flex items-center gap-2"><Link href="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Log in</Link><Link href="/register" className="btn-primary !rounded-xl !px-4 !py-2.5 text-sm">Join the community</Link></div>}
        </nav>
      </header>

      {isLoggedIn && isOpen && <div className="fixed inset-0 z-[60]" role="presentation">
        <button type="button" tabIndex={-1} aria-label="Close sidebar" onClick={() => setIsOpen(false)} className="absolute inset-0 h-full w-full bg-slate-950/35 backdrop-blur-[1px]" />
        <aside id="app-sidebar" aria-label="App sidebar" className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col border-r border-slate-200 bg-white p-5 shadow-2xl">
          <div className="mb-6 flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">ConnectSphere menu</span><button type="button" onClick={() => setIsOpen(false)} aria-label="Close sidebar" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"><X size={20} /></button></div>
          <nav className="space-y-1" aria-label="Sidebar navigation">{sidebarItems.map(({ href, label, Icon }) => <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${activeClass(href) ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-brand-700'}`}><Icon size={19} strokeWidth={activeClass(href) ? 2.4 : 2} />{label}</Link>)}</nav>
          {username && <div className="mt-auto border-t border-slate-100 pt-4"><p className="mb-3 truncate px-3 text-sm text-slate-500">Signed in as <strong className="text-slate-700">{username}</strong></p><button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl border border-coral-100 bg-coral-50 px-3 py-3 text-sm font-semibold text-coral-600 transition hover:bg-coral-100"><LogOut size={18} />Log out</button></div>}
        </aside>
      </div>}
    </>
  );
}
