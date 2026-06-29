// ============================================================================
// AI PRODUCTIVITY COMPANION - REACT FRONTEND
// ============================================================================

// FILE: package.json
{
  "name": "productivity-companion",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-query": "^3.39.3",
    "axios": "^1.6.0",
    "date-fns": "^2.30.0",
    "tailwindcss": "^3.3.0",
    "lucide-react": "^0.263.0",
    "react-router-dom": "^6.14.0"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build"
  }
}

// ============================================================================
// FILE: src/App.jsx
// Main application component

import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import TaskDetail from './pages/TaskDetail';
import Analytics from './pages/Analytics';
import AIAssistant from './pages/AIAssistant';
import Sidebar from './components/Sidebar';

const queryClient = new QueryClient();

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="flex h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
          {isLoggedIn && <Sidebar />}
          <main className="flex-1 overflow-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tasks/:id" element={<TaskDetail />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/ai-assistant" element={<AIAssistant />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;

// ============================================================================
// FILE: src/pages/Dashboard.jsx
// Main dashboard with prioritized task list

import React, { useState } from 'react';
import { useQuery, useMutation } from 'react-query';
import axios from 'axios';
import { Plus, Zap, AlertCircle, CheckCircle } from 'lucide-react';
import TaskInput from '../components/TaskInput';
import TaskCard from '../components/TaskCard';
import AtRiskBanner from '../components/AtRiskBanner';

export default function Dashboard() {
  const token = localStorage.getItem('token');
  const [showNewTask, setShowNewTask] = useState(false);

  const { data: tasks = [], isLoading, refetch } = useQuery('tasks', async () => {
    const { data } = await axios.get('/api/tasks', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return data;
  });

  const { data: atRiskTasks = [] } = useQuery('atRiskTasks', async () => {
    const { data } = await axios.get('/api/analytics/at-risk-tasks', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return data;
  });

  const createTaskMutation = useMutation(
    async (taskData) => {
      const { data } = await axios.post('/api/tasks', taskData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return data;
    },
    {
      onSuccess: () => {
        refetch();
        setShowNewTask(false);
      }
    }
  );

  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">
          Your Productivity Dashboard
        </h1>
        <p className="text-lg text-gray-600">
          AI-powered task management for maximum focus
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Tasks</p>
              <p className="text-3xl font-bold text-blue-600">{tasks.length}</p>
            </div>
            <Zap className="text-blue-400" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Completion Rate</p>
              <p className="text-3xl font-bold text-green-600">{completionRate}%</p>
            </div>
            <CheckCircle className="text-green-400" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">At Risk</p>
              <p className="text-3xl font-bold text-red-600">{atRiskTasks.length}</p>
            </div>
            <AlertCircle className="text-red-400" size={32} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">This Week</p>
              <p className="text-3xl font-bold text-purple-600">
                {tasks.filter(t => {
                  const deadline = new Date(t.deadline);
                  const weekFromNow = new Date();
                  weekFromNow.setDate(weekFromNow.getDate() + 7);
                  return deadline <= weekFromNow && t.status !== 'completed';
                }).length}
              </p>
            </div>
            <Zap className="text-purple-400" size={32} />
          </div>
        </div>
      </div>

      {/* At-Risk Alert */}
      {atRiskTasks.length > 0 && <AtRiskBanner tasks={atRiskTasks} />}

      {/* New Task Input */}
      {showNewTask && (
        <div className="mb-8">
          <TaskInput onSubmit={createTaskMutation.mutate} />
        </div>
      )}

      {!showNewTask && (
        <button
          onClick={() => setShowNewTask(true)}
          className="mb-8 inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          <Plus size={20} className="mr-2" />
          New Task
        </button>
      )}

      {/* Task List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin">
              <Zap className="text-blue-600" size={40} />
            </div>
            <p className="mt-4 text-gray-600">Loading tasks...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Zap className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600">No tasks yet. Create your first one!</p>
          </div>
        ) : (
          <>
            {/* Priority sections */}
            {['HIGH', 'MEDIUM', 'LOW'].map(priority => (
              <div key={priority}>
                <h2 className="text-lg font-semibold text-gray-700 mb-3 mt-8 first:mt-0">
                  {priority} PRIORITY
                </h2>
                <div className="space-y-3">
                  {tasks
                    .filter(t => {
                      if (priority === 'HIGH') return t.calculatedPriority >= 7;
                      if (priority === 'MEDIUM') return t.calculatedPriority >= 4 && t.calculatedPriority < 7;
                      return t.calculatedPriority < 4;
                    })
                    .map(task => (
                      <TaskCard key={task.id} task={task} onUpdate={refetch} />
                    ))}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// FILE: src/components/TaskCard.jsx
// Individual task component with priority visualization

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, AlertCircle, CheckCircle, ChevronRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import axios from 'axios';
import { useMutation } from 'react-query';

export default function TaskCard({ task, onUpdate }) {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const updateMutation = useMutation(
    async (updatedTask) => {
      await axios.put(`/api/tasks/${task.id}`, updatedTask, {
        headers: { Authorization: `Bearer ${token}` }
      });
    },
    { onSuccess: onUpdate }
  );

  const handleComplete = () => {
    updateMutation.mutate({ status: 'completed' });
  };

  const isOverdue = task.deadline && new Date(task.deadline) < new Date();
  const daysUntil = task.deadline 
    ? Math.ceil((new Date(task.deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  const priorityColor = {
    9: 'border-l-4 border-red-500 bg-red-50',
    8: 'border-l-4 border-orange-500 bg-orange-50',
    7: 'border-l-4 border-yellow-500 bg-yellow-50',
    6: 'border-l-4 border-blue-500 bg-blue-50',
    5: 'border-l-4 border-purple-500 bg-purple-50',
  };

  return (
    <div
      className={`bg-white rounded-lg shadow p-6 hover:shadow-lg transition cursor-pointer ${
        priorityColor[Math.round(task.calculatedPriority)] || 'border-l-4 border-gray-300'
      }`}
      onClick={() => navigate(`/tasks/${task.id}`)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold text-gray-900">{task.title}</h3>
            {isOverdue && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                <AlertCircle size={12} className="mr-1" />
                OVERDUE
              </span>
            )}
          </div>

          {task.description && (
            <p className="text-gray-600 text-sm mb-3">{task.description}</p>
          )}

          <div className="flex items-center gap-4 text-sm text-gray-600">
            {task.deadline && (
              <div className="flex items-center gap-1">
                <Clock size={16} />
                <span>
                  {isOverdue ? 'Overdue' : `${daysUntil} days`}
                  {' • ' + formatDistanceToNow(new Date(task.deadline), { addSuffix: true })}
                </span>
              </div>
            )}
            {task.estimated_hours && (
              <span>~{task.estimated_hours}h</span>
            )}
            <span className="text-xs bg-gray-100 px-2 py-1 rounded">
              {task.category}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 ml-4">
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-900">
              {Math.round(task.calculatedPriority)}
            </div>
            <div className="text-xs text-gray-600">Priority</div>
          </div>
          {task.status === 'completed' ? (
            <CheckCircle className="text-green-500" size={24} />
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleComplete();
              }}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <CheckCircle className="text-gray-400 hover:text-green-500" size={24} />
            </button>
          )}
          <ChevronRight className="text-gray-400" size={20} />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// FILE: src/components/TaskInput.jsx
// Natural language task input with AI parsing

import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function TaskInput({ onSubmit }) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    setIsLoading(true);
    try {
      await onSubmit({ input: input.trim() });
      setInput('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
      <div className="flex gap-3">
        <div className="flex-1">
          <div className="relative">
            <Sparkles className="absolute left-3 top-3 text-blue-500" size={20} />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your task naturally... 'Finish report by Friday' or 'Learn React in 2 weeks'"
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">
            💡 AI will automatically extract deadline, priority, and suggest subtasks
          </p>
        </div>
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition font-medium"
        >
          {isLoading ? 'Adding...' : 'Add Task'}
        </button>
      </div>
    </form>
  );
}

// ============================================================================
// FILE: src/components/AtRiskBanner.jsx
// Alert for at-risk tasks

import React from 'react';
import { AlertTriangle, Zap } from 'lucide-react';

export default function AtRiskBanner({ tasks }) {
  const criticalTasks = tasks.filter(t => t.riskLevel === 'critical' || t.riskLevel === 'overdue');

  if (criticalTasks.length === 0) return null;

  return (
    <div className="mb-8 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-lg p-6">
      <div className="flex items-start gap-4">
        <AlertTriangle className="text-red-600 flex-shrink-0 mt-1" size={24} />
        <div className="flex-1">
          <h3 className="font-semibold text-red-900 mb-2">
            🚨 {criticalTasks.length} Task(s) Need Immediate Attention
          </h3>
          <div className="space-y-1">
            {criticalTasks.map(task => (
              <p key={task.id} className="text-sm text-red-700">
                <strong>{task.title}</strong>
                {task.riskLevel === 'overdue' ? ' - OVERDUE' : ` - Due in ${task.daysRemaining.toFixed(1)} days`}
              </p>
            ))}
          </div>
          <button className="mt-3 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition text-sm font-medium">
            Get Help with These →
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// FILE: src/pages/AIAssistant.jsx
// Conversational AI for task planning

import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles } from 'lucide-react';
import axios from 'axios';

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const token = localStorage.getItem('token');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const { data } = await axios.post(
        '/api/ai/chat',
        {
          message: userMessage,
          conversationHistory: messages
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessages(prev => [...prev, { role: 'assistant', content: data.message }]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* Header */}
      <div className="bg-white border-b p-6">
        <div className="flex items-center gap-3 max-w-7xl mx-auto">
          <Sparkles className="text-blue-600" size={28} />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">AI Productivity Assistant</h1>
            <p className="text-gray-600">Ask for help with planning, prioritizing, or executing tasks</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-auto p-6 max-w-4xl mx-auto w-full">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <Sparkles className="mx-auto text-blue-400 mb-4" size={48} />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Hello! I'm your AI Productivity Partner
              </h2>
              <p className="text-gray-600 mb-8">
                Tell me about your tasks, goals, or challenges. I can help you:
              </p>
              <ul className="text-left space-y-2 text-gray-600">
                <li>✓ Break down complex projects</li>
                <li>✓ Create optimal schedules</li>
                <li>✓ Identify task dependencies</li>
                <li>✓ Find focus time in your calendar</li>
                <li>✓ Build sustainable habits</li>
              </ul>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`mb-4 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-lg px-6 py-3 rounded-lg ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-900 border border-gray-200'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 px-6 py-3 rounded-lg">
              <div className="flex gap-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t p-6">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything about your tasks..."
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition flex items-center gap-2"
          >
            <Send size={20} />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// FILE: src/components/Sidebar.jsx
// Navigation sidebar

import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, BarChart3, MessageSquare, LogOut } from 'lucide-react';

export default function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 p-6">
      <div className="mb-12">
        <h2 className="text-2xl font-bold text-blue-600">⚡ ProTask</h2>
        <p className="text-xs text-gray-600 mt-1">AI Productivity Companion</p>
      </div>

      <nav className="space-y-2">
        <NavLink
          to="/"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              isActive
                ? 'bg-blue-100 text-blue-700 font-semibold'
                : 'text-gray-700 hover:bg-gray-100'
            }`
          }
        >
          <Home size={20} />
          Dashboard
        </NavLink>

        <NavLink
          to="/ai-assistant"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              isActive
                ? 'bg-blue-100 text-blue-700 font-semibold'
                : 'text-gray-700 hover:bg-gray-100'
            }`
          }
        >
          <MessageSquare size={20} />
          AI Assistant
        </NavLink>

        <NavLink
          to="/analytics"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              isActive
                ? 'bg-blue-100 text-blue-700 font-semibold'
                : 'text-gray-700 hover:bg-gray-100'
            }`
          }
        >
          <BarChart3 size={20} />
          Analytics
        </NavLink>
      </nav>

      <button
        onClick={() => {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }}
        className="w-full mt-8 flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-red-50 rounded-lg transition"
      >
        <LogOut size={20} />
        Sign Out
      </button>
    </aside>
  );
}