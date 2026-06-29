import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, Mail, Lock, AlertCircle, CheckCircle, User, Award, Key } from 'lucide-react';
import axios from 'axios';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Verification code step states
  const [step, setStep] = useState(1); // 1 = Details input, 2 = Code and Password input
  const [localCodePreview, setLocalCodePreview] = useState('');
  
  const navigate = useNavigate();

  const handleSendCode = async (e) => {
    e.preventDefault();
    if (!email || !name || !age) {
      setError('Please fill in Name, Age, and Email');
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const { data } = await axios.post('/api/auth/send-code', {
        email,
        name,
        age: parseInt(age)
      });
      setSuccess(data.message);
      if (data.localPreviewCode) {
        setLocalCodePreview(data.localPreviewCode);
      }
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!password || !confirmPassword || !code) {
      setError('Please fill in password and verification code');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await axios.post('/api/auth/register', {
        email,
        password,
        code
      });
      setSuccess('Email confirmed and account created! Redirecting...');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 mesh-bg">
      <div className="w-full max-w-md space-y-8 glass-card-static rounded-2xl p-8 relative overflow-hidden animate-slide-up"
        style={{ border: '1px solid var(--border-hover)' }}>
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl" style={{ background: 'var(--accent-glow)' }}></div>
        <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full blur-3xl" style={{ background: 'rgba(168,85,247,0.08)' }}></div>

        <div className="text-center relative">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full animate-float" style={{ background: 'var(--accent-glow)' }}>
            <UserPlus size={28} style={{ color: 'var(--accent-primary)' }} />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight mt-4" style={{ color: 'var(--text-primary)' }}>Create Account</h2>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            {step === 1 ? 'Step 1: Verify your email coordinates' : 'Step 2: Enter verification code & password'}
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-sm px-4 py-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 text-sm px-4 py-3 rounded-lg" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)', color: '#22c55e' }}>
            <CheckCircle size={16} /> {success}
          </div>
        )}

        {localCodePreview && (
          <div className="rounded-xl p-4 border border-blue-500/20 text-xs text-blue-400 space-y-1.5" style={{ background: 'rgba(59,130,246,0.05)' }}>
            <p className="font-bold flex items-center gap-1">⚡ Dev mode bypass code:</p>
            <p className="text-lg font-mono tracking-wider font-extrabold text-blue-300">{localCodePreview}</p>
            <p className="text-[10px] text-blue-400/70">To send real Gmail validation notifications, add Gmail SMTP details to backend/.env.</p>
          </div>
        )}

        {step === 1 ? (
          <form className="mt-8 space-y-4 relative" onSubmit={handleSendCode}>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Full Name</label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-muted)' }} />
                <input type="text" required value={name} onChange={e => setName(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 rounded-xl text-sm outline-none transition"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                  placeholder="John Doe" />
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Age</label>
              <div className="relative">
                <Award size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-muted)' }} />
                <input type="number" required value={age} onChange={e => setAge(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 rounded-xl text-sm outline-none transition"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                  placeholder="25" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Email (Gmail)</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-muted)' }} />
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 rounded-xl text-sm outline-none transition"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                  placeholder="name@example.com" />
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-bold rounded-xl transition disabled:opacity-50"
              style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
              {loading ? 'Sending Verification Code...' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form className="mt-8 space-y-4 relative" onSubmit={handleRegister}>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Verification Code</label>
              <div className="relative">
                <Key size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-muted)' }} />
                <input type="text" required value={code} onChange={e => setCode(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 rounded-xl text-sm outline-none transition"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                  placeholder="6-digit code" />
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
            
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>Confirm Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-3" style={{ color: 'var(--text-muted)' }} />
                <input type="password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 rounded-xl text-sm outline-none transition"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                  placeholder="••••••••" />
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-bold rounded-xl transition"
              style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
              {loading ? 'Verifying...' : 'Verify & Create Profile'}
            </button>
            
            <button type="button" onClick={() => { setStep(1); setLocalCodePreview(''); }} className="w-full text-xs text-center block mt-2" style={{ color: 'var(--text-muted)' }}>
              Edit email address
            </button>
          </form>
        )}

        <div className="text-center text-sm relative mt-4">
          <span style={{ color: 'var(--text-muted)' }}>Already have an account? </span>
          <Link to="/login" className="font-semibold transition" style={{ color: 'var(--accent-primary)' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
