import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation } from 'react-query';
import axios from 'axios';
import {
  Plus, Zap, AlertCircle, CheckCircle, Calendar, Sparkles, X,
  Play, Pause, RotateCcw, Flame, Check, Droplets, BookOpen, Brain, Clock,
  Wind, Coffee, CloudRain, VolumeX, Heart, Pencil, Send,
  ChevronRight, Trophy, Target, Music, CalendarDays, PlusCircle, Trash2, Sliders
} from 'lucide-react';
import TaskInput from '../components/TaskInput';
import TaskCard from '../components/TaskCard';
import AtRiskBanner from '../components/AtRiskBanner';

// ═══════════════════════════════════════════
// SPOTIFY SIMULATOR WIDGET (ACTUAL EMBED SUPPORT)
// ═══════════════════════════════════════════
function SpotifyWidget({ activeMood }) {
  const [playlistInput, setPlaylistInput] = useState('');
  const [embedUrl, setEmbedUrl] = useState(() => {
    return localStorage.getItem('spotify_embed') || 'https://open.spotify.com/embed/playlist/37i9dQZF1PX8o9Uf7yIby7?utm_source=generator&theme=0';
  });

  // Automatically suggest tracks based on Mood!
  useEffect(() => {
    if (!activeMood) return;
    let recommendedPlaylist = '';
    switch (activeMood) {
      case 'fatigued':
        recommendedPlaylist = 'https://open.spotify.com/embed/playlist/37i9dQZF1DXdLTE75DX5If?utm_source=generator&theme=0';
        break;
      case 'anxious':
        recommendedPlaylist = 'https://open.spotify.com/embed/playlist/37i9dQZF1DWZqJ54y5sZ9V?utm_source=generator&theme=0';
        break;
      case 'procrastinating':
        recommendedPlaylist = 'https://open.spotify.com/embed/playlist/37i9dQZF1DX8UebgpwM67r?utm_source=generator&theme=0';
        break;
      case 'happy':
      case 'focused':
      default:
        recommendedPlaylist = 'https://open.spotify.com/embed/playlist/37i9dQZF1PX8o9Uf7yIby7?utm_source=generator&theme=0';
        break;
    }
    setEmbedUrl(recommendedPlaylist);
  }, [activeMood]);

  const handleSavePlaylist = (e) => {
    e.preventDefault();
    if (!playlistInput.trim()) return;

    let finalUrl = playlistInput.trim();
    if (finalUrl.includes('spotify.com/playlist/')) {
      const parts = finalUrl.split('spotify.com/playlist/');
      const id = parts[1].split('?')[0];
      finalUrl = `https://open.spotify.com/embed/playlist/${id}?utm_source=generator&theme=0`;
    } else if (finalUrl.includes('spotify.com/album/')) {
      const parts = finalUrl.split('spotify.com/album/');
      const id = parts[1].split('?')[0];
      finalUrl = `https://open.spotify.com/embed/album/${id}?utm_source=generator&theme=0`;
    }

    setEmbedUrl(finalUrl);
    localStorage.setItem('spotify_embed', finalUrl);
    setPlaylistInput('');
  };

  return (
    <div className="glass-card rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <Music size={12} style={{ color: 'var(--accent-primary)' }} />
          <span>Spotify Zen Deck</span>
        </h3>
        {activeMood && (
          <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded" style={{ background: 'var(--accent-glow)', color: 'var(--accent-primary)' }}>
            {activeMood} vibe active
          </span>
        )}
      </div>

      <div className="w-full h-80 rounded-xl overflow-hidden bg-black/20 border border-white/5">
        <iframe
          src={embedUrl}
          width="100%"
          height="100%"
          frameBorder="0"
          allowFullScreen=""
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        ></iframe>
      </div>

      <div className="text-[9px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        ℹ️ Log in directly inside the player to stream full-length tracks. Playlist morphs automatically with your mood.
      </div>

      <form onSubmit={handleSavePlaylist} className="flex gap-2">
        <input
          type="text"
          value={playlistInput}
          onChange={e => setPlaylistInput(e.target.value)}
          placeholder="Paste Playlist URL to stream..."
          className="flex-1 px-3 py-1.5 rounded-lg text-xs outline-none"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
        />
        <button type="submit" className="px-3 py-1.5 rounded-lg text-xs font-bold transition"
          style={{ background: 'var(--accent-glow)', color: 'var(--accent-primary)', border: '1px solid var(--border-glow)' }}>
          Load
        </button>
      </form>
    </div>
  );
}

// ═══════════════════════════════════════════
// FOCUS BREATHING WIDGET (AGE-DYNAMIC BREATH TIMES)
// ═══════════════════════════════════════════
function BreathingWidget({ userAge }) {
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState('inhale');
  const [count, setCount] = useState(4);

  const getCycleTimes = () => {
    const age = parseInt(userAge) || 25;
    if (age < 18) {
      return { inhale: 3, hold: 3, exhale: 3, label: 'Fast Box (Youth)' };
    } else if (age > 50) {
      return { inhale: 5, hold: 6, exhale: 5, label: 'Deep Pranayama (Senior)' };
    } else {
      return { inhale: 4, hold: 4, exhale: 4, label: 'Box Focus (Adult)' };
    }
  };

  const cycle = getCycleTimes();

  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => {
      setCount(prev => {
        if (prev <= 1) {
          if (phase === 'inhale') {
            setPhase('hold');
            return cycle.hold;
          } else if (phase === 'hold') {
            setPhase('exhale');
            return cycle.exhale;
          } else {
            setPhase('inhale');
            return cycle.inhale;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isActive, phase, cycle]);

  useEffect(() => {
    if (!isActive) {
      setPhase('inhale');
      setCount(cycle.inhale);
    }
  }, [isActive, cycle]);

  return (
    <div className="glass-card rounded-xl p-5 flex flex-col items-center space-y-3">
      <div className="w-full flex items-center justify-between">
        <h3 className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
          Focus Respiration
        </h3>
        <span className="text-[9px] font-semibold" style={{ color: 'var(--accent-primary)' }}>
          {cycle.label}
        </span>
      </div>

      <div className="relative w-20 h-20 flex items-center justify-center my-2">
        <div
          className={`absolute inset-0 rounded-full transition-all duration-1000 ${isActive ? 'animate-breathe' : ''}`}
          style={{
            background: 'var(--accent-glow)',
            border: '2px solid var(--accent-primary)',
            transform: isActive && phase === 'inhale' ? 'scale(1.2)' : isActive && phase === 'exhale' ? 'scale(0.85)' : 'scale(1.0)',
            opacity: isActive ? 0.7 : 0.2,
          }}
        ></div>
        <div className="relative text-center">
          <p className="text-xs font-bold capitalize" style={{ color: 'var(--accent-primary)' }}>
            {isActive ? phase : 'Ready'}
          </p>
          {isActive && (
            <p className="text-[10px] font-extrabold" style={{ color: 'var(--text-primary)' }}>{count}s</p>
          )}
        </div>
      </div>

      <div className="text-center">
        <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>
          In: {cycle.inhale}s · Hold: {cycle.hold}s · Out: {cycle.exhale}s
        </p>
        <p className="text-[9px] mt-1" style={{ color: 'var(--text-muted)' }}>
          Respiration tuned for age: {userAge}
        </p>
      </div>

      <button
        onClick={() => setIsActive(!isActive)}
        className="text-[10px] font-bold px-4 py-1.5 rounded-lg transition"
        style={{
          background: isActive ? 'rgba(239,68,68,0.1)' : 'var(--accent-glow)',
          color: isActive ? '#ef4444' : 'var(--accent-primary)',
          border: `1px solid ${isActive ? 'rgba(239,68,68,0.2)' : 'var(--border-glow)'}`,
        }}
      >
        {isActive ? 'Pause' : 'Begin Breathing'}
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════
// GOOGLE CALENDAR SYNC WIDGET
// ═══════════════════════════════════════════
function CalendarWidget({ tasks, onAddXP }) {
  const [isSynced, setIsSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [icalUrl, setIcalUrl] = useState('');
  const [events, setEvents] = useState([
    { id: 1, title: 'Vibe2Ship Pitch Practice', time: '11:00 AM', duration: 'Google Calendar' },
    { id: 2, title: 'Google Workspace Review', time: '2:30 PM', duration: 'Google Calendar' },
  ]);

  const handleSync = async (e) => {
    e.preventDefault();
    setSyncing(true);
    try {
      if (icalUrl.trim()) {
        const { data } = await axios.post('/api/calendar/sync-ical', { url: icalUrl.trim() });
        setEvents(data);
        setIsSynced(true);
        onAddXP(30);
        setIcalUrl('');
      } else {
        // Fallback simulated local sync
        setTimeout(() => {
          setIsSynced(true);
          const extraEvents = tasks.filter(t => t.status !== 'completed').slice(0, 2).map((t, idx) => ({
            id: `task-${t.id}`,
            title: `Task Block: ${t.title}`,
            time: idx === 0 ? '4:00 PM' : '6:00 PM',
            duration: 'Local Sync'
          }));
          setEvents(prev => [...prev, ...extraEvents]);
          setSyncing(false);
        }, 1500);
      }
    } catch (err) {
      console.error('Failed to sync real calendar:', err.message);
      alert('Failed to connect feed. Ensure you paste your private Google Calendar iCal secret URL.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="glass-card rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <CalendarDays size={12} style={{ color: 'var(--accent-primary)' }} />
          <span>Real G-Calendar Sync</span>
        </h3>
        <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded ${isSynced ? 'bg-green-500/10 text-green-400' : 'bg-orange-500/10 text-orange-400'}`}>
          {isSynced ? 'Connected' : 'Sync Feed'}
        </span>
      </div>

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {events.map(ev => (
          <div key={ev.id} className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
            style={{ background: 'var(--bg-input)', borderColor: 'var(--border-primary)' }}>
            <div>
              <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{ev.title}</p>
              <p className="text-[9px]" style={{ color: 'var(--text-muted)' }}>{ev.duration}</p>
            </div>
            <span className="text-[10px] font-bold whitespace-nowrap" style={{ color: 'var(--accent-primary)' }}>{ev.time}</span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSync} className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border-primary)' }}>
        <input
          type="text"
          value={icalUrl}
          onChange={e => setIcalUrl(e.target.value)}
          placeholder="Paste private G-Calendar iCal Secret URL..."
          className="w-full px-3 py-1.5 rounded-lg text-xs outline-none"
          style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
        />
        <button
          type="submit"
          disabled={syncing}
          className="w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
          style={{
            background: isSynced ? 'var(--bg-input)' : 'var(--accent-glow)',
            color: 'var(--accent-primary)',
            border: '1px solid var(--border-glow)'
          }}
        >
          {syncing ? 'Syncing...' : isSynced ? 'Sync Update' : 'Connect Real Calendar'}
        </button>
      </form>
    </div>
  );
}

// ═══════════════════════════════════════════
// MAIN DASHBOARD COMPONENT
// ═══════════════════════════════════════════
export default function Dashboard() {
  const [showNewTask, setShowNewTask] = useState(false);
  const [scheduleData, setScheduleData] = useState(null);
  const [isScheduling, setIsScheduling] = useState(false);

  // User Profile
  const userName = localStorage.getItem('user_name') || 'Productive Vibe';
  const userAge = localStorage.getItem('user_age') || '25';

  // Mood State & Prompt Overlay
  const [activeMood, setActiveMood] = useState(() => localStorage.getItem('user_mood') || '');
  const [showMoodPopup, setShowMoodPopup] = useState(() => !localStorage.getItem('user_mood'));
  const [vibeAdvice, setVibeAdvice] = useState('');

  // Pomodoro
  const [pomodoroTime, setPomodoroTime] = useState(1500);
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [pomodoroMode, setPomodoroMode] = useState('focus');

  // Micro-Journal Inputs
  const [journalEntry, setJournalEntry] = useState('');

  // XP System
  const [xp, setXp] = useState(() => parseInt(localStorage.getItem('protask_xp') || '0'));

  const addXP = (amount) => {
    setXp(prev => {
      const next = prev + amount;
      localStorage.setItem('protask_xp', next.toString());
      return next;
    });
  };

  // Queries
  const { data: tasks = [], isLoading, refetch } = useQuery('tasks', async () => {
    const { data } = await axios.get('/api/tasks');
    return data;
  });

  const { data: habits = [], refetch: refetchHabits } = useQuery('habits', async () => {
    const { data } = await axios.get('/api/habits');
    return data;
  });

  const { data: journal = [], refetch: refetchJournal } = useQuery('journal', async () => {
    const { data } = await axios.get('/api/journal');
    return data;
  });

  const { data: atRiskTasks = [], refetch: refetchRisk } = useQuery('atRiskTasks', async () => {
    const { data } = await axios.get('/api/analytics/at-risk-tasks');
    return data;
  });

  // Mutations
  const createTaskMutation = useMutation(
    async (taskData) => { const { data } = await axios.post('/api/tasks', taskData); return data; },
    { onSuccess: () => { refetch(); refetchRisk(); setShowNewTask(false); addXP(15); } }
  );

  const updateTaskMutation = useMutation(
    async ({ id, ...fields }) => { await axios.put(`/api/tasks/${id}`, fields); },
    { onSuccess: () => { refetch(); refetchRisk(); addXP(25); } }
  );

  const addHabitMutation = useMutation(
    async (habitTitle) => { await axios.post('/api/habits', { title: habitTitle }); },
    { onSuccess: () => { refetchHabits(); addXP(5); } }
  );

  const toggleHabitMutation = useMutation(
    async ({ id, completed }) => { await axios.put(`/api/habits/${id}`, { completed }); },
    { onSuccess: () => { refetchHabits(); addXP(5); } }
  );

  const deleteHabitMutation = useMutation(
    async (id) => { await axios.delete(`/api/habits/${id}`); },
    { onSuccess: () => { refetchHabits(); } }
  );

  const addJournalMutation = useMutation(
    async (text) => {
      const { data } = await axios.post('/api/journal', { text });
      return data;
    },
    {
      onSuccess: (data) => {
        refetchJournal();
        setVibeAdvice(data.vibe_advice);
        if (data.sentiment) {
          setActiveMood(data.sentiment);
          localStorage.setItem('user_mood', data.sentiment);
        }
        addXP(10);
      }
    }
  );

  const optimizeScheduleMutation = useMutation(
    async () => { setIsScheduling(true); const { data } = await axios.post('/api/scheduling/optimize'); return data; },
    { onSuccess: (data) => { setScheduleData(data); setIsScheduling(false); }, onError: () => setIsScheduling(false) }
  );

  const handleSelectMood = (mood) => {
    setActiveMood(mood);
    localStorage.setItem('user_mood', mood);
    setShowMoodPopup(false);
    addJournalMutation.mutate(`Feeling ${mood} on visit.`);
  };

  // Pomodoro Timer Logic
  useEffect(() => {
    if (!pomodoroActive || pomodoroTime <= 0) return;
    const interval = setInterval(() => setPomodoroTime(p => p - 1), 1000);
    return () => clearInterval(interval);
  }, [pomodoroActive, pomodoroTime]);

  useEffect(() => {
    if (pomodoroTime === 0 && pomodoroActive) {
      setPomodoroActive(false);
      addXP(15);
      if (pomodoroMode === 'focus') {
        setPomodoroMode('break');
        setPomodoroTime(300);
      } else {
        setPomodoroMode('focus');
        setPomodoroTime(1500);
      }
    }
  }, [pomodoroTime, pomodoroActive, pomodoroMode]);

  // Dynamic Habits text field
  const [newHabitText, setNewHabitText] = useState('');
  const handleCreateHabit = (e) => {
    e.preventDefault();
    if (!newHabitText.trim()) return;
    addHabitMutation.mutate(newHabitText.trim());
    setNewHabitText('');
  };

  const handleSaveJournal = () => {
    if (!journalEntry.trim()) return;
    addJournalMutation.mutate(journalEntry.trim());
    setJournalEntry('');
  };

  // Personalization logic based on active Mood
  const getPersonalizedTasks = () => {
    const activeTasks = tasks.filter(t => t.status !== 'completed');
    const completedTasks = tasks.filter(t => t.status === 'completed');

    if (!activeMood) return { active: activeTasks, completed: completedTasks };

    let sortedActive = [...activeTasks];

    switch (activeMood) {
      case 'fatigued':
        sortedActive.sort((a, b) => {
          const aH = a.estimated_hours || 1;
          const bH = b.estimated_hours || 1;
          return aH - bH;
        });
        break;
      case 'anxious':
        if (sortedActive.length > 0) {
          const highest = [...sortedActive].sort((a, b) => {
            const aP = a.calculatedPriority || a.priority || 5;
            const bP = b.calculatedPriority || b.priority || 5;
            return bP - aP;
          })[0];
          sortedActive = [highest];
        }
        break;
      case 'creative':
        sortedActive.sort((a, b) => {
          const aCat = a.category?.toLowerCase();
          const bCat = b.category?.toLowerCase();
          const aCreative = (aCat === 'learning' || aCat === 'personal' || aCat === 'other') ? 1 : 0;
          const bCreative = (bCat === 'learning' || bCat === 'personal' || bCat === 'other') ? 1 : 0;
          return bCreative - aCreative;
        });
        break;
      case 'happy':
      case 'focused':
      default:
        sortedActive.sort((a, b) => {
          const aP = a.calculatedPriority || a.priority || 5;
          const bP = b.calculatedPriority || b.priority || 5;
          return bP - aP;
        });
        break;
    }

    return { active: sortedActive, completed: completedTasks };
  };

  const { active: pendingTasks, completed: completedTasks } = getPersonalizedTasks();
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;
  const completedHabitsCount = habits.filter(h => h.completed === 1).length;
  const performanceScore = Math.round((completionRate * 0.6) + ((completedHabitsCount / Math.max(1, habits.length)) * 40));
  const level = Math.floor(xp / 100) + 1;

  const handleComplete = (data) => updateTaskMutation.mutate(data);

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6 relative">
      
      {/* ═══ MOOD OVERLAY CHECKER ═══ */}
      {showMoodPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)' }}>
          <div className="glass-card-static rounded-2xl max-w-md w-full p-8 text-center border relative animate-slide-up"
            style={{ borderColor: 'var(--border-hover)' }}>
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full blur-3xl" style={{ background: 'var(--accent-glow)' }}></div>
            <Sparkles className="mx-auto text-blue-400 mb-4 animate-float" size={32} />
            <h2 className="text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>Welcome back, {userName}!</h2>
            <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>How is your energy and mood level right now?</p>
            
            <div className="grid grid-cols-2 gap-3 mt-6">
              {[
                { mood: 'focused', label: 'Focused 🎯', desc: 'Sort by priority' },
                { mood: 'creative', label: 'Creative 🎨', desc: 'Boost learning tasks' },
                { mood: 'fatigued', label: 'Fatigued 😴', desc: 'Quick wins first' },
                { mood: 'anxious', label: 'Overwhelmed 🤯', desc: 'Show 1 task only' },
              ].map(m => (
                <button
                  key={m.mood}
                  onClick={() => handleSelectMood(m.mood)}
                  className="p-4 rounded-xl text-left transition-all hover:scale-105"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)' }}
                >
                  <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{m.label}</p>
                  <p className="text-[9px] mt-1" style={{ color: 'var(--text-muted)' }}>{m.desc}</p>
                </button>
              ))}
            </div>
            <button onClick={() => setShowMoodPopup(false)} className="mt-5 text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>Skip and browse dashboard</button>
          </div>
        </div>
      )}

      {/* ═══ HEADER ═══ */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-slide-up">
        <div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Welcome, {userName}! 👋
          </h1>
          <p className="text-xs mt-1 flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
            <Trophy size={12} style={{ color: 'var(--accent-primary)' }} />
            XP Level {level} ({xp % 100}/100 XP) · Age: {userAge}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeMood && (
            <button onClick={() => setShowMoodPopup(true)} className="px-3.5 py-2.5 rounded-xl text-xs font-bold transition glass-card flex items-center gap-1.5"
              style={{ color: 'var(--text-primary)' }}>
              <Sliders size={13} />
              <span>Change Vibe ({activeMood})</span>
            </button>
          )}
          <button onClick={() => optimizeScheduleMutation.mutate()} disabled={isScheduling}
            className="px-4 py-2.5 rounded-xl text-xs font-bold transition border"
            style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white', border: '1px solid rgba(255,255,255,0.1)' }}>
            <Calendar size={14} className="inline mr-1.5" />
            {isScheduling ? 'Optimizing...' : 'AI Schedule'}
          </button>
          <button onClick={() => setShowNewTask(!showNewTask)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold transition glass-card"
            style={{ color: 'var(--text-primary)' }}>
            <Plus size={14} className="inline mr-1" />
            {showNewTask ? 'Close' : 'New Task'}
          </button>
        </div>
      </div>

      {/* ═══ AI VIBE COACH BANNER ═══ */}
      {vibeAdvice && (
        <div className="glass-card gradient-border rounded-xl p-4 flex items-center gap-3 animate-slide-up" style={{ animationDelay: '0.05s' }}>
          <Sparkles className="animate-pulse-glow flex-shrink-0" size={20} style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-primary)' }}>AI Vibe Coach Advice ({activeMood})</h4>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-primary)' }}>{vibeAdvice}</p>
          </div>
        </div>
      )}

      {/* ═══ BENTO GRID ═══ */}
      <div className="bento-grid" style={{ animationDelay: '0.1s' }}>

        {/* Stats cards */}
        <div className="glass-card card-3d rounded-xl p-5 flex items-center justify-between animate-slide-up" style={{ animationDelay: '0.05s' }}>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Pending Tasks</p>
            <p className="text-2xl font-extrabold mt-1" style={{ color: 'var(--accent-primary)' }}>{pendingTasks.length}</p>
          </div>
          <div className="p-2.5 rounded-xl" style={{ background: 'var(--accent-glow)' }}>
            <Target size={20} style={{ color: 'var(--accent-primary)' }} />
          </div>
        </div>

        <div className="glass-card card-3d rounded-xl p-5 flex items-center justify-between animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Completed</p>
            <p className="text-2xl font-extrabold mt-1" style={{ color: '#22c55e' }}>{completedTasks.length}</p>
          </div>
          <div className="p-2.5 rounded-xl" style={{ background: 'rgba(34,197,94,0.1)' }}>
            <CheckCircle size={20} style={{ color: '#22c55e' }} />
          </div>
        </div>

        <div className="glass-card card-3d rounded-xl p-5 flex items-center justify-between animate-slide-up" style={{ animationDelay: '0.15s' }}>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>At Risk</p>
            <p className="text-2xl font-extrabold mt-1" style={{ color: '#ef4444' }}>{atRiskTasks.length}</p>
          </div>
          <div className="p-2.5 rounded-xl" style={{ background: 'rgba(239,68,68,0.1)' }}>
            <AlertCircle size={20} style={{ color: '#ef4444' }} />
          </div>
        </div>

        {/* Circular Energy Gauge */}
        <div className="glass-card card-3d rounded-xl p-5 flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="relative w-14 h-14 flex-shrink-0">
            <svg className="w-14 h-14 transform -rotate-90">
              <circle cx="28" cy="28" r="22" stroke="var(--border-primary)" strokeWidth="4" fill="transparent" />
              <circle cx="28" cy="28" r="22" stroke="var(--accent-primary)" strokeWidth="4" fill="transparent"
                strokeDasharray={138} strokeDashoffset={138 - (138 * performanceScore) / 100}
                strokeLinecap="round" className="transition-all duration-700" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-sm font-extrabold" style={{ color: 'var(--text-primary)' }}>{performanceScore}</span>
            </div>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Energy Rating</p>
            <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              {performanceScore >= 80 ? '🔥 On Fire' : performanceScore >= 50 ? '⚡ Steady' : '🌱 Charging'}
            </p>
          </div>
        </div>

        {/* Task Input */}
        {showNewTask && (
          <div className="bento-span-4 animate-slide-up">
            <TaskInput onSubmit={createTaskMutation.mutate} />
          </div>
        )}

        {/* Risk Banner */}
        {atRiskTasks.length > 0 && (
          <div className="bento-span-4">
            <AtRiskBanner tasks={atRiskTasks} />
          </div>
        )}

        {/* Task Backlog (span 3) */}
        <div className="bento-span-3 space-y-4 animate-slide-up" style={{ animationDelay: '0.25s' }}>
          {isLoading ? (
            <div className="glass-card rounded-xl p-16 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-t-transparent" style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}></div>
              <p className="mt-4 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Loading workspace...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="glass-card gradient-border rounded-xl p-16 text-center space-y-4">
              <Sparkles className="mx-auto animate-float" size={36} style={{ color: 'var(--accent-primary)' }} />
              <h3 className="text-md font-bold" style={{ color: 'var(--text-primary)' }}>Backlog Uncharged</h3>
              <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--text-secondary)' }}>
                Your visual task workspace is empty. Enter an NL description to formulate a structured project outline.
              </p>
              <button onClick={() => setShowNewTask(true)}
                className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold transition"
                style={{ background: 'var(--accent-glow)', color: 'var(--accent-primary)', border: '1px solid var(--border-glow)' }}>
                <Plus size={14} className="mr-1.5" /> Initialize Work
              </button>
            </div>
          ) : (
            <>
              {activeMood === 'anxious' && pendingTasks.length > 0 && (
                <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-3.5 text-xs text-red-400">
                  ⚠️ <strong>Focus Shield active:</strong> Backlog lists are hidden to avoid stress. Work strictly on this single item.
                </div>
              )}
              {pendingTasks.map(task => (
                <TaskCard key={task.id} task={task} onUpdate={handleComplete} />
              ))}
            </>
          )}
        </div>

        {/* Right Side Widgets Sidebar */}
        <div className="space-y-4 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          
          {/* Dynamic Habits Widget */}
          <div className="glass-card rounded-xl p-5 space-y-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <Flame size={12} style={{ color: '#f97316' }} /> Habits Checklist
            </h3>
            
            <div className="space-y-2">
              {habits.map(h => (
                <div key={h.id}
                  className="flex items-center justify-between p-2.5 rounded-xl transition"
                  style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)' }}>
                  <div className="flex items-center gap-2.5 cursor-pointer flex-1" onClick={() => toggleHabitMutation.mutate({ id: h.id, completed: h.completed === 0 })}>
                    <div className="p-1 rounded-lg" style={{ background: h.completed === 1 ? 'rgba(34,197,94,0.1)' : 'var(--bg-elevated)', color: h.completed === 1 ? '#22c55e' : 'var(--text-muted)' }}>
                      <Check size={14} strokeWidth={3} />
                    </div>
                    <span className={`text-[11px] font-semibold ${h.completed === 1 ? 'line-through' : ''}`}
                      style={{ color: h.completed === 1 ? 'var(--text-muted)' : 'var(--text-primary)' }}>{h.title}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[9px] font-bold" style={{ color: '#f97316' }}>{h.streak}🔥</span>
                    <button onClick={() => deleteHabitMutation.mutate(h.id)} className="p-1 hover:text-red-500 text-slate-500 transition">
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleCreateHabit} className="flex gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-primary)' }}>
              <input
                type="text"
                value={newHabitText}
                onChange={e => setNewHabitText(e.target.value)}
                placeholder="Create custom habit..."
                className="flex-1 px-3 py-1.5 rounded-lg text-xs outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
              />
              <button type="submit" className="p-1.5 rounded-lg transition"
                style={{ background: 'var(--accent-glow)', color: 'var(--accent-primary)' }}>
                <PlusCircle size={15} />
              </button>
            </form>
          </div>

          {/* Pomodoro Timer */}
          <div className="glass-card rounded-xl p-5 space-y-4 animate-slide-up">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <Brain size={14} style={{ color: 'var(--accent-primary)' }} /> Focus Core
              </h3>
              <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded"
                style={{
                  background: pomodoroMode === 'focus' ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
                  color: pomodoroMode === 'focus' ? '#ef4444' : '#22c55e',
                  border: `1px solid ${pomodoroMode === 'focus' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`,
                }}>
                {pomodoroMode}
              </span>
            </div>
            <div className="text-center">
              <div className="text-4xl font-extrabold tracking-[0.2em] tabular-nums font-mono" style={{ color: 'var(--text-primary)' }}>
                {Math.floor(pomodoroTime / 60).toString().padStart(2, '0')}:{(pomodoroTime % 60).toString().padStart(2, '0')}
              </div>
            </div>
            <div className="flex justify-center gap-2">
              <button onClick={() => setPomodoroActive(!pomodoroActive)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition"
                style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
                {pomodoroActive ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Start</>}
              </button>
              <button onClick={() => { setPomodoroActive(false); setPomodoroMode('focus'); setPomodoroTime(1500); }}
                className="p-2 rounded-xl transition" style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-muted)' }}>
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          {/* Age-based Breathing */}
          <BreathingWidget userAge={userAge} />

          {/* Google Calendar Simulator */}
          <CalendarWidget tasks={tasks} onAddXP={addXP} />

          {/* Spotify Deck widget */}
          <SpotifyWidget activeMood={activeMood} />

          {/* Micro-Journal widget */}
          <div className="glass-card rounded-xl p-5 space-y-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <Pencil size={12} /> Micro Journal (SQLite)
            </h3>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={journalEntry}
                onChange={e => setJournalEntry(e.target.value)}
                placeholder="Log thought (mood check)..."
                className="flex-1 px-3 py-2 rounded-lg text-xs outline-none"
                style={{ background: 'var(--bg-input)', border: '1px solid var(--border-primary)', color: 'var(--text-primary)' }}
                onKeyDown={e => e.key === 'Enter' && handleSaveJournal()}
              />
              <button onClick={handleSaveJournal} className="p-2 rounded-lg transition"
                style={{ background: 'var(--accent-glow)', color: 'var(--accent-primary)' }}>
                <Send size={14} />
              </button>
            </div>
            
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {journal.slice(0, 4).map((entry) => (
                <div key={entry.id} className="text-[10px] p-2.5 rounded-lg border text-left"
                  style={{ background: 'var(--bg-input)', borderColor: 'var(--border-primary)', color: 'var(--text-secondary)' }}>
                  <div className="flex items-center justify-between mb-0.5 font-bold">
                    <span style={{ color: 'var(--text-primary)' }}>
                      {new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="capitalize px-1.5 py-0.2 rounded"
                      style={{
                        background: entry.sentiment === 'happy' ? 'rgba(34,197,94,0.1)' : entry.sentiment === 'anxious' ? 'rgba(239,68,68,0.1)' : 'var(--bg-elevated)',
                        color: entry.sentiment === 'happy' ? '#22c55e' : entry.sentiment === 'anxious' ? '#ef4444' : 'var(--accent-primary)'
                      }}>
                      {entry.sentiment}
                    </span>
                  </div>
                  <p>{entry.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Neural Focus Web (Replaced Consistency Heatmap) */}
          <div className="glass-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <Brain size={12} style={{ color: 'var(--accent-primary)' }} />
                <span>Cognitive Focus Network</span>
              </h3>
              {activeMood && (
                <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded capitalize"
                  style={{
                    background: 'var(--accent-glow)',
                    color: 'var(--accent-primary)'
                  }}>
                  {activeMood} vibe
                </span>
              )}
            </div>

            <div className="w-full h-56 rounded-xl overflow-hidden bg-black/10 border border-white/5 relative flex items-center justify-center">
              <svg width="100%" height="100%" className="absolute inset-0">
                <defs>
                  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Laser connection lines */}
                {pendingTasks.slice(0, 5).map((task, idx) => {
                  const angle = (idx * (2 * Math.PI)) / Math.min(5, pendingTasks.length);
                  const radius = 65;
                  const x = 125 + radius * Math.cos(angle);
                  const y = 110 + radius * Math.sin(angle);
                  
                  return (
                    <line
                      key={idx}
                      x1="125"
                      y1="110"
                      x2={x}
                      y2={y}
                      stroke="var(--accent-primary)"
                      strokeWidth="1.5"
                      strokeOpacity="0.4"
                      className="animate-pulse"
                      strokeDasharray="4, 4"
                    />
                  );
                })}

                {/* Central brain neural core node */}
                <circle cx="125" cy="110" r="24" fill="url(#glow)" />
                <circle
                  cx="125"
                  cy="110"
                  r="14"
                  fill="var(--bg-secondary)"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.5"
                  style={{ filter: 'drop-shadow(0 0 8px var(--accent-primary))' }}
                  className="animate-pulse"
                />
                
                {/* Orbiting Tasks Nodes */}
                {pendingTasks.slice(0, 5).map((task, idx) => {
                  const angle = (idx * (2 * Math.PI)) / Math.min(5, pendingTasks.length);
                  const radius = 65;
                  const x = 125 + radius * Math.cos(angle);
                  const y = 110 + radius * Math.sin(angle);
                  
                  return (
                    <g key={task.id} className="cursor-pointer group">
                      <circle
                        cx={x}
                        cy={y}
                        r="8"
                        fill="var(--bg-secondary)"
                        stroke={task.priority >= 7 ? 'var(--accent-primary)' : 'var(--text-muted)'}
                        strokeWidth="2"
                        className="transition-all hover:scale-125 hover:stroke-white"
                        onClick={() => handleComplete({ id: task.id, status: 'completed' })}
                      />
                      <text
                        x={x}
                        y={y - 12}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="8px"
                        fontWeight="bold"
                        className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 px-1 pointer-events-none"
                      >
                        {task.title.length > 12 ? `${task.title.substring(0, 10)}...` : task.title}
                      </text>
                    </g>
                  );
                })}
              </svg>
              
              {pendingTasks.length === 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                  <Sparkles size={20} className="text-slate-500 mb-1" />
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Focus net calm. Create a task to visualize connections.</p>
                </div>
              ) : (
                <div className="absolute bottom-2 left-2 text-[8px] font-bold" style={{ color: 'var(--text-muted)' }}>
                  💡 Click node to complete task instantly
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ═══ SCHEDULE MODAL ═══ */}
      {scheduleData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}>
          <div className="glass-card-static rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-slide-up"
            style={{ border: '1px solid var(--border-hover)' }}>
            <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'var(--border-primary)' }}>
              <div className="flex items-center gap-2">
                <Sparkles size={20} style={{ color: 'var(--accent-primary)' }} className="animate-pulse-glow" />
                <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>AI-Optimized Schedule</h2>
              </div>
              <button onClick={() => setScheduleData(null)} className="p-1 rounded-lg transition" style={{ color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              <div className="rounded-xl p-4" style={{ background: 'var(--accent-glow)', border: '1px solid var(--border-glow)' }}>
                <h4 className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--accent-primary)' }}>AI Recommendation Strategy</h4>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{scheduleData.reasoning}</p>
              </div>
              {scheduleData.schedule && scheduleData.schedule.length > 0 ? (
                <div className="relative ml-3 pl-5 space-y-5" style={{ borderLeft: '1px solid var(--border-primary)' }}>
                  {scheduleData.schedule.map((block, idx) => (
                    <div key={idx} className="relative">
                      <div className="absolute -left-[25px] top-1 w-3.5 h-3.5 rounded-full" style={{ background: 'var(--bg-secondary)', border: '2px solid var(--accent-primary)' }}></div>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>{block.date} @ {block.start_time}</span>
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded" style={{ background: 'var(--bg-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-primary)' }}>
                          {block.duration_minutes} min
                        </span>
                      </div>
                      <h4 className="text-sm font-bold mt-1.5" style={{ color: 'var(--text-primary)' }}>
                        {tasks.find(t => t.id === block.task_id)?.title || `Task #${block.task_id}`}
                      </h4>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{block.notes}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-6 text-xs" style={{ color: 'var(--text-muted)' }}>No schedule blocks generated.</p>
              )}
            </div>
            <div className="p-6 border-t flex justify-end" style={{ borderColor: 'var(--border-primary)', background: 'var(--bg-elevated)' }}>
              <button onClick={() => setScheduleData(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold transition"
                style={{ background: `linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))`, color: 'white' }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
