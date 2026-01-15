
import React, { useState, useRef } from 'react';
import { generateStockAnalysis } from './services/geminiService';
import { AnalysisResult, AnalysisStatus } from './types';
import MarkdownRenderer from './components/MarkdownRenderer';
import StockAssistant from './components/StockAssistant';

const App: React.FC = () => {
  const [symbol, setSymbol] = useState('');
  const [status, setStatus] = useState<AnalysisStatus>(AnalysisStatus.IDLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!symbol.trim()) return;

    setStatus(AnalysisStatus.LOADING);
    setError(null);
    
    try {
      const data = await generateStockAnalysis(symbol);
      setResult(data);
      setStatus(AnalysisStatus.SUCCESS);
    } catch (err: any) {
      setError(err.message || '系统繁忙，请确认股票名称或代码是否正确。');
      setStatus(AnalysisStatus.ERROR);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const content = `# 股票深度研究报告: ${result.stockSymbol}\n生成时间: ${result.timestamp}\n\n${result.report}\n\n--- \n数据索引与参考文献:\n${result.sources.map(s => `- ${s.title}: ${s.uri}`).join('\n')}`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `REPORT_${result.stockSymbol}_${new Date().toISOString().slice(0, 10)}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col items-center pb-20">
      {/* 顶部装饰条 */}
      <div className="w-full h-1.5 bg-black no-print"></div>

      {/* 搜索控制区 */}
      <header className="w-full max-w-4xl px-6 pt-16 pb-12 flex flex-col items-center no-print">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-bold tracking-[0.5em] text-gray-400 uppercase">Analysis Agent</span>
        </div>
        
        <h1 className="text-4xl md:text-5xl font-black text-black mb-8 tracking-tighter text-center">
          股票全维度智能研报助手
        </h1>
        
        <p className="text-gray-500 text-center max-w-2xl text-base font-medium mb-12">
          集成 Gemini 3.0 深度学习能力与全网实时搜索技术。
          <br/>
          输入股票代码，即刻生成行业、财务、技术面三位一体的深度投研报告。
        </p>

        <form onSubmit={handleSearch} className="w-full max-w-xl flex shadow-sm border-2 border-black rounded-sm overflow-hidden bg-white">
          <input
            type="text"
            className="flex-1 px-6 py-4 outline-none text-black text-lg font-bold placeholder-gray-300"
            placeholder="输入代码或简称 (如: 600519)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            disabled={status === AnalysisStatus.LOADING}
          />
          <button
            type="submit"
            disabled={status === AnalysisStatus.LOADING || !symbol.trim()}
            className="px-8 bg-black hover:bg-gray-800 text-white font-bold text-sm uppercase tracking-widest disabled:opacity-50 transition-all flex items-center gap-2"
          >
            {status === AnalysisStatus.LOADING ? (
              <i className="fas fa-spinner fa-spin"></i>
            ) : (
              '生成研报'
            )}
          </button>
        </form>
      </header>

      {/* 主展示区 */}
      <main className="w-full max-w-5xl px-4">
        {status === AnalysisStatus.IDLE && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 no-print">
            {[
              { icon: 'fa-search-dollar', title: '实时行情获取', desc: '直接调用实时搜索，严禁模拟数据，确保报告中股价与财务指标的真实性。' },
              { icon: 'fa-balance-scale', title: '多维专家视角', desc: '模拟行业分析员、个股研究员与专业投资者，提供全方位的逻辑博弈。' },
              { icon: 'fa-file-signature', title: '正式研报输出', desc: '采用标准机构研报排版，支持两端对齐、财务表格导出与打印保存。' }
            ].map((f, i) => (
              <div key={i} className="p-8 bg-white border border-gray-200 rounded-sm hover:border-black transition-colors">
                <i className={`fas ${f.icon} text-black text-2xl mb-4`}></i>
                <h3 className="text-lg font-bold text-black mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        )}

        {status === AnalysisStatus.LOADING && (
          <div className="flex flex-col items-center py-40 space-y-6 no-print">
            <div className="w-16 h-1 bg-gray-100 relative overflow-hidden">
              <div className="absolute inset-0 bg-black animate-[loading_1.5s_infinite]"></div>
            </div>
            <p className="text-black font-black text-sm uppercase tracking-widest">研报构建中 · 正在穿透最新财务数据</p>
            <style>{`
              @keyframes loading {
                0% { left: -100%; width: 30%; }
                50% { left: 0%; width: 50%; }
                100% { left: 100%; width: 30%; }
              }
            `}</style>
          </div>
        )}

        {status === AnalysisStatus.ERROR && (
          <div className="mt-10 bg-white border-2 border-black p-8 flex items-center gap-6 max-w-xl mx-auto no-print">
            <i className="fas fa-exclamation-circle text-red-500 text-2xl"></i>
            <div>
              <p className="text-black font-bold">研报生成中断</p>
              <p className="text-gray-500 text-sm">{error}</p>
              <button onClick={() => setStatus(AnalysisStatus.IDLE)} className="mt-2 text-xs font-bold underline">重试</button>
            </div>
          </div>
        )}

        {status === AnalysisStatus.SUCCESS && result && (
          <div className="mt-4 animate-report">
            {/* 操作栏 */}
            <div className="flex justify-between items-center mb-6 no-print px-1">
              <div className="flex gap-4">
                <div className="bg-gray-100 px-3 py-1 rounded-sm text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
                  <i className="far fa-clock mr-1"></i> {result.timestamp}
                </div>
                <div className="bg-black px-3 py-1 rounded-sm text-[10px] font-bold text-white uppercase tracking-tighter">
                  <i className="fas fa-tag mr-1"></i> {result.stockSymbol}
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => window.print()}
                  className="px-5 py-2 bg-white border border-gray-300 hover:border-black rounded-sm text-xs font-bold text-gray-600 transition-all flex items-center gap-2"
                >
                  <i className="fas fa-print"></i> 打印 / PDF
                </button>
                <button 
                  onClick={handleDownload}
                  className="px-5 py-2 bg-black hover:bg-gray-800 rounded-sm text-xs font-bold text-white transition-all flex items-center gap-2 shadow-sm"
                >
                  <i className="fas fa-download"></i> 导出 MD
                </button>
              </div>
            </div>

            {/* 研报正文 */}
            <article className="report-paper">
              {/* 机构页眉 */}
              <div className="flex justify-between items-end mb-16 border-b-2 border-black pb-8">
                <div>
                  <div className="text-2xl font-black text-black tracking-tight mb-1">GEMINI INTELLIGENCE</div>
                  <div className="text-[9px] font-bold text-gray-400 tracking-[0.3em] uppercase">Private & Confidential • Sector Research</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">Report Version</div>
                  <div className="text-xs font-mono font-bold text-black">V3.1-STABLE</div>
                </div>
              </div>

              <MarkdownRenderer content={result.report} />

              {/* 参考文献区 */}
              {result.sources.length > 0 && (
                <div className="mt-20 pt-10 border-t border-gray-100 no-print">
                  <h4 className="text-[10px] font-black text-gray-300 mb-6 uppercase tracking-widest flex items-center gap-2">
                    <span className="w-6 h-px bg-gray-200"></span>
                    Verified Search References
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {result.sources.slice(0, 8).map((source, idx) => (
                      <a 
                        key={idx} 
                        href={source.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 rounded-sm border border-transparent hover:border-gray-200 transition-all"
                      >
                        <span className="text-[10px] font-bold text-gray-300">{idx + 1}</span>
                        <span className="text-[11px] text-gray-600 font-bold truncate">{source.title || '数据源'}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* 法律声明 - 打印可见 */}
              <div className="hidden print:block mt-16 pt-8 border-t border-gray-200 text-[9px] text-gray-400 text-center leading-relaxed">
                重要声明：本报告由 AI 系统自动生成，分析依据为互联网公开实时数据。报告不构成任何具体投资建议。
                <br/>
                市场波动巨大，投资决策需结合个人风险偏好并咨询专业持牌投顾。
              </div>
            </article>
          </div>
        )}
      </main>

      {/* Floating Chat Assistant */}
      <StockAssistant initialSymbol={result?.stockSymbol} />

      {/* 页脚 */}
      <footer className="w-full py-12 px-6 mt-10 border-t border-gray-100 flex flex-col items-center no-print">
        <p className="text-gray-300 text-[9px] font-bold tracking-[0.4em] uppercase">Powered by Gemini AI Engine & Real-time Search Integration</p>
      </footer>
    </div>
  );
};

export default App;
