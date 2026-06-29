import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'react-query';
import axios from 'axios';
import {
  ArrowLeft, Clock, Trash2, CheckCircle, Edit, Save, Plus,
  AlertTriangle, Sparkles, CheckSquare, Square, Info
} from 'lucide-react';
import { format } from 'date-fns';

export default function TaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState(5);
  const [estimatedHours, setEstimatedHours] = useState('');
  const [actualHours, setActualHours] = useState('');
  const [category, setCategory] = useState('work');
  const [status, setStatus] = useState('pending');

  const { data: task = {}, isLoading, refetch } = useQuery(['task', id], async () => {
    const { data } = await axios.get(`/api/tasks/${id}`);
    setTitle(data.title || ''); setDescription(data.description || '');
    setDeadline(data.deadline ? data.deadline.slice(0, 16) : '');
    setPriority(data.priority || 5); setEstimatedHours(data.estimated_hours || '');
    setActualHours(data.actual_hours || ''); setCategory(data.category || 'work');
    setStatus(data.status || 'pending');
    return data;
  });

  const updateTask = useMutation(async (f) => { await axios.put(`/api/tasks/${id}`, f); }, { onSuccess: () => { refetch(); setIsEditing(false); } });
  const deleteTask = useMutation(async () => { await axios.delete(`/api/tasks/${id}`); }, { onSuccess: () => navigate('/') });
  const toggleSubtask = useMutation(async ({ subtaskId, completed }) => { await axios.put(`/api/subtasks/${subtaskId}`, { completed }); }, { onSuccess: refetch });
  const addSubtask = useMutation(async (d) => { await axios.post(`/api/tasks/${id}/subtasks`, d); }, { onSuccess: () => { refetch(); setNewSubtaskTitle(''); } });

  const handleSave = (e) => {
    e.preventDefault();
    updateTask.mutate({ title, description, deadline: deadline || null, priority: parseInt(priority), estimated_hours: estimatedHours ? parseFloat(estimatedHours) : null, actual_hours: actualHours ? parseFloat(actualHours) : null, category, status });
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-t-transparent" style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}></div>
      </div>
    );
  }

  const subtasks = task.subtasks || [];
  const completedSubs = subtasks.filter(s => s.completed === 1).length;
  const progress = subtasks.length > 0 ? Math.round((completedSubs / subtasks.length) * 100) : 0;
  const risk = task.riskAnalysis || { riskLevel: 'low', riskScore: 1, recommendations: [] };

  const inputStyle = { background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between pb-4" style={{ borderBottom: '1px solid var(--border-primary)' }}>
        <button onClick={() => navigate('/')} className="flex items-center gap-1.5 text-sm font-semibold transition" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex items-center gap-3">
          <button onClick={() => setIsEditing(!isEditing)} className="px-4 py-2 rounded-xl text-xs font-semibold transition glass-card" style={{ color: 'var(--text-primary)' }}>
            {isEditing ? 'Cancel' : <><Edit size={14} className="inline mr-1.5" />Edit</>}
          </button>
          <button onClick={() => { if (window.confirm('Delete this task?')) deleteTask.mutate(); }}
            className="px-4 py-2 rounded-xl text-xs font-semibold transition" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}>
            <Trash2 size={14} className="inline mr-1.5" />Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Main Info */}
          <div className="glass-card rounded-2xl p-6 space-y-5">
            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Title</label>
                  <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Description</label>
                  <textarea rows={4} value={description} onChange={e => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Deadline</label><input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} /></div>
                  <div><label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Category</label>
                    <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle}>
                      {['work','personal','health','finance','learning','other'].map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div><label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Priority (1-10)</label><input type="number" min={1} max={10} value={priority} onChange={e => setPriority(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} /></div>
                  <div><label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Est. Hours</label><input type="number" step={0.5} value={estimatedHours} onChange={e => setEstimatedHours(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} /></div>
                  <div><label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Actual Hours</label><input type="number" step={0.5} value={actualHours} onChange={e => setActualHours(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={inputStyle} /></div>
                </div>
                <div><label className="block text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: 'var(--text-muted)' }}>Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm max-w-xs" style={inputStyle}>
                    <option value="pending">Pending</option><option value="in_progress">In Progress</option><option value="completed">Completed</option>
                  </select>
                </div>
                <button type="submit" className="px-4 py-2.5 rounded-xl text-xs font-bold transition" style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
                  <Save size={14} className="inline mr-1.5" />Save Changes
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="capitalize text-[10px] font-bold px-2 py-0.5 rounded" style={{ background: 'var(--accent-glow)', color: 'var(--accent-primary)' }}>{task.category}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{
                    background: task.status === 'completed' ? 'rgba(34,197,94,0.1)' : task.status === 'in_progress' ? 'rgba(249,115,22,0.1)' : 'var(--bg-input)',
                    color: task.status === 'completed' ? '#22c55e' : task.status === 'in_progress' ? '#f97316' : 'var(--text-secondary)',
                  }}>{task.status === 'completed' ? 'Completed' : task.status === 'in_progress' ? 'In Progress' : 'Pending'}</span>
                </div>
                <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{task.title}</h2>
                {task.description && <p className="text-sm leading-relaxed pt-4" style={{ color: 'var(--text-secondary)', borderTop: '1px solid var(--border-primary)' }}>{task.description}</p>}
                <div className="grid grid-cols-2 gap-4 pt-4" style={{ borderTop: '1px solid var(--border-primary)' }}>
                  {task.deadline && (
                    <div className="flex items-center gap-2">
                      <Clock size={16} style={{ color: 'var(--text-muted)' }} />
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Deadline</p>
                        <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{format(new Date(task.deadline), 'EEEE, MMM d, yyyy @ h:mm a')}</p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Sparkles size={16} style={{ color: 'var(--text-muted)' }} />
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>AI Priority</p>
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>{Math.round(task.calculatedPriority || task.priority || 5)} / 10</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Subtasks */}
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Task Breakdown</h3>
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{completedSubs}/{subtasks.length}</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-input)' }}>
              <div className="h-2 rounded-full progress-fill" style={{ width: `${progress}%`, background: `linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))` }}></div>
            </div>
            {subtasks.length > 0 ? (
              <div className="space-y-2">
                {subtasks.map(s => (
                  <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl transition cursor-pointer"
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)' }}
                    onClick={() => toggleSubtask.mutate({ subtaskId: s.id, completed: s.completed === 0 })}>
                    {s.completed === 1 ? <CheckSquare size={18} style={{ color: 'var(--accent-primary)' }} /> : <Square size={18} style={{ color: 'var(--text-muted)' }} />}
                    <span className={`text-xs font-medium ${s.completed === 1 ? 'line-through' : ''}`}
                      style={{ color: s.completed === 1 ? 'var(--text-muted)' : 'var(--text-primary)' }}>{s.subtask_title}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center py-6 text-xs" style={{ color: 'var(--text-muted)' }}>No subtasks yet.</p>
            )}
            <form onSubmit={e => { e.preventDefault(); if (newSubtaskTitle.trim()) addSubtask.mutate({ title: newSubtaskTitle.trim(), estimated_hours: 1 }); }} className="flex gap-2">
              <input type="text" placeholder="Add subtask..." value={newSubtaskTitle} onChange={e => setNewSubtaskTitle(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg text-xs outline-none" style={inputStyle} />
              <button type="submit" disabled={!newSubtaskTitle.trim()} className="px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition disabled:opacity-40"
                style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
                <Plus size={14} /> Add
              </button>
            </form>
          </div>
        </div>

        {/* Risk Sidebar */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="flex-shrink-0" size={18}
                style={{ color: risk.riskLevel === 'critical' || risk.riskLevel === 'high' ? '#ef4444' : 'var(--text-muted)' }} />
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Risk Analysis</h3>
            </div>
            <div className="space-y-3 pt-4" style={{ borderTop: '1px solid var(--border-primary)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Risk Level</span>
                <span className="capitalize text-xs font-bold px-2 py-0.5 rounded" style={{
                  background: risk.riskLevel === 'critical' || risk.riskLevel === 'high' ? 'rgba(239,68,68,0.1)' : risk.riskLevel === 'medium' ? 'rgba(249,115,22,0.1)' : 'rgba(34,197,94,0.1)',
                  color: risk.riskLevel === 'critical' || risk.riskLevel === 'high' ? '#ef4444' : risk.riskLevel === 'medium' ? '#f97316' : '#22c55e',
                }}>{risk.riskLevel}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Score</span>
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{risk.riskScore}/10</span>
              </div>
            </div>
            {risk.recommendations?.length > 0 && (
              <div className="pt-4 space-y-2" style={{ borderTop: '1px solid var(--border-primary)' }}>
                <h4 className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Recommendations</h4>
                {risk.recommendations.map((r, i) => (
                  <div key={i} className="rounded-lg p-2.5 text-[11px] leading-relaxed font-medium" style={{ background: 'var(--bg-input)', color: 'var(--text-secondary)' }}>{r}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
