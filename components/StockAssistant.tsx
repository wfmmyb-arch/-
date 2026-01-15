
import React, { useState, useEffect, useRef } from 'react';
import { createStockChat } from '../services/geminiService';
import { GenerateContentResponse } from '@google/genai';
import MarkdownRenderer from './MarkdownRenderer';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

const StockAssistant: React.FC<{ initialSymbol?: string }> = ({ initialSymbol }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatRef.current = createStockChat();
    if (initialSymbol) {
      setMessages([{ 
        role: 'assistant', 
        text: `您好！关于 **${initialSymbol}** 的研报已生成。您可以针对该股向我提问，例如：“它的核心风险点在哪？”或“最近的大单流向如何？”` 
      }]);
    } else {
      setMessages([{ 
        role: 'assistant', 
        text: "您好！我是您的智能投研助手，您可以输入任何股票名称、代码或市场问题，我将为您调取实时数据进行解答。" 
      }]);
    }
  }, [initialSymbol]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const responseStream = await chatRef.current.sendMessageStream({ message: userMsg });
      let fullText = '';
      
      setMessages(prev => [...prev, { role: 'assistant', text: '' }]);

      for await (const chunk of responseStream) {
        const c = chunk as GenerateContentResponse;
        fullText += c.text;
        setMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[newMsgs.length - 1].text = fullText;
          return newMsgs;
        });
      }
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages(prev => [...prev, { role: 'assistant', text: "抱歉，系统暂时无法处理您的提问（可能是网络连接问题），请检查中转配置或稍后再试。" }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-8 right-8 z-[100] no-print">
      {/* 切换按钮 */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-none border-2 border-black flex items-center justify-center shadow-xl transition-all transform hover:scale-105 ${isOpen ? 'bg-black' : 'bg-white'}`}
      >
        {isOpen ? <i className="fas fa-times text-white text-xl"></i> : <i className="fas fa-comment-alt text-black text-xl"></i>}
      </button>

      {/* 聊天窗口 */}
      {isOpen && (
        <div className="absolute bottom-16 right-0 w-[380px] md:w-[500px] h-[600px] bg-white border-2 border-black shadow-2xl flex flex-col animate-fadeIn overflow-hidden">
          <div className="p-4 bg-black text-white flex justify-between items-center">
            <span className="font-bold text-xs tracking-widest flex items-center gap-2">
              <i className="fas fa-robot"></i> 智能研报交互终端
            </span>
            <span className="text-[10px] text-gray-400 font-mono">READY</span>
          </div>

          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/30"
          >
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[90%] px-4 py-3 border ${
                  msg.role === 'user' 
                  ? 'bg-black text-white border-black' 
                  : 'bg-white border-gray-200 text-gray-800 shadow-sm'
                }`}>
                  <div className="text-xs font-bold mb-1 opacity-50 uppercase">
                    {msg.role === 'user' ? 'Investor' : 'Analyst'}
                  </div>
                  <div className="chat-markdown-container">
                    {msg.role === 'assistant' ? (
                      <MarkdownRenderer content={msg.text} />
                    ) : (
                      <p className="text-sm leading-relaxed">{msg.text}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-2 border border-gray-100 bg-white flex gap-1 items-center">
                  <span className="text-[10px] font-bold text-gray-400 animate-pulse">THINKING</span>
                  <span className="flex gap-1">
                    <span className="w-1 h-1 bg-gray-300 rounded-full animate-bounce"></span>
                    <span className="w-1 h-1 bg-gray-300 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  </span>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-4 border-t-2 border-black bg-white flex gap-2">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="输入您想了解的问题..."
              className="flex-1 px-4 py-2 text-sm border-b border-gray-300 focus:border-black outline-none transition-all font-medium"
              disabled={isLoading}
            />
            <button 
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-black text-white px-6 py-2 text-xs font-bold uppercase tracking-widest disabled:opacity-50"
            >
              发送
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default StockAssistant;
