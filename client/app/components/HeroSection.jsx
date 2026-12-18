// app/components/HeroSection.jsx
'use client';

import { motion } from 'framer-motion';

const HeroSection = () => {
  return (
    <section className="bg-gray-50 flex items-center justify-center min-h-screen pt-20">
      <div className="text-center container mx-auto px-6">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-4xl md:text-6xl font-extrabold text-gray-900 leading-tight"
        >
          Connect and Share.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-4 text-lg md:text-xl text-gray-600 max-w-2xl mx-auto"
        >
          Create an account, share what is on your mind, and catch up with the latest posts from the community.
        </motion.p>
        <motion.a
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          href="/register"
          className="mt-8 inline-block bg-blue-500 text-white py-3 px-8 rounded-full text-lg font-semibold hover:bg-blue-600 transform hover:scale-105 transition-all"
        >
          Get Started
        </motion.a>
      </div>
    </section>
  );
};

export default HeroSection;
