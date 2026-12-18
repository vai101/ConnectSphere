import Link from 'next/link';
import { Compass, Heart, MessageCircle, Sparkles } from 'lucide-react';

export default function AuthShell({ eyebrow, title, description, children }) {
  return (
    <main className="min-h-screen bg-canvas px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="mb-7 inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-800"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-aqua-500 text-white"><Compass size={20} /></span>Connect<span className="-ml-2 text-brand-600">Sphere</span></Link>
        <div className="grid overflow-hidden rounded-[2rem] border border-white bg-white shadow-float lg:min-h-[650px] lg:grid-cols-[0.92fr_1.08fr]">
          <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border-[40px] border-white/5" />
            <div className="absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-aqua-500/20 blur-2xl" />
            <div className="relative"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold"><Sparkles size={15} /> A space for your people</span><h2 className="mt-10 max-w-md text-4xl font-extrabold leading-tight">Good conversations make the day.</h2><p className="mt-5 max-w-sm leading-7 text-blue-100">Keep up with friends, share a small moment, and make room for the people who matter.</p></div>
            <div className="relative space-y-3"><div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-coral-100"><Heart size={19} /></span><span className="text-sm font-medium text-blue-50">Share the moments worth keeping</span></div><div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-aqua-100"><MessageCircle size={19} /></span><span className="text-sm font-medium text-blue-50">Pick up right where you left off</span></div></div>
          </aside>
          <section className="flex items-center p-7 sm:p-10 lg:p-14"><div className="mx-auto w-full max-w-md"><p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-600">{eyebrow}</p><h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{title}</h1><p className="mt-3 text-slate-500">{description}</p><div className="mt-8">{children}</div></div></section>
        </div>
        <p className="mt-5 text-center text-xs text-slate-400">A friendly space, made for everyday connection.</p>
      </div>
    </main>
  );
}
