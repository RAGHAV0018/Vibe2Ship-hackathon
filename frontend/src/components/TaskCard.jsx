import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, AlertCircle, CheckCircle, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';

export default function TaskCard({ task, onUpdate }) {
  const navigate = useNavigate();

  const handleComplete = (e) => {
    e.stopPropagation();
    if (onUpdate) onUpdate({ id: task.id, status: 'completed' });
  };

  const isOverdue = task.deadline && new Date(task.deadline) < new Date() && task.status !== 'completed';
  const daysUntil = task.deadline
    ? Math.ceil((new Date(task.deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  const score = Math.round(task.calculatedPriority || task.priority || 5);
  const glowClass = score >= 8 ? 'glow-critical' : score >= 6 ? 'glow-high' : score >= 4 ? 'glow-medium' : 'glow-low';
  const accentColor = score >= 8 ? '#ef4444' : score >= 6 ? '#f97316' : score >= 4 ? '#eab308' : '#6366f1';

  return (
    <div
      className={`glass-card card-3d rounded-xl p-5 cursor-pointer ${glowClass}`}
      onClick={() => navigate(`/tasks/${task.id}`)}
      style={{ borderLeftWidth: '3px', borderLeftColor: accentColor }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <h3 className={`text-sm font-bold truncate ${task.status === 'completed' ? 'line-through' : ''}`}
              style={{ color: task.status === 'completed' ? 'var(--text-muted)' : 'var(--text-primary)' }}>
              {task.title}
            </h3>
            {isOverdue && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}>
                <AlertCircle size={10} className="mr-1" /> OVERDUE
              </span>
            )}
          </div>

          {task.description && (
            <p className="text-xs mb-3 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>{task.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
            {task.deadline && (
              <div className="flex items-center gap-1.5">
                <Clock size={13} />
                <span>
                  {isOverdue ? 'Missed' : daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil}d left`}
                  {' · '}{format(new Date(task.deadline), 'MMM d')}
                </span>
              </div>
            )}
            {task.category && (
              <span className="capitalize px-2 py-0.5 rounded font-semibold text-[10px]"
                style={{ background: 'var(--accent-glow)', color: 'var(--accent-primary)', border: '1px solid var(--border-glow)' }}>
                {task.category}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-center px-2.5 py-1.5 rounded-lg" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)' }}>
            <div className="text-lg font-extrabold leading-none" style={{ color: accentColor }}>{score}</div>
            <div className="text-[8px] uppercase font-bold mt-1 tracking-widest" style={{ color: 'var(--text-muted)' }}>Score</div>
          </div>

          {task.status !== 'completed' && (
            <button onClick={handleComplete} className="p-1.5 rounded-lg transition hover:scale-110" title="Mark Complete">
              <CheckCircle size={22} style={{ color: 'var(--text-muted)' }} className="hover:text-green-400 transition" />
            </button>
          )}
          <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
        </div>
      </div>
    </div>
  );
}
