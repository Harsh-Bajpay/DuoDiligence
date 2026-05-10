import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { 
  Briefcase, Search, TerminalSquare, FileText, CheckCircle2, 
  Loader2, Globe, TrendingUp, AlertTriangle, Github, Newspaper,
  LayoutDashboard, History, Settings, ChevronRight, Activity, ShieldAlert, Zap, BarChart3
} from "lucide-react";
import { cn } from "./lib/utils";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';

interface Metrics {
  marketSentimentScore: number;
  techHealthScore: number;
  growthPotentialScore: number;
  riskLevel: string;
}

export default function App() {
  const [companyName, setCompanyName] = useState("");
  const [companyUrl, setCompanyUrl] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusUpdates, setStatusUpdates] = useState<{ id: string, message: string }[]>([]);
  const [reportChunk, setReportChunk] = useState("");
  const [finalReport, setFinalReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [view, setView] = useState<'new' | 'dashboard'>('new');

  const statusEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (statusEndRef.current) {
      statusEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [statusUpdates]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName || !companyUrl) return;

    setView('dashboard');
    setIsGenerating(true);
    setFinalReport(null);
    setReportChunk("");
    setStatusUpdates([]);
    setError(null);
    setMetrics(null);

    try {
      const response = await fetch("/api/diligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName, companyUrl }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("Failed to read server response");

      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || "";

        let currentEvent = "";
        
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            currentEvent = line.substring(7).trim();
          } else if (line.startsWith("data: ")) {
            const dataStr = line.substring(6).trim();
            if (dataStr && currentEvent) {
              try {
                const data = JSON.parse(dataStr);
                if (currentEvent === "status") {
                  setStatusUpdates(prev => [...prev, { id: crypto.randomUUID(), message: data.message }]);
                } else if (currentEvent === "chunk") {
                  setReportChunk(prev => prev + data.text);
                } else if (currentEvent === "done") {
                  setFinalReport(data.report);
                  setIsGenerating(false);
                } else if (currentEvent === "error") {
                  setError(data.message);
                  setIsGenerating(false);
                } else if (currentEvent === "metrics") {
                  setMetrics(data);
                }
              } catch (e) {
                console.error("Error parsing SSE data", e, dataStr);
              }
            }
            currentEvent = ""; 
          }
        }
      }
    } catch (err: any) {
      setError(err.message || "An error occurred");
      setIsGenerating(false);
    }
  };

  const reset = () => {
    setView('new');
    setCompanyName("");
    setCompanyUrl("");
    setFinalReport(null);
    setReportChunk("");
    setStatusUpdates([]);
    setMetrics(null);
    setError(null);
  };

  const chartData = metrics ? [
    { subject: 'Sentiment', A: metrics.marketSentimentScore, fullMark: 100 },
    { subject: 'Tech', A: metrics.techHealthScore, fullMark: 100 },
    { subject: 'Growth', A: metrics.growthPotentialScore, fullMark: 100 },
    { subject: 'Stability', A: metrics.riskLevel === 'Low' ? 90 : metrics.riskLevel === 'Medium' ? 60 : metrics.riskLevel === 'High' ? 30 : 10, fullMark: 100 },
  ] : [];

  return (
    <div className="flex h-screen bg-[#0A0A0B] text-slate-200 font-sans overflow-hidden selection:bg-indigo-500/30">
      
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-shrink-0 border-r border-white/10 bg-black/40 backdrop-blur-xl flex-col z-20">
        <div className="p-6 border-b border-white/10 flex items-center gap-3">
          <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
            <Briefcase className="w-5 h-5" />
          </div>
          <h1 className="font-bold text-lg text-white tracking-tight">DueDiligence<span className="text-indigo-400">.AI</span></h1>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <button onClick={reset} className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors", view === 'new' ? "bg-indigo-500/10 text-indigo-400" : "text-slate-400 hover:bg-white/5 hover:text-slate-200")}>
            <Search className="w-4 h-4" /> New Search
          </button>
          <button onClick={() => view === 'new' ? undefined : setView('dashboard')} className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors", view === 'dashboard' ? "bg-indigo-500/10 text-indigo-400" : "text-slate-400 hover:bg-white/5 hover:text-slate-200", view === 'new' && "opacity-50 cursor-not-allowed")}>
            <LayoutDashboard className="w-4 h-4" /> Active Analysis
          </button>
          <div className="pt-4 mt-4 border-t border-white/10">
            <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Recent Reports</p>
            <button className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:bg-white/5 hover:text-slate-300 transition-colors pointer-events-none opacity-50">
              <span className="flex items-center gap-3"><History className="w-4 h-4" /> Stripe</span>
              <span className="text-[10px] text-slate-600">2d</span>
            </button>
            <button className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium text-slate-500 hover:bg-white/5 hover:text-slate-300 transition-colors pointer-events-none opacity-50">
              <span className="flex items-center gap-3"><History className="w-4 h-4" /> SpaceX</span>
              <span className="text-[10px] text-slate-600">4d</span>
            </button>
          </div>
        </nav>
        
        <div className="p-4 border-t border-white/10">
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-slate-200 transition-colors">
            <Settings className="w-4 h-4" /> Settings
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto overflow-x-hidden flex flex-col">
        {/* Background Glare */}
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/20 blur-[120px] pointer-events-none" />
        
        {view === 'new' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-8 z-10 w-full max-w-2xl mx-auto">
             <motion.div 
               initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
               className="w-full bg-white/[0.03] border border-white/10 rounded-3xl p-6 sm:p-10 backdrop-blur-md shadow-2xl relative"
             >
                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 to-transparent pointer-events-none rounded-3xl" />
                <div className="relative z-10">
                  <h2 className="text-3xl font-bold text-white mb-2">Intelligence Target</h2>
                  <p className="text-slate-400 mb-8">Deploy autonomous agents to scrape, analyze, and synthesize diligence data on any target company instantly.</p>
                  
                  <form onSubmit={handleGenerate} className="flex flex-col gap-5">
                    <div className="space-y-2">
                      <label htmlFor="companyName" className="text-sm font-medium text-slate-300 ml-1">Company Name</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Briefcase className="h-5 w-5 text-slate-500" /></div>
                        <input type="text" id="companyName" value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="e.g. OpenAI" className="block w-full pl-12 pr-4 py-4 text-lg border border-white/10 bg-black/40 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 text-white placeholder-slate-600 transition-all" required />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="companyUrl" className="text-sm font-medium text-slate-300 ml-1">Primary Domain URL</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Globe className="h-5 w-5 text-slate-500" /></div>
                        <input type="url" id="companyUrl" value={companyUrl} onChange={e => setCompanyUrl(e.target.value)} placeholder="e.g. openai.com" className="block w-full pl-12 pr-4 py-4 text-lg border border-white/10 bg-black/40 rounded-xl focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 text-white placeholder-slate-600 transition-all" required />
                      </div>
                    </div>
                    <button type="submit" disabled={!companyName || !companyUrl} className="mt-4 w-full flex items-center justify-center py-4 px-4 border border-transparent rounded-xl shadow-lg text-lg font-medium text-white bg-indigo-600 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0A0A0B] focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-[0.98]">
                      Initiate Due Diligence <ChevronRight className="ml-2 h-5 w-5" />
                    </button>
                  </form>
                </div>
             </motion.div>
          </div>
        ) : (
          <div className="flex-1 p-6 lg:p-10 z-10 w-full max-w-6xl mx-auto flex flex-col gap-8">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
                  {companyName} <span className="px-2.5 py-1 rounded-md bg-white/5 text-xs font-mono text-slate-400 border border-white/10">TARGET</span>
                </h2>
                <div className="flex items-center gap-2 mt-2 text-slate-400 text-sm">
                  <Globe className="w-4 h-4" /> <a href={companyUrl} target="_blank" rel="noreferrer" className="hover:text-indigo-400 transition-colors">{companyUrl.replace(/^https?:\/\//, '')}</a>
                  <span className="mx-2 text-slate-600">|</span>
                  {isGenerating ? (
                    <span className="flex items-center gap-1.5 text-amber-400"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Agents Active...</span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-emerald-400"><CheckCircle2 className="w-3.5 h-3.5" /> Diligence Complete</span>
                  )}
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard title="Market Sentiment" value={metrics?.marketSentimentScore != null ? `${metrics.marketSentimentScore}/100` : '--'} icon={<Activity className="w-5 h-5 text-emerald-400"/>} isLoading={!metrics && isGenerating} color="border-emerald-500/30" />
              <MetricCard title="Tech Health" value={metrics?.techHealthScore != null ? `${metrics.techHealthScore}/100` : '--'} icon={<Zap className="w-5 h-5 text-indigo-400"/>} isLoading={!metrics && isGenerating} color="border-indigo-500/30" />
              <MetricCard title="Growth Potential" value={metrics?.growthPotentialScore != null ? `${metrics.growthPotentialScore}/100` : '--'} icon={<TrendingUp className="w-5 h-5 text-blue-400"/>} isLoading={!metrics && isGenerating} color="border-blue-500/30" />
              <MetricCard title="Risk Level" value={metrics?.riskLevel || '--'} icon={<ShieldAlert className={cn("w-5 h-5", metrics?.riskLevel === 'High' || metrics?.riskLevel === 'Critical' ? 'text-red-400' : metrics?.riskLevel === 'Medium' ? 'text-amber-400' : 'text-emerald-400')}/>} isLoading={!metrics && isGenerating} color={metrics?.riskLevel === 'High' || metrics?.riskLevel === 'Critical' ? 'border-red-500/30' : metrics?.riskLevel === 'Medium' ? 'border-amber-500/30' : 'border-slate-500/30'} />
            </div>

            {/* Dashboard Body Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start pb-20">
              
              {/* Left Column: Markdown Report */}
              <div className="lg:col-span-2 space-y-8">
                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <p>{error}</p>
                  </div>
                )}
                
                <div className="w-full bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
                  <div className="bg-white/5 px-6 py-4 flex items-center justify-between border-b border-white/10">
                     <span className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-indigo-400" />
                        <h3 className="font-semibold text-white">Executive Deep Dive</h3>
                     </span>
                     {isGenerating && <span className="text-xs font-medium text-slate-400 flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"/> Live Output</span>}
                  </div>
                  <div className="p-6 sm:p-8 min-h-[400px]">
                    {!reportChunk && !finalReport && isGenerating ? (
                      <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4 py-32">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-500/50" />
                        <p>Aggregating and synthesizing data...</p>
                      </div>
                    ) : (
                      <div className="prose prose-invert prose-indigo max-w-none">
                        <ReactMarkdown>{finalReport || reportChunk}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Visuals & Logs */}
              <div className="space-y-8 lg:sticky lg:top-8">
                
                <div className="w-full bg-white/[0.02] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
                  <div className="bg-white/5 px-5 py-4 border-b border-white/10 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-400" />
                    <h3 className="font-medium text-sm text-slate-200">Multivariate Analysis</h3>
                  </div>
                  <div className="h-[280px] p-4 flex items-center justify-center relative">
                    {/* decorative background circles */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                      <div className="w-[180px] h-[180px] rounded-full border border-indigo-500/50" />
                      <div className="w-[120px] h-[120px] rounded-full border border-indigo-500/30 absolute" />
                      <div className="w-[60px] h-[60px] rounded-full border border-indigo-500/20 absolute" />
                    </div>

                    {metrics ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
                          <PolarGrid stroke="rgba(255,255,255,0.05)" />
                          <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 11 }} />
                          <Radar name={companyName} dataKey="A" stroke="#6366f1" fill="#6366f1" fillOpacity={0.4} />
                        </RadarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-500 text-xs gap-3">
                        {isGenerating ? <Loader2 className="w-5 h-5 animate-spin text-indigo-500/50" /> : <BarChart3 className="w-6 h-6 opacity-20" />}
                        <span>{isGenerating ? 'Computing vector space...' : 'Awaiting data...'}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-full bg-black/60 border border-white/10 rounded-2xl overflow-hidden font-mono text-sm shadow-xl">
                  <div className="bg-white/5 border-b border-white/10 px-4 py-3 flex items-center gap-2">
                    <TerminalSquare className="w-4 h-4 text-slate-400" />
                    <span className="text-slate-300 font-medium tracking-wide text-xs">Superplane Runtime</span>
                  </div>
                  <div className="p-4 h-[220px] overflow-y-auto flex flex-col gap-2">
                    {statusUpdates.map((update) => (
                      <motion.div initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} key={update.id} className="flex items-start gap-2 text-indigo-300 text-xs">
                         <span className="text-slate-600 select-none">{`>`}</span>
                         <span>{update.message}</span>
                      </motion.div>
                    ))}
                    {statusUpdates.length > 0 && <div ref={statusEndRef} />}
                    {isGenerating && (
                      <div className="flex items-center gap-2 text-slate-500 mt-1 animate-pulse text-xs">
                        <span className="text-slate-600">{`>`}</span>
                        <div className="w-1.5 h-3 bg-indigo-500/50" />
                      </div>
                    )}
                    {!isGenerating && statusUpdates.length === 0 && (
                       <span className="text-slate-600 italic text-xs">Awaiting execution trace...</span>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function MetricCard({ title, value, icon, isLoading, color }: { title: string, value: string, icon: React.ReactNode, isLoading: boolean, color: string }) {
  return (
    <div className={cn("bg-white/[0.02] border rounded-2xl p-5 flex flex-col gap-3 relative overflow-hidden backdrop-blur-sm", color)}>
      <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
        {icon}
      </div>
      <div className="flex items-center justify-between">
        <span className="text-slate-400 text-sm font-medium z-10">{title}</span>
        <div className="z-10">{icon}</div>
      </div>
      <div className="z-10">
        {isLoading ? (
          <div className="h-8 w-20 bg-white/10 rounded animate-pulse mt-1" />
        ) : (
          <span className="text-3xl font-bold text-white">{value}</span>
        )}
      </div>
    </div>
  );
}
