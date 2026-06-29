import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Zap, Mail, Lock, AlertCircle } from 'lucide-react';
import axios from 'axios';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields'); return; }
    setError(''); setLoading(true);
    try {
      const { data } = await axios.post('/api/auth/login', { email, password });
      localStorage.setItem('user_name', data.name || 'User');
      localStorage.setItem('user_age', data.age || '25');
      onLogin(data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to sign in.');
    } finally { setLoading(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 mesh-bg">
      <div className="w-full max-w-md space-y-8 glass-card-static rounded-2xl p-8 relative overflow-hidden animate-slide-up"
        style={{ border: '1px solid var(--border-hover)' }}>
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl" style={{ background: 'var(--accent-glow)' }}></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full blur-3xl" style={{ background: 'rgba(168,85,247,0.08)' }}></div>

        <div className="text-center relative">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full animate-float" style={{ background: 'var(--accent-glow)' }}>
            <Zap size={28} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight mt-4" style={{ color: 'var(--text-primary)' }}>Welcome to ProTask</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>Sign in to your AI productivity companion</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm px-4 py-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form className="mt-8 space-y-5 relative" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-muted)' }} />
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                className="block w-full pl-10 pr-3 py-2.5 rounded-xl text-sm outline-none transition"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                placeholder="name@example.com" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-muted)' }} />
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)}
                className="block w-full pl-10 pr-3 py-2.5 rounded-xl text-sm outline-none transition"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                placeholder="••••••••" />
            </div>
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-bold rounded-xl transition disabled:opacity-50"
            style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-sm relative">
          <span style={{ color: 'var(--text-muted)' }}>Don't have an account? </span>
          <Link to="/register" className="font-semibold transition" style={{ color: 'var(--accent-primary)' }}>Register</Link>
        </div>
      </div>
    </div>
  );
}
