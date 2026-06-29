import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, BarChart3, MessageSquare, LogOut, Sun, Moon, Command, Zap, Flame } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Sidebar({ onLogout }) {
  const { theme, toggleTheme } = useTheme();

  const xp = parseInt(localStorage.getItem('protask_xp') || '0');
  const level = Math.floor(xp / 100) + 1;
  const xpInLevel = xp % 100;

  const links = [
    { to: '/', icon: Home, label: 'Dashboard' },
    { to: '/journey', icon: Flame, label: 'Streak Journey' },
    { to: '/ai-assistant', icon: MessageSquare, label: 'AI Assistant' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  ];

  return (
    <aside
      className="w-[72px] hover:w-56 group/sidebar flex flex-col h-full relative z-10 transition-all duration-300 overflow-hidden flex-shrink-0"
      style={{ background: 'var(--bg-secondary)', borderRight: '1px solid var(--border-primary)' }}
    >
      {/* Logo */}
      <div className="p-4 flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'var(--accent-glow)' }}>
          <Zap size={20} style={{ color: 'var(--accent-primary)' }} />
        </div>
        <div className="opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
          <h2 className="text-sm font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>ProTask</h2>
          <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--accent-primary)' }}>AI Engine</p>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 space-y-1">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'font-bold'
                  : ''
              }`
            }
            style={({ isActive }) => ({
              background: isActive ? 'var(--accent-glow)' : 'transparent',
              color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
              boxShadow: isActive ? '0 0 20px var(--accent-glow)' : 'none',
            })}
          >
            <link.icon size={20} className="flex-shrink-0" />
            <span className="text-sm font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity duration-200 whitespace-nowrap">
              {link.label}
            </span>
          </NavLink>
        ))}

        {/* Keyboard shortcut hint */}
        <div className="px-3 py-2 mt-4 opacity-0 group-hover/sidebar:opacity-100 transition-opacity">
          <div className="flex items-center gap-2 text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
            <Command size={12} />
            <span>Ctrl+K Quick Launch</span>
          </div>
        </div>
      </nav>

      {/* XP Bar */}
      <div className="px-3 mb-2 opacity-0 group-hover/sidebar:opacity-100 transition-opacity">
        <div className="glass-card-static rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Level {level}</span>
            <span className="text-[9px] font-bold" style={{ color: 'var(--accent-primary)' }}>{xpInLevel}/100 XP</span>
          </div>
          <div className="w-full h-1.5 rounded-full" style={{ background: 'var(--bg-input)' }}>
            <div className="h-1.5 rounded-full progress-fill" style={{ width: `${xpInLevel}%`, background: 'var(--accent-primary)' }}></div>
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="p-3 space-y-1 border-t" style={{ borderColor: 'var(--border-primary)' }}>
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          {theme === 'dark' ? <Sun size={20} className="flex-shrink-0" /> : <Moon size={20} className="flex-shrink-0" />}
          <span className="text-sm font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity whitespace-nowrap">
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </span>
        </button>

        {/* Logout */}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.color = '#ef4444'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
        >
          <LogOut size={20} className="flex-shrink-0" />
          <span className="text-sm font-medium opacity-0 group-hover/sidebar:opacity-100 transition-opacity whitespace-nowrap">
            Sign Out
          </span>
        </button>
      </div>
    </aside>
  );
}
