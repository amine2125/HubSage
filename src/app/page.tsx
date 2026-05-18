'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight, BookOpen, Layers, Zap, Shield, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.includes('github.com')) return;
    setLoading(true);
    
    try {
      const res = await fetch('/api/repo/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoUrl: url }),
      });
      const data = await res.json();
      if (data.jobId) router.push(`/chat/pending?jobId=${data.jobId}`);
    } catch (err) {
      alert('Failed to start ingestion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f4f2] text-[#171717] selection:bg-emerald-100 flex flex-col relative overflow-hidden font-sans">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-emerald-100/40 rounded-full blur-[120px] opacity-40 animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-100/30 rounded-full blur-[120px] opacity-30" />
      </div>


      <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl w-full space-y-12 text-center"
        >
          {/* Badge */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200/60 text-slate-600 text-sm font-semibold mb-2 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.07)]"
          >
            <Sparkles className="w-4 h-4 text-blue-500 fill-blue-50" />
            <span>Next-Gen Repository Intelligence</span>
          </motion.div>
          
          <div className="space-y-6">
            <h1 className="text-6xl md:text-8xl font-[900] tracking-tight text-slate-900 leading-[1.1]">
              Hub<span className="text-blue-600">Sage</span>
            </h1>
            <p className="text-slate-500 text-xl md:text-2xl max-w-2xl mx-auto leading-relaxed font-medium">
              A high-performance neural engine designed to map, understand, and explain any codebase in seconds.
            </p>
          </div>

          {/* Search Box / Command Bar */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="max-w-2xl mx-auto w-full"
          >
            <form onSubmit={handleIngest} className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-[2rem] blur opacity-25 group-focus-within:opacity-100 transition duration-1000 group-focus-within:duration-200"></div>
              
              <div className="relative bg-white border border-slate-200 rounded-[1.5rem] p-2 pr-3 flex items-center gap-2 shadow-2xl shadow-slate-200/40">
                <div className="flex-1 flex items-center pl-4">
                  <Search className="w-5 h-5 text-slate-400 mr-4" />
                  <input
                    type="text"
                    placeholder="https://github.com/owner/repository"
                    className="w-full bg-transparent py-4 focus:outline-none text-slate-800 placeholder:text-slate-300 text-lg font-medium"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    required
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={loading || !url}
                  className="bg-[#171717] hover:bg-black disabled:bg-slate-100 disabled:text-slate-400 text-white px-8 h-14 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-lg overflow-hidden group/btn"
                >
                  <AnimatePresence mode="wait">
                    {loading ? (
                      <motion.div 
                        key="loading"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="w-5 h-5 border-2 border-slate-400 border-t-white rounded-full animate-spin" 
                      />
                    ) : (
                      <motion.div 
                        key="idle"
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="flex items-center gap-2"
                      >
                        <span>Analyze</span>
                        <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </button>
              </div>
            </form>
          </motion.div>

          {/* Value Props */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-20 pt-10 border-t border-slate-100/80">
            <Feature icon={<Zap className="w-5 h-5" />} title="Ultra Fast" desc="Clones and indexes thousands of files in parallel." />
            <Feature icon={<Shield className="w-5 h-5" />} title="Private & Secure" desc="Your data is encrypted and never sold." />
            <Feature icon={<BookOpen className="w-5 h-5" />} title="Deep Context" desc="Uses RAG to find the exact code you need." />
          </div>
        </motion.div>
      </main>

      {/* Empty Footer for spacing */}
      <footer className="p-8" />
    </div>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="flex flex-col items-center gap-4 group cursor-default">
      <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm group-hover:border-blue-200 group-hover:text-blue-600 group-hover:bg-blue-50/30 transition-all duration-300">
        {icon}
      </div>
      <div className="space-y-1">
        <h3 className="font-bold text-slate-900">{title}</h3>
        <p className="text-slate-500 text-sm">{desc}</p>
      </div>
    </div>
  );
}
