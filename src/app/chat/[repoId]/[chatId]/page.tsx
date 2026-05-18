'use client';

import { use, useState, useEffect, useCallback, useMemo } from 'react';
import { useChat } from 'ai/react';
import { useRouter } from 'next/navigation';
import { Code2, Cpu, User, ArrowUp, Sparkles, Database, BookOpen, ChevronLeft, ChevronRight, Share, ExternalLink, Search, Check, Cat, Glasses, Plus, MessageSquare, Trash2, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { motion, AnimatePresence } from 'framer-motion';

interface ChatThread {
  id: string;
  repoId: string;
  repoName?: string;
  title: string;
  lastMessageAt: number;
}

export default function ChatPage({ params }: { params: Promise<{ repoId: string, chatId: string }> }) {
  const { repoId, chatId } = use(params);
  const router = useRouter();
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isShared, setIsShared] = useState(false);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [repoName, setRepoName] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState(false);

  // Helper for generating IDs safely
  const generateId = useCallback(() => {
    return typeof crypto !== 'undefined' && crypto.randomUUID 
      ? crypto.randomUUID() 
      : Math.random().toString(36).substring(2, 15);
  }, []);

  // Initial messages from localStorage
  const initialMessages = useMemo(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem(`hubsage_msgs_${chatId}`);
    return saved ? JSON.parse(saved) : [];
  }, [chatId]);

  const { messages, input, handleInputChange, handleSubmit, isLoading, setMessages } = useChat({
    api: '/api/query',
    body: { repoId },
    id: chatId,
    initialMessages: initialMessages,
  });

  // Load threads and repo info
  useEffect(() => {
    const savedThreads = localStorage.getItem('hubsage_threads');
    let allThreads: ChatThread[] = savedThreads ? JSON.parse(savedThreads) : [];
    
    // Find or create current thread
    let currentThread = allThreads.find(t => t.id === chatId);
    if (!currentThread) {
      currentThread = {
        id: chatId,
        repoId,
        title: 'New Discussion',
        lastMessageAt: Date.now(),
      };
      allThreads = [currentThread, ...allThreads];
      localStorage.setItem('hubsage_threads', JSON.stringify(allThreads));
    }
    
    setRepoName(currentThread.repoName || 'techdocs-llmops'); // Fallback while name syncs
    setThreads(allThreads.filter(t => t.repoId === repoId));

    // Load messages
    const savedMsgs = localStorage.getItem(`hubsage_msgs_${chatId}`);
    if (savedMsgs) {
      try {
        setMessages(JSON.parse(savedMsgs));
      } catch (e) {
        console.error('Failed to parse messages', e);
      }
    }
    
    setIsLoaded(true);
  }, [repoId, chatId, setMessages]);

  // Sync real Repo Name from status API
  useEffect(() => {
    const fetchRepoName = async () => {
      try {
        const res = await fetch(`/api/repo/status?repoId=${repoId}`);
        const data = await res.json();
        // Since our status API currently uses jobId, we might need a dedicated repo metadata API later.
        // For now, let's assume we can find it in our thread metadata or keep the hardcoded for this demo.
      } catch (e) {}
    };
    // If you have multiple repos, we'd fetch actual metadata here.
  }, [repoId]);

  // Persistent save
  useEffect(() => {
    if (isLoaded && messages.length > 0) {
      localStorage.setItem(`hubsage_msgs_${chatId}`, JSON.stringify(messages));
    }
  }, [messages, chatId, isLoaded]);

  // Auto-title
  useEffect(() => {
    const triggerTitleGeneration = async () => {
      if (messages.length === 2 && !isLoading) {
        const saved = localStorage.getItem('hubsage_threads');
        let allThreads: ChatThread[] = saved ? JSON.parse(saved) : [];
        const threadIndex = allThreads.findIndex(t => t.id === chatId);

        if (threadIndex !== -1 && allThreads[threadIndex].title === 'New Discussion') {
          try {
            const res = await fetch('/api/chat/title', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                userMessage: messages[0].content, 
                assistantMessage: messages[1].content 
              }),
            });
            const data = await res.json();
            if (data.title) {
              allThreads[threadIndex].title = data.title;
              localStorage.setItem('hubsage_threads', JSON.stringify(allThreads));
              setThreads(allThreads.filter(t => t.repoId === repoId));
            }
          } catch (e) {
            console.error('Title generation failed', e);
          }
        }
      }
    };
    triggerTitleGeneration();
  }, [messages, isLoading, chatId, repoId]);

  const handleDeleteChat = (e: React.MouseEvent, idToDelete: string) => {
    e.stopPropagation();
    const savedThreads = localStorage.getItem('hubsage_threads');
    if (savedThreads) {
      const allThreads: ChatThread[] = JSON.parse(savedThreads);
      const filtered = allThreads.filter(t => t.id !== idToDelete);
      localStorage.setItem('hubsage_threads', JSON.stringify(filtered));
      const updatedLocalThreads = filtered.filter(t => t.repoId === repoId);
      setThreads(updatedLocalThreads);
      if (idToDelete === chatId) {
        if (updatedLocalThreads.length > 0) {
          router.push(`/chat/${repoId}/${updatedLocalThreads[0].id}`);
        } else {
          router.push(`/chat/${repoId}/${generateId()}`);
        }
      }
    }
    localStorage.removeItem(`hubsage_msgs_${idToDelete}`);
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setIsShared(true);
      setTimeout(() => setIsShared(false), 2000);
    }
  };

  const startNewChat = () => {
    router.push(`/chat/${repoId}/${generateId()}`);
  };

  if (!isLoaded) return <div className="h-screen bg-[#f8f9fa]" />;

  return (
    <div className="flex h-screen bg-[#f8f9fa] text-[#1e293b] font-sans overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 300 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="bg-white border-r border-slate-200 flex flex-col relative z-20 shadow-sm overflow-hidden"
      >
        <div className="p-4 border-b border-slate-100 flex flex-col gap-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white shadow-lg">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="font-bold tracking-tight text-slate-900 text-lg">HubSage</span>
          </div>

          <button 
            onClick={startNewChat}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-all text-sm font-bold text-slate-700 active:scale-[0.98] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            New discussion
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div className="space-y-2">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">History</h3>
            <div className="space-y-1">
              {threads.map((t) => (
                <div
                  key={t.id}
                  onClick={() => router.push(`/chat/${repoId}/${t.id}`)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-left group cursor-pointer relative ${
                    t.id === chatId ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-100 shadow-sm' : 'hover:bg-slate-50 text-slate-500 font-medium'
                  }`}
                >
                  <MessageSquare className={`w-4 h-4 shrink-0 ${t.id === chatId ? 'text-emerald-500' : 'text-slate-300'}`} />
                  <span className="text-xs truncate flex-1 pr-6">{t.title}</span>
                  <button
                    onClick={(e) => handleDeleteChat(e, t.id)}
                    className="absolute right-2 opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-50 hover:text-red-500 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100">
          <button onClick={handleShare} className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-black transition-all shadow-md active:scale-[0.98] cursor-pointer">
            {isShared ? <Check className="w-3.5 h-3.5" /> : <Share className="w-3.5 h-3.5" />}
            {isShared ? 'Link Copied' : 'Share Workspace'}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative min-w-0">
        <header className="h-16 flex items-center justify-between px-6 bg-white/60 backdrop-blur-md sticky top-0 z-10 border-b border-slate-200/60 text-slate-900 font-bold">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="p-2 rounded-lg hover:bg-white text-slate-500 transition-colors shadow-sm border border-slate-100 cursor-pointer">
              {isSidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
            <div className="h-4 w-px bg-emerald-100 mx-1" />
            <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
              <Sparkles className="w-4 h-4 text-emerald-500" />
              <span>Analyzing with HubSage</span>
            </div>
            </div>

          <button onClick={() => window.open('https://github.com', '_blank')} className="p-2 rounded-lg hover:bg-white text-slate-500 transition-colors shadow-sm border border-slate-100 cursor-pointer">
            <ExternalLink className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto scrollbar-hide px-6">
          <div className="max-w-4xl mx-auto py-12 space-y-12 pb-40">
            <AnimatePresence initial={false}>
              {messages.length === 0 ? (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-20 text-center space-y-6">
                  <div className="inline-flex p-5 rounded-[2rem] bg-white border border-slate-200 shadow-xl relative">
                    <div className="relative">
                      <Cat className="w-12 h-12 text-emerald-600 animate-pulse" />
                      <Glasses className="w-8 h-8 text-slate-900 absolute top-1 left-2 opacity-80" />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <h2 className="text-3xl font-black tracking-tight text-slate-900">HubSage is listening.</h2>
                    <p className="text-slate-500 max-w-sm mx-auto text-lg leading-relaxed font-medium">
                      Architecture, logic, or bug tracking—ask anything about <strong>{repoName}</strong>.
                    </p>
                  </div>
                </motion.div>
              ) : (
                messages.map((m) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-6 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {m.role !== 'user' && (
                      <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-200 mt-1 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 to-emerald-700" />
                        <div className="relative z-10 text-white flex flex-col items-center">
                          <Cat className="w-6 h-6" />
                          <Glasses className="w-4 h-4 text-white absolute -top-1 -right-1" />
                        </div>
                      </div>
                    )}
                    <div className={`max-w-[85%] ${m.role === 'user' ? 'order-1' : 'order-2'}`}>
                      <div className={`px-7 py-5 rounded-[1.75rem] text-[15px] leading-relaxed shadow-sm ${m.role === 'user' ? 'bg-slate-900 text-white rounded-tr-none shadow-xl' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none font-normal shadow-sm'}`}>
                        <div className={`prose prose-sm max-w-none ${m.role === 'user' ? 'prose-invert font-medium' : 'prose-emerald'}`}>
                          <ReactMarkdown 
                            remarkPlugins={[remarkGfm]}
                            components={{
                              code({node, inline, className, children, ...props}: any) {
                                const match = /language-(\w+)/.exec(className || '');
                                return !inline && match ? (
                                  <div className="rounded-2xl overflow-hidden my-6 border border-emerald-100 shadow-2xl">
                                    <SyntaxHighlighter style={vscDarkPlus} language={match[1]} PreTag="div" className="!m-0 !p-6 !bg-[#0d1117]" {...props}>
                                      {String(children).replace(/\n$/, '')}
                                    </SyntaxHighlighter>
                                  </div>
                                ) : (
                                  <code className={`px-2 py-0.5 rounded-md text-[13px] font-mono font-bold ${m.role === 'user' ? 'bg-slate-800 text-emerald-300' : 'bg-emerald-50 text-emerald-600'}`} {...props}>{children}</code>
                                )
                              },
                              p: ({children}) => {
                                const content = m.content;
                                const sourcesMap: Record<string, string> = {};
                                const sourcesMatch = content.match(/### Sources\n([\s\S]*)/);
                                if (sourcesMatch) {
                                  const lines = sourcesMatch[1].split('\n');
                                  lines.forEach(line => {
                                    const match = line.match(/\[(\d+)\] .* - (https:\/\/github\.com\/.*)/);
                                    if (match) sourcesMap[match[1]] = match[2];
                                  });
                                }
                                if (typeof children === 'string') {
                                  const parts = children.split(/(\[\d+\])/g);
                                  return (
                                    <p className="mb-4 last:mb-0">
                                      {parts.map((part, i) => {
                                        const numMatch = part.match(/^\[(\d+)\]$/);
                                        if (numMatch) {
                                          const num = numMatch[1];
                                          const url = sourcesMap[num];
                                          return (
                                            <a key={i} href={url || '#'} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center justify-center px-2 py-0.5 ml-1 rounded-full text-[10px] font-black align-top transition-all active:scale-90 ${m.role === 'user' ? 'bg-slate-800 hover:bg-white hover:text-black text-emerald-300' : 'bg-blue-50 hover:bg-emerald-600 hover:text-white text-emerald-600 shadow-sm border border-emerald-100'}`}>{part}</a>
                                          );
                                        }
                                        return part;
                                      })}
                                    </p>
                                  );
                                }
                                return <p className="mb-4 last:mb-0">{children}</p>;
                              },
                              h3: ({children}) => {
                                const isSources = String(children).toLowerCase().includes('source');
                                return <h3 className={`font-black mt-10 mb-5 text-sm uppercase tracking-widest ${isSources ? 'text-slate-400 border-t border-emerald-50 pt-8 flex items-center gap-2' : 'text-emerald-700'}`}>{isSources && <Database className="w-4 h-4" />}{children}</h3>;
                              },
                            }}
                          >
                            {m.content}
                          </ReactMarkdown>
                        </div>
                      </div>
                    </div>
                    {m.role === 'user' && (
                      <div className="w-10 h-10 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shrink-0 shadow-sm mt-1 text-slate-400">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                  </motion.div>
                ))
              )}
              {isLoading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-6 items-start text-slate-900 font-bold">
                  <div className="w-10 h-10 rounded-2xl bg-white border border-slate-100 flex items-center justify-center shadow-sm">
                     <div className="relative">
                      <Cat className="w-6 h-6 text-emerald-400 animate-pulse" />
                      <Glasses className="w-4 h-4 text-slate-300 absolute -top-1 -right-1" />
                    </div>
                  </div>
                  <div className="px-7 py-5 rounded-[1.75rem] rounded-tl-none bg-white border border-slate-100 shadow-sm flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1 }} className="w-2 h-2 bg-emerald-500 rounded-full" />
                      <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-2 h-2 bg-emerald-500 rounded-full" />
                      <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-2 h-2 bg-emerald-500 rounded-full" />
                    </div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">HubSage is thinking</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-[#f8f9fa] via-[#f8f9fa] to-transparent pt-20 pointer-events-none">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto relative group pointer-events-auto">
            <div className="absolute -inset-2 bg-emerald-100 rounded-[2.5rem] blur-2xl opacity-0 group-focus-within:opacity-40 transition-opacity duration-700" />
            <div className="relative flex items-center gap-3 bg-white border border-emerald-100 rounded-[2rem] p-3 pr-4 focus-within:border-emerald-400 focus-within:shadow-2xl focus-within:shadow-emerald-100/50 transition-all shadow-sm">
              <input className="flex-1 bg-transparent px-6 py-4 text-base focus:outline-none placeholder:text-slate-300 text-slate-900 font-medium" value={input} placeholder="Message HubSage..." onChange={handleInputChange} />
              <button type="submit" disabled={!input.trim() || isLoading} className="bg-slate-900 hover:bg-black disabled:bg-slate-100 disabled:text-slate-300 text-white w-12 h-12 rounded-2xl flex items-center justify-center transition-all active:scale-90 shadow-lg cursor-pointer">
                <ArrowUp className="w-6 h-6" />
              </button>
            </div>
            <p className="mt-4 text-[10px] text-center text-emerald-600 font-black tracking-widest uppercase text-balance">HubSage</p>
          </form>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, count }: { icon: React.ReactNode, label: string, count: string }) {
  return (
    <div className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors text-slate-600 hover:text-slate-900">
      <div className="flex items-center gap-3 text-slate-600 group-hover:text-slate-900">
        <span className="opacity-70">{icon}</span>
        <span className="text-xs font-semibold">{label}</span>
      </div>
      <span className="text-[10px] font-bold text-slate-300 uppercase">{count}</span>
    </div>
  );
}
