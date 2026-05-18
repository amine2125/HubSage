'use client';

import { Suspense } from 'react';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Loader2, CheckCircle2, Circle, Cpu, Database, Zap, Search, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function PendingPageContent() {
  const searchParams = useSearchParams();
  const jobId = searchParams.get('jobId');
  const router = useRouter();
  const [status, setStatus] = useState('Initializing Engine');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!jobId) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/repo/status?jobId=${jobId}`);
        const data = await res.json();
        
        if (data.status === 'completed') {
          setStatus('Neural Index Ready');
          setProgress(100);
          setTimeout(() => {
            const chatId = crypto.randomUUID();
            router.push(`/chat/${data.repoId}/${chatId}`);
          }, 1000);
        } else {
          setProgress(data.progress || 0);
          if (data.progress < 30) setStatus('Syncing Repository');
          else if (data.progress < 70) setStatus('Deconstructing Architecture');
          else setStatus('Mapping Semantic Vectors');
        }
      } catch (err) {
        setStatus('Analysis Interrupted');
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [jobId, router]);

  return (
    <div className="min-h-screen bg-[#f0f4f2] text-slate-900 flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-100/50 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl w-full bg-white rounded-[2.5rem] shadow-[0_30px_100px_-15px_rgba(0,0,0,0.06)] p-12 border border-emerald-50 relative z-10"
      >
        
        <div className="text-center space-y-6 mb-12">
          <div className="relative inline-block">
            <div className="w-20 h-20 bg-emerald-900 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-emerald-300 relative z-10">
              <Cpu className="w-10 h-10 animate-pulse" />
            </div>
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
              className="absolute -inset-4 border-2 border-dashed border-emerald-200 rounded-full opacity-50" 
            />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Analyzing Codebase
            </h1>
            <p className="text-slate-500 font-medium leading-relaxed">
              HubSage is deconstructing the repository to build a high-fidelity semantic index.
            </p>
          </div>
        </div>

        <div className="space-y-8">
          <div className="space-y-3">
            <div className="flex justify-between text-[11px] font-black uppercase tracking-widest text-slate-400 px-1">
              <span>{status}</span>
              <span className="text-blue-600">{progress}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden p-0.5 border border-slate-50 shadow-inner">
              <motion.div 
                className="bg-blue-600 h-full rounded-full shadow-[0_0_10px_rgba(37,99,235,0.3)]" 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8, ease: "circOut" }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <StatusChip icon={<Zap className="w-3.5 h-3.5" />} label="Source Fetch" completed={progress > 10} active={progress <= 10} />
            <StatusChip icon={<Search className="w-3.5 h-3.5" />} label="AST Parsing" completed={progress > 30} active={progress > 10 && progress <= 30} />
            <StatusChip icon={<Database className="w-3.5 h-3.5" />} label="Vectorizing" completed={progress > 70} active={progress > 30 && progress <= 70} />
            <StatusChip icon={<ShieldCheck className="w-3.5 h-3.5" />} label="Finalizing" completed={progress === 100} active={progress > 70 && progress < 100} />
          </div>
        </div>

      </motion.div>

      <footer className="mt-12 text-[10px] font-bold text-slate-400 uppercase tracking-[0.3em]">
        Neural Processing in Progress
      </footer>
    </div>
  );
}

export default function PendingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#f0f4f2] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-700" />
      </div>
    }>
      <PendingPageContent />
    </Suspense>
  );
}

function StatusChip({ icon, label, completed, active }: { icon: React.ReactNode, label: string, completed: boolean, active: boolean }) {
  return (
    <div className={`flex items-center gap-2.5 p-3.5 rounded-2xl border transition-all duration-500 ${
      completed ? 'bg-slate-50 border-slate-100 text-slate-400' : 
      active ? 'bg-blue-50 border-blue-100 text-blue-600 shadow-sm' : 
      'bg-transparent border-slate-100 text-slate-300 opacity-60'
    }`}>
      <div className={`p-1.5 rounded-lg ${completed ? 'bg-slate-100' : active ? 'bg-blue-600 text-white' : 'bg-slate-50'}`}>
        {completed ? <CheckCircle2 className="w-3 h-3 text-green-500" /> : icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </div>
  );
}