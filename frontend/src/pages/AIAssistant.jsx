import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, MessageSquare, Trash2 } from 'lucide-react';
import axios from 'axios';

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const msg = input.trim();
    setInput('');
    setMessages(p => [...p, { role: 'user', content: msg }]);
    setIsLoading(true);
    try {
      const { data } = await axios.post('/api/ai/chat', { message: msg, conversationHistory: messages });
      setMessages(p => [...p, { role: 'assistant', content: data.message }]);
    } catch {
      setMessages(p => [...p, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    }
    setIsLoading(false);
  };

  const hints = [
    "Help me break down my quarterly report",
    "Which tasks should I prioritize today?",
    "Suggest a realistic schedule for this week",
    "I'm overwhelmed — where should I start?"
  ];

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="p-6 flex justify-between items-center flex-shrink-0" style={{ borderBottom: '1px solid var(--border-primary)' }}>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl animate-pulse-glow" style={{ background: 'var(--accent-glow)' }}>
            <Sparkles size={20} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div>
            <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>AI Assistant</h1>
            <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Powered by Gemini — brainstorm, plan, optimize</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={() => setMessages([])} className="text-xs font-semibold px-3 py-2 rounded-xl transition glass-card" style={{ color: 'var(--text-secondary)' }}>
            <Trash2 size={14} className="inline mr-1" /> Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="max-w-3xl mx-auto w-full">
          {messages.length === 0 ? (
            <div className="py-16 text-center space-y-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl animate-float" style={{ background: 'var(--accent-glow)' }}>
                <MessageSquare size={30} style={{ color: 'var(--accent-primary)' }} />
              </div>
              <div>
                <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Ask me anything</h2>
                <p className="text-sm mt-2 max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
                  I can help you prioritize, plan schedules, break down tasks, and overcome blocks.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto text-left">
                {hints.map((h, i) => (
                  <button key={i} onClick={() => setInput(h)}
                    className="p-3.5 rounded-xl text-xs font-medium transition text-left glass-card"
                    style={{ color: 'var(--text-secondary)' }}>
                    💡 {h}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m, i) => {
                const userName = localStorage.getItem('user_name') || 'User';
                return (
                  <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <span className="text-[9px] font-bold mb-1 px-1" style={{ color: 'var(--text-muted)' }}>
                      {m.role === 'user' ? userName : 'AI Companion'}
                    </span>
                    <div className="max-w-[80%] rounded-2xl px-5 py-3 text-sm leading-relaxed"
                      style={m.role === 'user'
                        ? { background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }
                        : { background: 'var(--bg-card)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)', whiteSpace: 'pre-line' }
                      }>
                      {m.content}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {isLoading && (
            <div className="flex justify-start mt-4">
              <div className="glass-card rounded-2xl px-5 py-3 flex items-center gap-1.5">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: 'var(--accent-primary)', animationDelay: `${i * 0.15}s` }}></div>
                ))}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Input */}
      <div className="p-6 flex-shrink-0" style={{ borderTop: '1px solid var(--border-primary)' }}>
        <form onSubmit={send} className="max-w-3xl mx-auto flex gap-3">
          <input type="text" value={input} onChange={e => setInput(e.target.value)}
            placeholder="Ask about prioritization, planning, or anything..."
            className="flex-1 px-4 py-3 rounded-xl text-sm outline-none transition"
            style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
            disabled={isLoading} />
          <button type="submit" disabled={isLoading || !input.trim()}
            className="px-5 py-3 rounded-xl font-bold text-sm flex items-center gap-2 transition disabled:opacity-40"
            style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
            <Send size={16} /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
