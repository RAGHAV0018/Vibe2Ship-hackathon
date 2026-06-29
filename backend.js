// ============================================================================
// AI PRODUCTIVITY COMPANION - BACKEND
// ============================================================================

// FILE: server.js
// Main Express server with all core functionality

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { Pool } = require('pg');
const Anthropic = require('@anthropic-ai/sdk');
const jwt = require('jsonwebtoken');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Initialize Claude API
const client = new Anthropic();

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Authentication middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ============================================================================
// DATABASE INITIALIZATION
// ============================================================================

async function initializeDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        preferences JSONB DEFAULT '{}'
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        title VARCHAR(255) NOT NULL,
        description TEXT,
        deadline TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) DEFAULT 'pending',
        priority INTEGER DEFAULT 5,
        estimated_hours DECIMAL(5,2),
        category VARCHAR(100),
        dependencies JSONB DEFAULT '[]',
        metadata JSONB DEFAULT '{}'
      );

      CREATE TABLE IF NOT EXISTS task_breakdowns (
        id SERIAL PRIMARY KEY,
        task_id INTEGER REFERENCES tasks(id),
        subtask_title VARCHAR(255),
        order_index INTEGER,
        estimated_hours DECIMAL(5,2),
        completed BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id SERIAL PRIMARY KEY,
        task_id INTEGER REFERENCES tasks(id),
        user_id INTEGER REFERENCES users(id),
        reminder_time TIMESTAMP,
        sent BOOLEAN DEFAULT false,
        type VARCHAR(50)
      );

      CREATE TABLE IF NOT EXISTS ai_conversations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        task_id INTEGER REFERENCES tasks(id),
        messages JSONB DEFAULT '[]',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        context JSONB
      );

      CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_deadline ON tasks(deadline);
      CREATE INDEX IF NOT EXISTS idx_reminders_task_id ON reminders(task_id);
      CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON ai_conversations(user_id);
    `);
    console.log('Database initialized successfully');
  } finally {
    client.release();
  }
}

// ============================================================================
// TASK PARSER - Extract structured data from natural language
// ============================================================================

async function parseTaskFromNaturalLanguage(input, userId) {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1000,
    messages: [
      {
        role: 'user',
        content: `Parse this task input and extract structured data. Return ONLY valid JSON.
        
Input: "${input}"

Return this JSON structure:
{
  "title": "clear task title",
  "description": "detailed description if any",
  "deadline": "ISO 8601 date if mentioned, null if none",
  "estimated_hours": number or null,
  "category": "work|personal|health|finance|learning|other",
  "priority": 1-10 based on urgency,
  "suggested_subtasks": ["step 1", "step 2", ...]
}

Be precise about dates. Today is ${new Date().toISOString().split('T')[0]}.`
      }
    ]
  });

  try {
    return JSON.parse(response.content[0].text);
  } catch {
    return {
      title: input,
      description: '',
      deadline: null,
      estimated_hours: null,
      category: 'other',
      priority: 5,
      suggested_subtasks: []
    };
  }
}

// ============================================================================
// PRIORITY ENGINE - Intelligent task prioritization
// ============================================================================

async function calculateTaskPriority(task, userTasks) {
  const now = new Date();
  const daysUntilDeadline = task.deadline 
    ? (new Date(task.deadline) - now) / (1000 * 60 * 60 * 24)
    : 999;

  // Eisenhower Matrix scoring
  const isUrgent = daysUntilDeadline < 3;
  const isImportant = task.priority >= 7;
  
  let urgencyScore = 0;
  let impactScore = 0;

  // Urgency calculation
  if (daysUntilDeadline <= 1) urgencyScore = 10;
  else if (daysUntilDeadline <= 3) urgencyScore = 8;
  else if (daysUntilDeadline <= 7) urgencyScore = 6;
  else if (daysUntilDeadline <= 14) urgencyScore = 4;
  else urgencyScore = 2;

  // Impact calculation (based on user-set priority and estimated effort)
  impactScore = task.priority;

  // Dependency bonus - tasks others depend on
  const dependencyCount = userTasks.filter(t => 
    t.dependencies && t.dependencies.includes(task.id)
  ).length;
  const dependencyBonus = Math.min(dependencyCount * 2, 5);

  // Final score (weighted)
  const finalScore = (urgencyScore * 0.4) + (impactScore * 0.4) + (dependencyBonus * 0.2);
  
  return Math.min(Math.round(finalScore), 10);
}

// ============================================================================
// SCHEDULE OPTIMIZER - Find best time to work on tasks
// ============================================================================

async function optimizeSchedule(userId, tasks) {
  // Simulate getting user's calendar (integrate Google Calendar in production)
  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    messages: [
      {
        role: 'user',
        content: `You are a productivity expert. Analyze these tasks and create an optimal schedule.

Tasks to schedule:
${tasks.map(t => `- ${t.title} (${t.estimated_hours || 1} hours, deadline: ${t.deadline || 'no deadline'})`).join('\n')}

Today's date: ${new Date().toISOString().split('T')[0]}

Provide a schedule that:
1. Prioritizes deadline-critical tasks
2. Breaks large tasks into focused work sessions (25-90 min blocks)
3. Includes breaks
4. Considers task dependencies
5. Is realistic and motivating

Return JSON:
{
  "schedule": [
    {
      "task_id": number,
      "date": "YYYY-MM-DD",
      "start_time": "HH:MM",
      "duration_minutes": number,
      "notes": "why this timing"
    }
  ],
  "reasoning": "overall strategy"
}`
      }
    ]
  });

  try {
    return JSON.parse(response.content[0].text);
  } catch {
    return { schedule: [], reasoning: 'Unable to parse schedule' };
  }
}

// ============================================================================
// PREDICTIVE ANALYTICS - Detect at-risk tasks
// ============================================================================

async function identifyAtRiskTasks(userId) {
  const result = await pool.query(
    `SELECT * FROM tasks 
     WHERE user_id = $1 AND status != 'completed'
     ORDER BY deadline ASC`,
    [userId]
  );

  const tasks = result.rows;
  const now = new Date();
  const atRiskTasks = [];

  for (const task of tasks) {
    if (!task.deadline) continue;

    const daysRemaining = (new Date(task.deadline) - now) / (1000 * 60 * 60 * 24);
    const hoursEstimated = task.estimated_hours || 2;

    // Risk calculation
    if (daysRemaining < 0) {
      task.riskLevel = 'overdue';
      task.riskScore = 10;
    } else if (daysRemaining < hoursEstimated / 8) {
      task.riskLevel = 'critical';
      task.riskScore = 9;
    } else if (daysRemaining < (hoursEstimated / 8) * 3) {
      task.riskLevel = 'high';
      task.riskScore = 7;
    } else if (daysRemaining < (hoursEstimated / 8) * 7) {
      task.riskLevel = 'medium';
      task.riskScore = 4;
    } else {
      continue;
    }

    task.daysRemaining = daysRemaining;
    atRiskTasks.push(task);
  }

  return atRiskTasks.sort((a, b) => b.riskScore - a.riskScore);
}

// ============================================================================
// API ENDPOINTS
// ============================================================================

// 1. CREATE TASK (with AI parsing)
app.post('/api/tasks', authMiddleware, async (req, res) => {
  try {
    const { input, title, description, deadline, priority } = req.body;

    let taskData = { title, description, deadline, priority };

    // If natural language input provided, parse it
    if (input && !title) {
      taskData = await parseTaskFromNaturalLanguage(input, req.userId);
    }

    const result = await pool.query(
      `INSERT INTO tasks (user_id, title, description, deadline, priority, estimated_hours, category)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        req.userId,
        taskData.title,
        taskData.description,
        taskData.deadline,
        taskData.priority,
        taskData.estimated_hours,
        taskData.category
      ]
    );

    const task = result.rows[0];

    // Create subtasks from AI suggestions
    if (taskData.suggested_subtasks && taskData.suggested_subtasks.length > 0) {
      for (let i = 0; i < taskData.suggested_subtasks.length; i++) {
        await pool.query(
          `INSERT INTO task_breakdowns (task_id, subtask_title, order_index)
           VALUES ($1, $2, $3)`,
          [task.id, taskData.suggested_subtasks[i], i + 1]
        );
      }
    }

    res.json({ success: true, task, subtasks: taskData.suggested_subtasks });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// 2. GET ALL TASKS (prioritized)
app.get('/api/tasks', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tasks WHERE user_id = $1 ORDER BY deadline ASC`,
      [req.userId]
    );

    const tasks = result.rows;

    // Calculate priority for each task
    for (const task of tasks) {
      task.calculatedPriority = await calculateTaskPriority(task, tasks);
    }

    // Sort by calculated priority
    tasks.sort((a, b) => b.calculatedPriority - a.calculatedPriority);

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. GET TASK DETAILS
app.get('/api/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const taskResult = await pool.query(
      `SELECT * FROM tasks WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.userId]
    );

    if (taskResult.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = taskResult.rows[0];

    // Get subtasks
    const subtasksResult = await pool.query(
      `SELECT * FROM task_breakdowns WHERE task_id = $1 ORDER BY order_index`,
      [req.params.id]
    );

    res.json({
      ...task,
      subtasks: subtasksResult.rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. UPDATE TASK
app.put('/api/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const { title, description, deadline, priority, status, estimated_hours } = req.body;

    const result = await pool.query(
      `UPDATE tasks 
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           deadline = COALESCE($3, deadline),
           priority = COALESCE($4, priority),
           status = COALESCE($5, status),
           estimated_hours = COALESCE($6, estimated_hours),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [title, description, deadline, priority, status, estimated_hours, req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. DELETE TASK
app.delete('/api/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 6. GET AT-RISK TASKS
app.get('/api/analytics/at-risk-tasks', authMiddleware, async (req, res) => {
  try {
    const atRiskTasks = await identifyAtRiskTasks(req.userId);
    res.json(atRiskTasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 7. GET OPTIMIZED SCHEDULE
app.post('/api/scheduling/optimize', authMiddleware, async (req, res) => {
  try {
    const tasksResult = await pool.query(
      `SELECT * FROM tasks 
       WHERE user_id = $1 AND status != 'completed'
       ORDER BY deadline ASC`,
      [req.userId]
    );

    const schedule = await optimizeSchedule(req.userId, tasksResult.rows);
    res.json(schedule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 8. AI CHAT ASSISTANT
app.post('/api/ai/chat', authMiddleware, async (req, res) => {
  try {
    const { message, taskId, conversationHistory } = req.body;

    // Get user's current tasks for context
    const tasksResult = await pool.query(
      `SELECT * FROM tasks WHERE user_id = $1`,
      [req.userId]
    );

    const userContext = `
User's current tasks:
${tasksResult.rows.map(t => `- ${t.title} (deadline: ${t.deadline || 'none'})`).join('\n')}

Today: ${new Date().toISOString().split('T')[0]}
    `;

    const messages = [
      ...conversationHistory,
      {
        role: 'user',
        content: `${userContext}\n\nUser message: ${message}`
      }
    ];

    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1500,
      system: `You are a productivity assistant helping users plan and prioritize their tasks. 
You should:
1. Ask clarifying questions when needed
2. Suggest task breakdowns
3. Recommend optimal scheduling
4. Help identify dependencies
5. Provide motivational support
6. Be specific and actionable`,
      messages
    });

    const aiMessage = response.content[0].text;

    // Save conversation
    await pool.query(
      `INSERT INTO ai_conversations (user_id, task_id, messages)
       VALUES ($1, $2, $3)`,
      [
        req.userId,
        taskId,
        JSON.stringify([
          ...conversationHistory,
          { role: 'user', content: message },
          { role: 'assistant', content: aiMessage }
        ])
      ]
    );

    res.json({ message: aiMessage });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// 9. GENERATE SMART REMINDERS
app.post('/api/reminders/generate', authMiddleware, async (req, res) => {
  try {
    const atRiskTasks = await identifyAtRiskTasks(req.userId);

    const reminders = [];

    for (const task of atRiskTasks) {
      let reminderTime;

      if (task.riskLevel === 'overdue') {
        reminderTime = new Date(); // Immediate
      } else if (task.riskLevel === 'critical') {
        reminderTime = new Date();
        reminderTime.setHours(reminderTime.getHours() + 1);
      } else {
        reminderTime = new Date(task.deadline);
        reminderTime.setDate(reminderTime.getDate() - Math.ceil(task.daysRemaining * 0.5));
      }

      const existingReminder = await pool.query(
        `SELECT id FROM reminders WHERE task_id = $1 AND type = $2`,
        [task.id, task.riskLevel]
      );

      if (existingReminder.rows.length === 0) {
        const result = await pool.query(
          `INSERT INTO reminders (task_id, user_id, reminder_time, type)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [task.id, req.userId, reminderTime, task.riskLevel]
        );
        reminders.push(result.rows[0]);
      }
    }

    res.json({ reminders, message: `Generated ${reminders.length} smart reminders` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// SERVER STARTUP
// ============================================================================

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`🚀 Productivity Companion API running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

module.exports = app;