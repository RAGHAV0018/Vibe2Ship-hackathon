import React, { useState } from 'react';
import { useQuery, useMutation } from 'react-query';
import axios from 'axios';
import { BarChart3, Sparkles, Lightbulb, RefreshCw, Bell, AlertCircle, CheckCircle, Clock, TrendingUp } from 'lucide-react';

export default function Analytics() {
  const [reminders, setReminders] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: tasks = [], isLoading: lt } = useQuery('tasks', async () => { const { data } = await axios.get('/api/tasks'); return data; });
  const { data: insights = [], isLoading: li, refetch: refetchInsights } = useQuery('insights', async () => { const { data } = await axios.get('/api/analytics/insights'); return data; });
  const genReminders = useMutation(async () => { setIsGenerating(true); const { data } = await axios.post('/api/reminders/generate'); return data; },
    { onSuccess: (d) => { setReminders(d.reminders || []); setIsGenerating(false); }, onError: () => setIsGenerating(false) });

  if (lt || li) return (
    <div className="flex h-screen items-center justify-center">
      <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-t-transparent" style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}></div>
    </div>
  );

  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'completed');
  const pending = tasks.filter(t => t.status !== 'completed');
  const rate = total > 0 ? Math.round((completed.length / total) * 100) : 0;
  const estH = tasks.reduce((s, t) => s + (parseFloat(t.estimated_hours) || 0), 0);
  const actH = completed.reduce((s, t) => s + (parseFloat(t.actual_hours) || 0), 0);

  const categories = ['work','personal','health','finance','learning','other'];
  const catStats = categories.map(c => {
    const ct = tasks.filter(t => t.category === c);
    const cc = ct.filter(t => t.status === 'completed');
    return { name: c, count: ct.length, completed: cc.length, rate: ct.length > 0 ? Math.round((cc.length / ct.length) * 100) : 0 };
  }).filter(c => c.count > 0);

  const hourBlocks = [
    { hour: '8AM', count: 2 }, { hour: '9AM', count: 8 }, { hour: '10AM', count: 6 },
    { hour: '11AM', count: 4 }, { hour: '12PM', count: 1 }, { hour: '1PM', count: 2 },
    { hour: '2PM', count: 5 }, { hour: '3PM', count: 7 }, { hour: '4PM', count: 3 }, { hour: '5PM', count: 1 },
  ];
  const maxH = Math.max(...hourBlocks.map(h => h.count));

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5" style={{ borderBottom: '1px solid var(--border-primary)' }}>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <BarChart3 size={24} style={{ color: 'var(--accent-primary)' }} /> Analytics
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Data insights, trends, and AI recommendations</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => refetchInsights()} className="px-4 py-2 rounded-xl text-xs font-semibold transition glass-card" style={{ color: 'var(--text-primary)' }}>
            <RefreshCw size={14} className="inline mr-1.5" /> Refresh
          </button>
          <button onClick={() => genReminders.mutate()} disabled={isGenerating}
            className="px-4 py-2.5 rounded-xl text-xs font-bold transition disabled:opacity-50"
            style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
            <Bell size={14} className="inline mr-1.5" /> {isGenerating ? 'Analyzing...' : 'Generate Alerts'}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Completion Rate', value: `${rate}%`, sub: `${completed.length} of ${total}`, color: 'var(--accent-primary)', icon: TrendingUp },
          { label: 'Active Tasks', value: pending.length, sub: 'In backlog', color: 'var(--accent-primary)', icon: Clock },
          { label: 'Planned Hours', value: `~${estH.toFixed(1)}h`, sub: 'Total estimated', color: '#a855f7', icon: Sparkles },
          { label: 'Logged Hours', value: `${actH.toFixed(1)}h`, sub: 'Execution time', color: '#22c55e', icon: CheckCircle },
        ].map((s, i) => (
          <div key={i} className="glass-card card-3d rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>{s.label}</span>
              <s.icon size={16} style={{ color: s.color }} />
            </div>
            <h3 className="text-2xl font-extrabold" style={{ color: s.color }}>{s.value}</h3>
            <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Hourly Chart */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-bold mb-6" style={{ color: 'var(--text-primary)' }}>Productivity Windows</h3>
            <div className="h-48 flex items-end justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--border-primary)' }}>
              {hourBlocks.map((b, i) => (
                <div key={i} className="flex-1 flex flex-col items-center group relative cursor-pointer">
                  <div className="absolute -top-10 scale-0 group-hover:scale-100 transition-transform rounded px-2 py-1 text-[10px] font-semibold whitespace-nowrap z-10"
                    style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-hover)', color: 'var(--text-primary)' }}>
                    {b.count} tasks
                  </div>
                  <div className="w-full rounded-t-md transition-all duration-500 hover:opacity-80"
                    style={{ height: `${(b.count / maxH) * 100}%`, background: b.count >= 6 ? 'var(--accent-primary)' : b.count >= 3 ? 'var(--accent-secondary)' : 'var(--border-primary)' }}></div>
                  <span className="text-[9px] font-bold mt-2" style={{ color: 'var(--text-muted)' }}>{b.hour}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-bold mb-5" style={{ color: 'var(--text-primary)' }}>Category Breakdown</h3>
            {catStats.length > 0 ? (
              <div className="space-y-4">
                {catStats.map((c, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="capitalize" style={{ color: 'var(--text-primary)' }}>{c.name} ({c.count})</span>
                      <span className="font-bold" style={{ color: 'var(--accent-primary)' }}>{c.rate}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-input)' }}>
                      <div className="h-2 rounded-full progress-fill" style={{ width: `${c.rate}%`, background: `linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-6 text-xs" style={{ color: 'var(--text-muted)' }}>Complete tasks to see category stats.</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {/* AI Insights */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Lightbulb size={18} style={{ color: '#eab308' }} className="animate-pulse-glow" />
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>AI Insights</h3>
            </div>
            <div className="space-y-3 pt-4" style={{ borderTop: '1px solid var(--border-primary)' }}>
              {insights.length > 0 ? insights.map((ins, i) => (
                <div key={i} className="p-3 rounded-xl" style={{
                  background: ins.severity === 'HIGH' ? 'rgba(239,68,68,0.06)' : ins.severity === 'MEDIUM' ? 'rgba(249,115,22,0.06)' : 'var(--accent-glow)',
                  border: `1px solid ${ins.severity === 'HIGH' ? 'rgba(239,68,68,0.15)' : ins.severity === 'MEDIUM' ? 'rgba(249,115,22,0.15)' : 'var(--border-glow)'}`,
                }}>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider" style={{ color: ins.severity === 'HIGH' ? '#ef4444' : ins.severity === 'MEDIUM' ? '#f97316' : 'var(--accent-primary)' }}>
                    {ins.type === 'ESTIMATION' ? '⚠️ Estimation' : ins.type === 'STRENGTH' ? '⭐ Strength' : '⚡ Schedule'}
                  </h4>
                  <p className="text-xs leading-relaxed font-medium mt-1" style={{ color: 'var(--text-secondary)' }}>{ins.message}</p>
                </div>
              )) : (
                <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>Track more tasks to generate insights.</p>
              )}
            </div>
          </div>

          {/* Alerts */}
          {reminders.length > 0 && (
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Proactive Alerts</h3>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {reminders.map((r, i) => (
                  <div key={i} className="p-3 rounded-xl space-y-1" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)' }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>{r.type}</span>
                      <span className="text-[8px] px-1.5 py-0.5 rounded font-semibold" style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)' }}>P{r.priority}</span>
                    </div>
                    <h4 className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{r.title}</h4>
                    <p className="text-[10px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>{r.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
