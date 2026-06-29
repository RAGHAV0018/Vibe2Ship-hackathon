import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function TaskInput({ onSubmit }) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    setIsLoading(true);
    try {
      await onSubmit({ input: input.trim() });
      setInput('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card gradient-border rounded-2xl p-6 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-40 h-40 rounded-full blur-3xl" style={{ background: 'var(--accent-glow)' }}></div>
      <div className="flex flex-col sm:flex-row gap-3 relative">
        <div className="flex-1">
          <div className="relative">
            <Sparkles className="absolute left-3.5 top-3.5 animate-pulse-glow" size={18} style={{ color: 'var(--accent-primary)' }} />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your task naturally... e.g. 'Build landing page by Friday' or 'Gym 6pm today'"
              className="w-full pl-11 pr-4 py-3 rounded-xl text-sm font-medium outline-none transition"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              disabled={isLoading}
            />
          </div>
          <p className="text-[10px] mt-2 pl-1 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
            <span>✨</span> Gemini AI parses deadlines, priority, category, and generates subtask breakdown
          </p>
        </div>
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="px-6 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 flex-shrink-0 h-[46px] transition-all border disabled:opacity-40"
          style={{
            background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`,
            color: 'white',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 4px 20px var(--accent-glow)',
          }}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Parsing...</span>
            </>
          ) : (
            <>
              <Sparkles size={16} />
              <span>Formulate</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
