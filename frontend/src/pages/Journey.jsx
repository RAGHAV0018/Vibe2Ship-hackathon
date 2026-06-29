import React from 'react';
import { useQuery } from 'react-query';
import axios from 'axios';
import { Trophy, Award, Flame, Calendar, Sparkles, CheckCircle2, Star } from 'lucide-react';

export default function Journey() {
  const { data: habits = [], isLoading: habitsLoading } = useQuery('habits', async () => {
    const { data } = await axios.get('/api/habits');
    return data;
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery('tasks', async () => {
    const { data } = await axios.get('/api/tasks');
    return data;
  });

  if (habitsLoading || tasksLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-t-transparent" style={{ borderColor: 'var(--accent-primary)', borderTopColor: 'transparent' }}></div>
      </div>
    );
  }

  // Calculate maximum streak among all user habits
  const maxStreak = habits.length > 0 ? Math.max(...habits.map(h => h.streak || 0)) : 0;
  
  // Calculate total completed tasks
  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;

  // Define Gamified Badges
  const badges = [
    {
      id: 'scout',
      title: 'Chrono Scout 🌱',
      desc: 'Achieve a 7-day streak on any daily routine',
      target: 7,
      current: maxStreak,
      color: '#22c55e',
      bgGlow: 'rgba(34, 197, 94, 0.15)',
      badgeGlowClass: 'glow-low'
    },
    {
      id: 'ranger',
      title: 'Chrono Ranger 🏹',
      desc: 'Maintain a 15-day habit streak consistency',
      target: 15,
      current: maxStreak,
      color: '#f97316',
      bgGlow: 'rgba(249, 115, 22, 0.15)',
      badgeGlowClass: 'glow-medium'
    },
    {
      id: 'sage',
      title: 'Apex Sage 🔮',
      desc: 'Unlock ultimate status with a 30-day streak',
      target: 30,
      current: maxStreak,
      color: '#a855f7',
      bgGlow: 'rgba(168, 85, 247, 0.15)',
      badgeGlowClass: 'glow-high'
    },
    {
      id: 'champion',
      title: 'Vibe Champion 🏆',
      desc: 'Complete 10 tasks in the productivity backlog',
      target: 10,
      current: completedTasksCount,
      color: '#3b82f6',
      bgGlow: 'rgba(59, 130, 246, 0.15)',
      badgeGlowClass: 'glow-low'
    }
  ];

  // Generate Year-Round Heatmap Matrix based on REAL completed tasks timestamps
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  
  const generateYearlyMap = () => {
    const grid = [];
    
    // Group completed tasks by date (YYYY-MM-DD)
    const completionsMap = {};
    tasks.forEach(t => {
      if (t.status === 'completed' && t.completed_at) {
        try {
          const dateStr = t.completed_at.split('T')[0];
          completionsMap[dateStr] = (completionsMap[dateStr] || 0) + 1;
        } catch (e) {}
      }
    });

    const now = new Date();
    // Generate grid: 7 rows (days of week) and 26 columns (representing past weeks)
    for (let row = 0; row < 7; row++) {
      const rowData = [];
      for (let col = 0; col < 26; col++) {
        // Calculate the specific date for this grid block
        const daysAgo = (25 - col) * 7 + row;
        const cellDate = new Date();
        cellDate.setDate(now.getDate() - daysAgo);
        const cellDateStr = cellDate.toISOString().split('T')[0];
        
        const count = completionsMap[cellDateStr] || 0;
        rowData.push({ row, col, count, date: cellDateStr });
      }
      grid.push(rowData);
    }
    return grid;
  };

  const heatmapGrid = generateYearlyMap();

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-slide-up">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5" style={{ borderBottom: '1px solid var(--border-primary)' }}>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Trophy size={24} style={{ color: 'var(--accent-primary)' }} />
            Streak & Badges Journey
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Gamify your routines, level up your developer chronotype, and maintain streaks
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="glass-card px-4 py-2 rounded-xl flex items-center gap-2">
            <Flame size={16} style={{ color: '#f97316' }} className="animate-pulse-glow" />
            <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Current Streak: {maxStreak} Days
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: BADGES PROGRESSION */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Award size={18} style={{ color: 'var(--accent-primary)' }} />
              Milestone Achievement Badges
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {badges.map(b => {
                const isUnlocked = b.current >= b.target;
                const progressPct = Math.min(100, Math.round((b.current / b.target) * 100));

                return (
                  <div key={b.id} className="glass-card p-5 rounded-xl border flex flex-col justify-between relative overflow-hidden"
                    style={{ borderColor: isUnlocked ? b.color + '30' : 'var(--border-primary)' }}>
                    
                    {/* Glowing halo in corner if unlocked */}
                    {isUnlocked && (
                      <div className="absolute -top-10 -right-10 w-24 h-24 rounded-full blur-2xl"
                        style={{ background: b.bgGlow }} />
                    )}

                    <div className="flex items-start gap-4">
                      {/* Badge Icon Display */}
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                        style={{
                          background: isUnlocked ? b.bgGlow : 'var(--bg-input)',
                          border: `2px solid ${isUnlocked ? b.color : 'var(--border-primary)'}`,
                          boxShadow: isUnlocked ? `0 0 15px ${b.bgGlow}` : 'none'
                        }}>
                        {b.id === 'scout' ? (
                          <span className="text-2xl">🌱</span>
                        ) : b.id === 'ranger' ? (
                          <span className="text-2xl">🏹</span>
                        ) : b.id === 'sage' ? (
                          <span className="text-2xl">🔮</span>
                        ) : (
                          <span className="text-2xl">🏆</span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <h4 className="text-sm font-bold flex items-center gap-1.5"
                          style={{ color: isUnlocked ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                          {b.title}
                          {isUnlocked && (
                            <CheckCircle2 size={13} style={{ color: b.color }} />
                          )}
                        </h4>
                        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                          {b.desc}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 space-y-2">
                      <div className="flex justify-between text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                        <span>Progress</span>
                        <span>{b.current} / {b.target}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full" style={{ background: 'var(--bg-input)' }}>
                        <div className="h-1.5 rounded-full progress-fill"
                          style={{
                            width: `${progressPct}%`,
                            background: isUnlocked ? b.color : 'var(--accent-primary)'
                          }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Habit Heatmap contribution board (like Git contribution grid) */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <Calendar size={18} style={{ color: 'var(--accent-primary)' }} />
                Real-Time Task Completion Grid
              </h2>
              <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Your actual productivity history
              </span>
            </div>

            {/* Grid display matching the user's visual reference */}
            <div className="space-y-4 overflow-x-auto pt-2 pb-2">
              <div className="min-w-[500px]">
                {/* Months labels */}
                <div className="flex justify-between text-[10px] font-bold pl-8 mb-2" style={{ color: 'var(--text-muted)' }}>
                  {months.map(m => (
                    <span key={m} className="w-[8%] text-center">{m}</span>
                  ))}
                </div>

                <div className="flex">
                  {/* Days labels */}
                  <div className="flex flex-col justify-between text-[9px] font-bold pr-3 h-[126px]" style={{ color: 'var(--text-muted)' }}>
                    <span>Mon</span>
                    <span>Wed</span>
                    <span>Fri</span>
                    <span>Sun</span>
                  </div>

                  {/* Heatmap Blocks */}
                  <div className="flex-1 flex flex-col gap-[3px]">
                    {heatmapGrid.map((row, rowIdx) => (
                      <div key={rowIdx} className="flex gap-[3px]">
                        {row.map((cell, cellIdx) => {
                          let bg = 'var(--bg-input)';
                          let border = 'var(--border-primary)';
                          let glow = 'none';

                          if (cell.count > 0) {
                            border = 'transparent';
                            if (cell.count >= 3) {
                              bg = '#22c55e'; // Dense green
                              glow = '0 0 6px rgba(34, 197, 148, 0.4)';
                            } else if (cell.count === 2) {
                              bg = '#4ade80';
                            } else {
                              bg = '#86efac'; // Light green
                            }
                          }

                          return (
                            <div
                              key={cellIdx}
                              className="w-4.5 h-4.5 sm:w-[17px] sm:h-[17px] rounded-[3px] border transition-all cursor-pointer group relative"
                              style={{
                                background: bg,
                                borderColor: border,
                                boxShadow: glow
                              }}
                            >
                              {/* Hover Tooltip */}
                              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 transition-transform bg-slate-900 border border-white/10 text-[9px] px-2 py-0.5 rounded font-bold text-white z-10 whitespace-nowrap">
                                {cell.date}: {cell.count} tasks complete
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 text-[9px] font-bold" style={{ color: 'var(--text-muted)' }}>
              <span>Less</span>
              <div className="w-3.5 h-3.5 rounded bg-[var(--bg-input)] border border-[var(--border-primary)]" />
              <div className="w-3.5 h-3.5 rounded bg-[#86efac]" />
              <div className="w-3.5 h-3.5 rounded bg-[#4ade80]" />
              <div className="w-3.5 h-3.5 rounded bg-[#22c55e]" />
              <span>More</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LEADERS & TIP CARDS */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles size={18} style={{ color: 'var(--accent-primary)' }} className="animate-pulse-glow" />
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Gamification Rules</h3>
            </div>
            
            <ul className="space-y-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <li className="flex items-start gap-2 leading-relaxed">
                <Star size={14} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                <span>Completing tasks grants <strong>15 XP</strong>, check-offs grant <strong>25 XP</strong>.</span>
              </li>
              <li className="flex items-start gap-2 leading-relaxed">
                <Star size={14} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                <span>Completing daily habits rewards <strong>5 XP</strong> and increases streak multipliers.</span>
              </li>
              <li className="flex items-start gap-2 leading-relaxed">
                <Star size={14} className="text-yellow-400 mt-0.5 flex-shrink-0" />
                <span>Unlocking badges automatically boosts your XP profile to advance your productivity class level.</span>
              </li>
            </ul>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4 text-center">
            <Flame size={40} style={{ color: '#f97316' }} className="mx-auto animate-float" />
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Don't Lose Your Streak!</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Completing daily goals keeps your momentum high. Studies show that maintaining a streak for 15+ days solidifies a routine into a subconscious habit.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
