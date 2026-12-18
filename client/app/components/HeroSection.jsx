'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, MessageCircle, Sparkles, UsersRound } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="relative isolate overflow-hidden bg-canvas">
      <div className="pointer-events-none absolute -left-40 top-20 -z-10 h-96 w-96 rounded-full bg-brand-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -right-28 bottom-0 -z-10 h-[32rem] w-[32rem] rounded-full bg-aqua-100/60 blur-3xl" />
      <div className="mx-auto grid min-h-[calc(100vh-76px)] max-w-[1440px] items-center gap-12 px-6 py-16 sm:px-10 lg:grid-cols-[1fr_0.9fr] lg:gap-16 lg:px-16 lg:py-20">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-4 py-2 text-sm font-semibold text-brand-700 shadow-sm"><Sparkles size={16} /> A little more connected</div>
          <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">Your people.<br /><span className="bg-gradient-to-r from-brand-600 via-brand-500 to-aqua-600 bg-clip-text text-transparent">Your kind of space.</span></h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600 sm:text-xl">Share a moment, pick up a conversation, and keep the people you care about close.</p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/register" className="btn-primary rounded-2xl !px-6 !py-4 text-base">Join ConnectSphere <ArrowRight size={18} /></Link>
            <Link href="/login" className="btn-secondary !rounded-2xl !px-6 !py-4">I already have an account</Link>
          </div>
          <div className="mt-12 flex items-center gap-4 text-sm text-slate-500"><div className="flex -space-x-2"><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-canvas bg-coral-100 font-bold text-coral-600">J</span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-canvas bg-aqua-100 font-bold text-aqua-600">M</span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-canvas bg-brand-100 font-bold text-brand-700">A</span></div><span>A friendly place to share your everyday</span></div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }} className="relative mx-auto w-full max-w-[560px]">
          <div className="absolute inset-8 rounded-[3rem] bg-gradient-to-br from-brand-200 via-white to-aqua-200 blur-2xl" />
          <div className="relative rounded-[2rem] border border-white/80 bg-white/75 p-4 shadow-float backdrop-blur-xl sm:p-6">
            <div className="mb-5 flex items-center justify-between px-2"><div><p className="text-sm font-semibold text-slate-500">YOUR COMMUNITY</p><p className="mt-1 text-xl font-bold text-slate-800">A good day to say hello</p></div><span className="grid h-11 w-11 place-items-center rounded-2xl bg-aqua-50 text-aqua-600"><UsersRound /></span></div>
            <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-coral-100 to-coral-50 font-bold text-coral-600">S</div><div><p className="font-bold text-slate-800">samira.lee</p><p className="text-xs text-slate-400">A few minutes ago</p></div><span className="ml-auto h-2.5 w-2.5 rounded-full bg-aqua-500 ring-4 ring-aqua-50" /></div>
              <div className="mt-5 rounded-2xl bg-gradient-to-br from-brand-50 via-white to-aqua-50 p-6"><p className="text-lg font-semibold leading-7 text-slate-700">Found a new little coffee spot today. Saving you the window seat next time ☕</p><div className="mt-7 flex h-24 items-end gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-aqua-100 to-brand-100 px-5"><span className="h-12 w-12 rounded-t-full bg-coral-300/70" /><span className="h-16 w-16 rounded-t-full bg-brand-300/70" /><span className="h-10 w-10 rounded-t-full bg-aqua-400/70" /><span className="ml-auto mb-4 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700">little joys</span></div></div>
              <div className="mt-4 flex items-center gap-5 text-sm text-slate-400"><span className="inline-flex items-center gap-1.5"><Heart size={16} className="text-coral-500" /> 12</span><span className="inline-flex items-center gap-1.5"><MessageCircle size={16} /> 4 replies</span></div>
            </article>
            <div className="absolute -left-5 top-1/2 hidden -translate-y-1/2 rounded-2xl border border-white bg-white p-4 shadow-card sm:block"><div className="grid h-10 w-10 place-items-center rounded-xl bg-coral-50 text-coral-500"><Heart size={19} fill="currentColor" /></div></div>
            <div className="absolute -right-4 bottom-10 hidden rounded-2xl border border-white bg-white p-4 shadow-card sm:block"><div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><span className="h-2 w-2 rounded-full bg-aqua-500" /> Friends are around</div></div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
