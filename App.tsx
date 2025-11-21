import React, { useState, useEffect } from 'react';
import { SUSPENSION_DATA } from './constants';
import SuspensionRender from './components/SuspensionRender';
import Suspension3D from './components/Suspension3D';
import { fetchSuspensionAnalysis, fetchComparison } from './services/geminiService';
import { AnalysisResult, SuspensionConfig } from './types';

const App: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(SUSPENSION_DATA[0].id);
  const [compareId, setCompareId] = useState<string | null>(null); // If null, single view mode
  const [bumpHeight, setBumpHeight] = useState<number>(0);
  const [animating, setAnimating] = useState<boolean>(false);
  const [is3DMode, setIs3DMode] = useState<boolean>(false);
  
  const [analysis, setAnalysis] = useState<Record<string, AnalysisResult>>({});
  const [comparisonText, setComparisonText] = useState<string>("");
  const [loadingAI, setLoadingAI] = useState<boolean>(false);

  const currentSuspension = SUSPENSION_DATA.find(s => s.id === selectedId) || SUSPENSION_DATA[0];
  const compareSuspension = compareId ? SUSPENSION_DATA.find(s => s.id === compareId) : null;

  // Auto-animate effect
  useEffect(() => {
    if (!animating) return;
    let frameId: number;
    let time = 0;
    
    const loop = () => {
      time += 0.05;
      // Simulate a bump: Sine wave
      const height = Math.sin(time) * 40;
      setBumpHeight(height);
      frameId = requestAnimationFrame(loop);
    };
    
    loop();
    return () => cancelAnimationFrame(frameId);
  }, [animating]);

  // Fetch AI Analysis when selection changes
  useEffect(() => {
    const fetchData = async () => {
      if (!analysis[selectedId]) {
        setLoadingAI(true);
        const result = await fetchSuspensionAnalysis(currentSuspension);
        setAnalysis(prev => ({ ...prev, [selectedId]: result }));
        setLoadingAI(false);
      }
    };
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Fetch Comparison when compare mode is active
  useEffect(() => {
    const fetchComp = async () => {
      if (compareSuspension && currentSuspension) {
        setLoadingAI(true);
        const result = await fetchComparison(currentSuspension, compareSuspension);
        setComparisonText(result.text);
        setLoadingAI(false);
      }
    };
    if (compareId) {
      fetchComp();
    } else {
      setComparisonText("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareId, selectedId]);

  const handleToggleCompare = () => {
    if (compareId) {
      setCompareId(null);
    } else {
      // Default to the next available one
      const next = SUSPENSION_DATA.find(s => s.id !== selectedId) || SUSPENSION_DATA[0];
      setCompareId(next.id);
    }
  };

  return (
    <div className="min-h-screen bg-tech-dark text-slate-200 font-sans selection:bg-tech-blue selection:text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-tech-blue to-tech-accent rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300">
              AutoSuspension Viz
            </h1>
          </div>
          <div className="flex items-center gap-4">
             <button 
              onClick={() => setAnimating(!animating)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${animating ? 'bg-red-500/20 text-red-400 border border-red-500/50' : 'bg-tech-blue/20 text-tech-blue border border-tech-blue/50 hover:bg-tech-blue/30'}`}
            >
              {animating ? '停止演示' : '自动演示'}
            </button>
            <button 
              onClick={handleToggleCompare}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${compareId ? 'bg-tech-accent/20 text-tech-accent border-tech-accent' : 'border-slate-700 text-slate-400 hover:border-slate-500'}`}
            >
              {compareId ? '关闭对比' : '开启对比'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Control Panel */}
        <div className="mb-8 p-6 bg-slate-900/50 rounded-2xl border border-slate-800 shadow-xl">
          <div className="flex flex-col md:flex-row gap-8 items-center">
            <div className="w-full md:w-1/2">
              <label className="block text-sm font-medium text-slate-400 mb-2 flex justify-between">
                <span>路面颠簸幅度 (Compression/Rebound)</span>
                <span className="text-tech-accent">{Math.round(bumpHeight)}mm</span>
              </label>
              <input 
                type="range" 
                min="-60" 
                max="60" 
                value={bumpHeight} 
                onChange={(e) => {
                  setBumpHeight(Number(e.target.value));
                  setAnimating(false);
                }}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-tech-blue"
              />
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>回弹 (Rebound)</span>
                <span>压缩 (Compression)</span>
              </div>
            </div>
            
            <div className="w-full md:w-1/2 flex flex-col gap-4">
               <div className="flex gap-4">
                   <div className="flex-1">
                        <select 
                          value={selectedId}
                          onChange={(e) => setSelectedId(e.target.value)}
                          className="bg-slate-800 border border-slate-700 text-white text-sm rounded-lg focus:ring-tech-blue focus:border-tech-blue block w-full p-2.5"
                        >
                          {SUSPENSION_DATA.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                       </select>
                   </div>

                   {compareId && (
                     <div className="flex-1">
                         <select 
                            value={compareId}
                            onChange={(e) => setCompareId(e.target.value)}
                            className="bg-slate-800 border border-tech-accent text-white text-sm rounded-lg focus:ring-tech-accent focus:border-tech-accent block w-full p-2.5"
                          >
                            {SUSPENSION_DATA.filter(s => s.id !== selectedId).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                         </select>
                     </div>
                   )}
               </div>

               <div className="flex justify-end">
                   <button 
                      onClick={() => setIs3DMode(!is3DMode)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${is3DMode ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-purple-500/25' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
                   >
                       <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
                       </svg>
                       {is3DMode ? '切换至 2D 视图' : '切换至 3D 视图'}
                   </button>
               </div>
            </div>
          </div>
        </div>

        {/* Visualization Grid */}
        <div className={`grid gap-6 ${compareId ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 lg:grid-cols-3'}`}>
          
          {/* LEFT: Main Visualizer */}
          <div className={`${compareId ? 'h-[400px]' : 'lg:col-span-2 h-[500px]'} bg-slate-900 rounded-2xl border border-slate-800 relative overflow-hidden group`}>
            <div className="absolute top-4 left-4 z-10 pointer-events-none">
                 <div className="bg-black/40 backdrop-blur px-3 py-1 rounded-full text-sm border border-white/10 inline-flex items-center gap-2">
                   <span>{currentSuspension.name}</span>
                   <span className="text-xs px-1.5 py-0.5 bg-white/10 rounded">{is3DMode ? '3D' : '2D'}</span>
                 </div>
            </div>
            {is3DMode ? (
                 <Suspension3D type={currentSuspension.type} bumpHeight={bumpHeight} />
            ) : (
                 <SuspensionRender type={currentSuspension.type} bumpHeight={bumpHeight} />
            )}
          </div>

          {/* MIDDLE (Only in Compare Mode): Second Visualizer */}
          {compareId && compareSuspension && (
             <div className="h-[400px] bg-slate-900 rounded-2xl border border-slate-800 relative overflow-hidden border-t-4 border-t-tech-accent">
                <div className="absolute top-4 left-4 z-10 pointer-events-none">
                    <div className="bg-black/40 backdrop-blur px-3 py-1 rounded-full text-sm border border-white/10 text-tech-accent inline-flex items-center gap-2">
                        <span>{compareSuspension.name}</span>
                        <span className="text-xs px-1.5 py-0.5 bg-white/10 rounded text-white">{is3DMode ? '3D' : '2D'}</span>
                    </div>
                </div>
                {is3DMode ? (
                     <Suspension3D type={compareSuspension.type} bumpHeight={bumpHeight} />
                ) : (
                     <SuspensionRender type={compareSuspension.type} bumpHeight={bumpHeight} />
                )}
             </div>
          )}

          {/* RIGHT/BOTTOM: Info Panel */}
          <div className={`${compareId ? 'lg:col-span-2' : ''} flex flex-col gap-6`}>
            
            {/* Comparison Text Box */}
            {compareId && (
               <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-6 rounded-2xl border border-slate-700/50 relative">
                  <h3 className="text-lg font-semibold text-tech-accent mb-2 flex items-center gap-2">
                    AI 智能对比分析
                    {loadingAI && <span className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full"></span>}
                  </h3>
                  <p className="text-slate-300 leading-relaxed text-sm">
                    {comparisonText || "正在生成对比数据..."}
                  </p>
               </div>
            )}

            {/* Single Info Card */}
            <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50 h-full">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                {currentSuspension.name}
                <span className="text-xs bg-blue-900 text-blue-200 px-2 py-1 rounded">
                  复杂度: {currentSuspension.complexity}/10
                </span>
              </h2>
              
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-2">概述</h4>
                  <p className="text-slate-300 text-sm leading-relaxed">
                     {analysis[selectedId]?.summary || currentSuspension.description}
                     {loadingAI && !analysis[selectedId] && <span className="ml-2 animate-pulse text-tech-blue">AI 正在思考...</span>}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div>
                      <h4 className="text-xs uppercase tracking-wider text-green-500 font-bold mb-2">优点</h4>
                      <ul className="text-sm text-slate-400 space-y-1 list-disc list-inside">
                        {(analysis[selectedId]?.pros || ["加载中..."]).map((p, i) => <li key={i}>{p}</li>)}
                      </ul>
                   </div>
                   <div>
                      <h4 className="text-xs uppercase tracking-wider text-red-500 font-bold mb-2">缺点</h4>
                      <ul className="text-sm text-slate-400 space-y-1 list-disc list-inside">
                         {(analysis[selectedId]?.cons || ["加载中..."]).map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                   </div>
                </div>

                <div>
                  <h4 className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-2">典型车型</h4>
                  <div className="flex flex-wrap gap-2">
                    {(analysis[selectedId]?.suitableCars || ["家用车", "紧凑型SUV"]).map((car, i) => (
                      <span key={i} className="px-3 py-1 bg-slate-700 rounded-full text-xs text-slate-200 border border-slate-600">
                        {car}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;