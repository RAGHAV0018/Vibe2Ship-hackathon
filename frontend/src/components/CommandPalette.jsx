import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Home, BarChart3, MessageSquare, Sparkles, X } from 'lucide-react';

const COMMANDS = [
  { id: 'dashboard', label: 'Go to Dashboard', icon: Home, path: '/' },
  { id: 'analytics', label: 'Go to Analytics', icon: BarChart3, path: '/analytics' },
  { id: 'ai', label: 'Open AI Assistant', icon: MessageSquare, path: '/ai-assistant' },
  { id: 'newTask', label: 'Create New Task', icon: Sparkles, action: 'new-task' },
];

export default function CommandPalette({ onClose }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = COMMANDS.filter(c =>
    c.label.toLowerCase().includes(query.toLowerCase())
  );

  const execute = (cmd) => {
    if (cmd.path) {
      navigate(cmd.path);
    }
    onClose();
  };

  return (
    <div className="cmd-palette-overlay" onClick={onClose}>
      <div
        className="glass-card-static rounded-2xl w-full max-w-lg overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b" style={{ borderColor: 'var(--border-primary)' }}>
          <Search size={18} style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Type a command..."
            className="flex-1 bg-transparent outline-none text-sm font-medium"
            style={{ color: 'var(--text-primary)' }}
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-input)', color: 'var(--text-muted)', border: '1px solid var(--border-primary)' }}>
            ESC
          </kbd>
        </div>
        <div className="max-h-64 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>No commands match your query</p>
          ) : (
            filtered.map(cmd => (
              <button
                key={cmd.id}
                onClick={() => execute(cmd)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <cmd.icon size={16} style={{ color: 'var(--accent-primary)' }} />
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{cmd.label}</span>
                <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
              </button>
            ))
          )}
        </div>
        <div className="px-5 py-3 text-[10px] font-medium border-t flex items-center gap-4"
          style={{ borderColor: 'var(--border-primary)', color: 'var(--text-muted)' }}>
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>ESC Close</span>
        </div>
      </div>
    </div>
  );
}
