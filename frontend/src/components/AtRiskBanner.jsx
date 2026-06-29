import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight } from 'lucide-react';

export default function AtRiskBanner({ tasks }) {
  const navigate = useNavigate();
  const critical = tasks.filter(t => t.riskLevel === 'critical' || t.riskLevel === 'overdue' || t.riskLevel === 'high');
  if (critical.length === 0) return null;

  return (
    <div className="glass-card rounded-xl p-5 relative overflow-hidden glow-critical animate-slide-up">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="flex-shrink-0 mt-0.5 animate-pulse-glow" size={22} style={{ color: '#ef4444' }} />
          <div>
            <h3 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
              🚨 {critical.length} Task{critical.length > 1 ? 's' : ''} Need Immediate Attention
            </h3>
            <div className="mt-1 space-y-1">
              {critical.slice(0, 3).map(t => (
                <p key={t.id} className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{t.title}</span>
                  {t.riskLevel === 'overdue' ? ' is overdue!' : ` — ${t.riskLevel} risk`}
                </p>
              ))}
            </div>
          </div>
        </div>
        <button
          onClick={() => navigate('/ai-assistant')}
          className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition flex-shrink-0"
          style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}
        >
          <span>Get AI Help</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
