const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { sendVerificationEmail, generateOTP } = require('./src/services/emailService');

// Load env variables
dotenv.config();

// Custom imports
const { Pool } = require('./db');
const { callGemini } = require('./ai/gemini');
const { AdaptivePriorityEngine } = require('./ai/priority-engine');
const { RiskPredictor } = require('./ai/risk-predictor');
const { optimizeSchedule } = require('./ai/scheduler');
const { ReminderStrategy } = require('./ai/reminder-strategy');
const { LearningEngine } = require('./analytics/learning-engine');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Pool
const pool = new Pool();

// Initialize modules
const priorityEngine = new AdaptivePriorityEngine(pool);
const riskPredictor = new RiskPredictor();
const reminderStrategy = new ReminderStrategy();
const learningEngine = new LearningEngine(pool);

// Request Logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============================================================================
// MIDDLEWARE
// ============================================================================
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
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
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name TEXT,
      age INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      preferences TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      title VARCHAR(255) NOT NULL,
      description TEXT,
      deadline TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP,
      status VARCHAR(50) DEFAULT 'pending',
      priority INTEGER DEFAULT 5,
      estimated_hours DECIMAL(5,2),
      actual_hours DECIMAL(5,2),
      category VARCHAR(100),
      dependencies TEXT DEFAULT '[]',
      metadata TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS task_breakdowns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      subtask_title VARCHAR(255),
      order_index INTEGER,
      estimated_hours DECIMAL(5,2),
      completed INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id),
      reminder_time TIMESTAMP,
      sent INTEGER DEFAULT 0,
      type VARCHAR(50)
    );

    CREATE TABLE IF NOT EXISTS ai_conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      messages TEXT DEFAULT '[]',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      context TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      title VARCHAR(255) NOT NULL,
      completed INTEGER DEFAULT 0,
      streak INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS journal_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      text TEXT NOT NULL,
      sentiment VARCHAR(50),
      vibe_advice TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS pending_verifications (
      email VARCHAR(255) PRIMARY KEY,
      code VARCHAR(10) NOT NULL,
      name TEXT,
      age INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_deadline ON tasks(deadline);
    CREATE INDEX IF NOT EXISTS idx_reminders_task_id ON reminders(task_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON ai_conversations(user_id);
    CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
    CREATE INDEX IF NOT EXISTS idx_journal_user_id ON journal_entries(user_id);
  `);

  // Run migrations to add name/age if the table already existed from a previous run
  try {
    await pool.query("ALTER TABLE users ADD COLUMN name TEXT;");
  } catch (e) {
    // Column already exists
  }
  try {
    await pool.query("ALTER TABLE users ADD COLUMN age INTEGER;");
  } catch (e) {
    // Column already exists
  }

  console.log('Database initialized successfully (SQLite)');
}

// ============================================================================
// TASK PARSER
// ============================================================================
async function parseTaskFromNaturalLanguage(input) {
  const prompt = `Parse this task input and extract structured data. Return ONLY valid JSON.
        
Input: "${input}"

Return this JSON structure:
{
  "title": "clear task title",
  "description": "detailed description if any",
  "deadline": "ISO 8601 date (YYYY-MM-DDTHH:mm:ss.sssZ) if mentioned, null if none",
  "estimated_hours": number or null,
  "category": "work|personal|health|finance|learning|other",
  "priority": 1-10 based on urgency,
  "suggested_subtasks": ["step 1", "step 2", ...]
}

Be precise about dates. Today is ${new Date().toISOString().split('T')[0]}.`;

  try {
    return await callGemini(null, prompt, true);
  } catch (err) {
    console.error('Failed to parse task with Gemini, using fallback:', err.message);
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
// ROUTES
// ============================================================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', database: 'sqlite' });
});

// AUTH REGISTRATION
app.post('/api/auth/send-code', async (req, res) => {
  try {
    const { email, name, age } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    // Check if user already exists
    const checkUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Generate random 6-digit code
    const code = generateOTP();

    // Cache the code in SQLite pending_verifications
    await pool.query(
      `INSERT INTO pending_verifications (email, code, name, age)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT(email) DO UPDATE SET code = $2, name = $3, age = $4, created_at = CURRENT_TIMESTAMP`,
      [email, code, name || 'User', parseInt(age) || 25]
    );

    const emailResult = await sendVerificationEmail(email, name, code);

    res.json({
      success: true,
      message: emailResult.localPreviewCode ? 'Verification code logged in backend console.' : `Verification code sent via ${emailResult.method}.`,
      localPreviewCode: emailResult.localPreviewCode
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, code } = req.body;
    if (!email || !password || !code) {
      return res.status(400).json({ error: 'Email, password, and code are required' });
    }

    // Verify verification code
    const checkVerify = await pool.query('SELECT * FROM pending_verifications WHERE email = $1', [email]);
    if (checkVerify.rows.length === 0) {
      return res.status(400).json({ error: 'Verification code not found. Please request a new one.' });
    }

    const verificationRecord = checkVerify.rows[0];
    if (verificationRecord.code !== code.trim()) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Create user
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, name, age) VALUES ($1, $2, $3, $4) RETURNING id',
      [email, hashedPassword, verificationRecord.name || 'User', verificationRecord.age || 25]
    );
    const userId = result.rows[0].id;

    // Delete verification record
    await pool.query('DELETE FROM pending_verifications WHERE email = $1', [email]);

    // Add age-based habits defaults (without completed status!)
    let defaultHabits = [];
    const parsedAge = verificationRecord.age || 25;
    if (parsedAge < 18) {
      defaultHabits = ['Drink 3L Water', 'Study Focus Block', 'No Screen 1h Before Bed'];
    } else if (parsedAge <= 50) {
      defaultHabits = ['Deep Work Session', 'Stay Hydrated', 'Exercise 30 Mins'];
    } else {
      defaultHabits = ['Morning Walk', 'Light Stretching', 'Read 30 Mins'];
    }

    for (const habitTitle of defaultHabits) {
      await pool.query('INSERT INTO habits (user_id, title, completed) VALUES ($1, $2, 0)', [userId, habitTitle]);
    }

    res.status(201).json({ userId, message: 'User registered successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// AUTH LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'dev_secret',
      { expiresIn: '7d' }
    );
    res.json({ token, email: user.email, name: user.name || 'User', age: user.age || 25 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET USER INFO
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT id, email, name, age, preferences FROM users WHERE id = $1', [req.userId]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    
    const user = result.rows[0];
    try {
      user.preferences = typeof user.preferences === 'string' ? JSON.parse(user.preferences) : user.preferences;
    } catch {
      user.preferences = {};
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE TASK
app.post('/api/tasks', authMiddleware, async (req, res) => {
  try {
    const { input, title, description, deadline, priority, estimated_hours, category, dependencies } = req.body;
    let taskData = { 
      title, 
      description, 
      deadline, 
      priority: priority || 5, 
      estimated_hours, 
      category: category || 'other',
      suggested_subtasks: [] 
    };

    if (input && !title) {
      taskData = await parseTaskFromNaturalLanguage(input);
    }

    const depsString = JSON.stringify(dependencies || taskData.dependencies || []);

    const result = await pool.query(
      `INSERT INTO tasks (user_id, title, description, deadline, priority, estimated_hours, category, dependencies)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        req.userId,
        taskData.title,
        taskData.description,
        taskData.deadline,
        taskData.priority,
        taskData.estimated_hours,
        taskData.category,
        depsString
      ]
    );

    const task = result.rows[0];

    // Create subtasks suggested by AI parser
    if (taskData.suggested_subtasks && taskData.suggested_subtasks.length > 0) {
      for (let i = 0; i < taskData.suggested_subtasks.length; i++) {
        await pool.query(
          `INSERT INTO task_breakdowns (task_id, subtask_title, order_index, estimated_hours)
           VALUES ($1, $2, $3, $4)`,
          [task.id, taskData.suggested_subtasks[i], i + 1, (taskData.estimated_hours || 2) / taskData.suggested_subtasks.length]
        );
      }
    }

    res.json({ success: true, task, subtasks: taskData.suggested_subtasks });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET ALL TASKS (prioritized)
app.get('/api/tasks', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tasks WHERE user_id = $1`,
      [req.userId]
    );

    const tasks = result.rows;
    
    // Retrieve user preferences for priority calculation
    const userResult = await pool.query('SELECT preferences FROM users WHERE id = $1', [req.userId]);
    const preferencesJson = userResult.rows[0]?.preferences || '{}';
    let preferences = {};
    try {
      preferences = typeof preferencesJson === 'string' ? JSON.parse(preferencesJson) : preferencesJson;
    } catch {
      preferences = {};
    }

    const userData = { userId: req.userId, preferences };

    // Calculate priority using adaptive engine
    for (const task of tasks) {
      try {
        task.dependencies = typeof task.dependencies === 'string' ? JSON.parse(task.dependencies) : (task.dependencies || []);
      } catch {
        task.dependencies = [];
      }
      
      const calculation = await priorityEngine.calculateContextualPriority(task, userData);
      task.calculatedPriority = calculation.score;
      task.priorityReasoning = calculation.reasoning;
    }

    // Sort by priority (descending score)
    tasks.sort((a, b) => b.calculatedPriority - a.calculatedPriority);

    res.json(tasks);
  } catch (error) {
    console.error('Error getting tasks:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET SINGLE TASK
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
    try {
      task.dependencies = typeof task.dependencies === 'string' ? JSON.parse(task.dependencies) : (task.dependencies || []);
    } catch {
      task.dependencies = [];
    }

    // Subtasks
    const subtasksResult = await pool.query(
      `SELECT * FROM task_breakdowns WHERE task_id = $1 ORDER BY order_index`,
      [req.params.id]
    );

    // Get historical completion for user to feed into risk predictor
    const historyResult = await pool.query(
      `SELECT title, estimated_hours, actual_hours FROM tasks WHERE user_id = $1 AND status = 'completed' LIMIT 10`,
      [req.userId]
    );

    // Generate Risk Assessment
    const risk = await riskPredictor.predictTaskRisk(task, historyResult.rows, { openTasksCount: 5 });

    res.json({
      ...task,
      subtasks: subtasksResult.rows,
      riskAnalysis: risk
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// UPDATE TASK
app.put('/api/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const { title, description, deadline, priority, status, estimated_hours, actual_hours, category, dependencies } = req.body;

    const currentTaskRes = await pool.query('SELECT * FROM tasks WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (currentTaskRes.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const currentTask = currentTaskRes.rows[0];

    const completedAt = status === 'completed' && currentTask.status !== 'completed'
      ? new Date().toISOString()
      : (status !== 'completed' ? null : currentTask.completed_at);

    const depsValue = dependencies ? JSON.stringify(dependencies) : currentTask.dependencies;

    const result = await pool.query(
      `UPDATE tasks 
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           deadline = COALESCE($3, deadline),
           priority = COALESCE($4, priority),
           status = COALESCE($5, status),
           estimated_hours = COALESCE($6, estimated_hours),
           actual_hours = COALESCE($7, actual_hours),
           category = COALESCE($8, category),
           dependencies = $9,
           completed_at = COALESCE($10, completed_at),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $11 AND user_id = $12
       RETURNING *`,
      [title, description, deadline, priority, status, estimated_hours, actual_hours, category, depsValue, completedAt, req.params.id, req.userId]
    );

    const updatedTask = result.rows[0];

    // If marked completed, run learning engine update
    if (status === 'completed' && currentTask.status !== 'completed') {
      try {
        await learningEngine.updateUserProfile(req.userId, updatedTask);
      } catch (err) {
        console.error('Learning Engine error on task completion:', err);
      }
    }

    res.json(updatedTask);
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE TASK
app.delete('/api/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ success: true, id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// SUBTASK UPDATE CHECKBOX
app.put('/api/subtasks/:id', authMiddleware, async (req, res) => {
  try {
    const { completed } = req.body;
    const compInt = completed ? 1 : 0;

    const result = await pool.query(
      `UPDATE task_breakdowns 
       SET completed = $1
       WHERE id = $2
       RETURNING *`,
      [compInt, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ADD SUBTASK
app.post('/api/tasks/:id/subtasks', authMiddleware, async (req, res) => {
  try {
    const { title, estimated_hours } = req.body;
    const orderRes = await pool.query('SELECT COUNT(*) as count FROM task_breakdowns WHERE task_id = $1', [req.params.id]);
    const nextOrder = parseInt(orderRes.rows[0].count || 0) + 1;

    const result = await pool.query(
      `INSERT INTO task_breakdowns (task_id, subtask_title, order_index, estimated_hours)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.params.id, title, nextOrder, estimated_hours || 1]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET AT-RISK TASKS
app.get('/api/analytics/at-risk-tasks', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tasks 
       WHERE user_id = $1 AND status != 'completed'`,
      [req.userId]
    );

    const tasks = result.rows;
    const historyResult = await pool.query(
      `SELECT title, estimated_hours, actual_hours FROM tasks WHERE user_id = $1 AND status = 'completed' LIMIT 10`,
      [req.userId]
    );

    const atRisk = [];
    for (const task of tasks) {
      const risk = await riskPredictor.predictTaskRisk(task, historyResult.rows, { openTasksCount: tasks.length });
      if (risk.riskLevel === 'critical' || risk.riskLevel === 'high' || risk.riskLevel === 'medium') {
        atRisk.push({
          ...task,
          riskLevel: risk.riskLevel,
          riskScore: risk.riskScore,
          daysRemaining: task.deadline ? (new Date(task.deadline) - new Date()) / (1000 * 60 * 60 * 24) : 999
        });
      }
    }

    // Sort by risk score descending
    atRisk.sort((a, b) => b.riskScore - a.riskScore);
    res.json(atRisk);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// OPTIMIZE SCHEDULE
app.post('/api/scheduling/optimize', authMiddleware, async (req, res) => {
  try {
    const tasksResult = await pool.query(
      `SELECT * FROM tasks 
       WHERE user_id = $1 AND status != 'completed'
       ORDER BY deadline ASC`,
      [req.userId]
    );

    // Compute peak hours based on tasks checked off
    const completedTasksStats = await pool.query(
      `SELECT strftime('%H', completed_at) as hour, COUNT(*) as count 
       FROM tasks 
       WHERE user_id = $1 AND status = 'completed' AND completed_at IS NOT NULL
       GROUP BY hour 
       ORDER BY count DESC`,
      [req.userId]
    );

    // Compute low energy hours based on fatigued/anxious logs
    const lowEnergyStats = await pool.query(
      `SELECT strftime('%H', created_at) as hour, COUNT(*) as count 
       FROM journal_entries 
       WHERE user_id = $1 AND (sentiment = 'fatigued' OR sentiment = 'anxious')
       GROUP BY hour 
       ORDER BY count DESC`,
      [req.userId]
    );

    // Build the peak times string
    let peakHoursText = "10 AM to 12 PM";
    if (completedTasksStats.rows.length > 0) {
      const topHours = completedTasksStats.rows.slice(0, 2).map(r => {
        const h = parseInt(r.hour);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const displayHour = h % 12 === 0 ? 12 : h % 12;
        return `${displayHour} ${ampm}`;
      });
      peakHoursText = topHours.join(', ');
    }

    // Build low energy times string
    let lowEnergyText = "2 PM to 4 PM";
    if (lowEnergyStats.rows.length > 0) {
      const lowHours = lowEnergyStats.rows.slice(0, 2).map(r => {
        const h = parseInt(r.hour);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const displayHour = h % 12 === 0 ? 12 : h % 12;
        return `${displayHour} ${ampm}`;
      });
      lowEnergyText = lowHours.join(', ');
    }

    const schedule = await optimizeSchedule(req.userId, tasksResult.rows, peakHoursText, lowEnergyText);
    res.json(schedule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// AI CHAT ASSISTANT
app.post('/api/ai/chat', authMiddleware, async (req, res) => {
  try {
    const { message, taskId, conversationHistory } = req.body;

    // Get user's current tasks for context
    const tasksResult = await pool.query(
      `SELECT * FROM tasks WHERE user_id = $1 AND status != 'completed'`,
      [req.userId]
    );

    const userContext = `
User's current uncompleted tasks:
${tasksResult.rows.map(t => `- ID ${t.id}: "${t.title}" (deadline: ${t.deadline || 'none'}, priority: ${t.priority}, est: ${t.estimated_hours}h)`).join('\n')}

Today is ${new Date().toISOString().split('T')[0]}.
    `;

    const systemInstruction = `You are a productivity assistant helping users plan, prioritize, and execute their tasks. 
You should:
1. Suggest breaking down complex tasks into subtasks.
2. Recommend schedules based on task duration.
3. Be conversational, structured, actionable, and encouraging.
4. If the user mentions a specific task ID from their context, refer to it.`;

    const aiMessage = await callGemini(systemInstruction, `${userContext}\n\nUser message: ${message}`, false, conversationHistory);

    // Save conversation history
    await pool.query(
      `INSERT INTO ai_conversations (user_id, task_id, messages)
       VALUES ($1, $2, $3)`,
      [
        req.userId,
        taskId || null,
        JSON.stringify([
          ...conversationHistory,
          { role: 'user', content: message },
          { role: 'assistant', content: aiMessage }
        ])
      ]
    );

    res.json({ message: aiMessage });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GENERATE SMART REMINDERS
app.post('/api/reminders/generate', authMiddleware, async (req, res) => {
  try {
    const tasksResult = await pool.query(
      `SELECT * FROM tasks 
       WHERE user_id = $1 AND status != 'completed'`,
      [req.userId]
    );

    const historyResult = await pool.query(
      `SELECT title, estimated_hours, actual_hours FROM tasks WHERE user_id = $1 AND status = 'completed' LIMIT 10`,
      [req.userId]
    );

    const userResult = await pool.query('SELECT preferences FROM users WHERE id = $1', [req.userId]);
    const preferencesJson = userResult.rows[0]?.preferences || '{}';
    let preferences = {};
    try {
      preferences = typeof preferencesJson === 'string' ? JSON.parse(preferencesJson) : preferencesJson;
    } catch {
      preferences = {};
    }

    const mostProductiveHour = preferences.productive_hours 
      ? parseInt(Object.entries(preferences.productive_hours).sort((a,b) => b[1] - a[1])[0]?.[0] || 9)
      : 9;

    const remindersGenerated = [];

    for (const task of tasksResult.rows) {
      // Predict risk level
      const risk = await riskPredictor.predictTaskRisk(task, historyResult.rows, { openTasksCount: tasksResult.rows.length });
      
      // Calculate reminder strategy
      const strategyList = await reminderStrategy.generateSmartReminders({
        ...task,
        riskLevel: risk.riskLevel
      }, { mostProductiveHour });

      for (const item of strategyList) {
        // Save if reminder does not exist for this task and type
        const check = await pool.query(
          `SELECT id FROM reminders WHERE task_id = $1 AND type = $2`,
          [task.id, item.type]
        );

        if (check.rows.length === 0) {
          const result = await pool.query(
            `INSERT INTO reminders (task_id, user_id, reminder_time, type)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [task.id, req.userId, item.time.toISOString(), item.type]
          );
          remindersGenerated.push({
            ...result.rows[0],
            title: task.title,
            message: item.message,
            priority: item.priority
          });
        }
      }
    }

    res.json({ reminders: remindersGenerated, message: `Generated ${remindersGenerated.length} smart reminders.` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// GET USER PERSONALIZED INSIGHTS
app.get('/api/analytics/insights', authMiddleware, async (req, res) => {
  try {
    const insights = await learningEngine.generatePersonalizedInsights(req.userId);
    res.json(insights);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// JOURNAL SENTIMENT ANALYZER HELPER
// ============================================================================
async function analyzeJournalVibe(text) {
  const prompt = `Analyze this micro journal entry and return ONLY valid JSON.
  Text: "${text}"
  
  Classify the sentiment/mood into one of these: "happy" | "anxious" | "focused" | "fatigued" | "procrastinating".
  Provide a brief, highly actionable 1-sentence productivity motivation quote or tip tailored specifically to help the user based on their mood.
  
  Return JSON format:
  {
    "sentiment": "mood_here",
    "vibe_advice": "1-sentence encouragement"
  }`;
  try {
    return await callGemini(null, prompt, true);
  } catch (err) {
    console.error('Failed to analyze vibe with Gemini, using fallback:', err.message);
    const lower = text.toLowerCase();
    let sentiment = 'focused';
    let vibe_advice = 'You are in the zone. Keep up the high focus blocks!';
    
    if (lower.includes('sad') || lower.includes('bad') || lower.includes('tired') || lower.includes('exhausted') || lower.includes('sleep') || lower.includes('fatigue')) {
      sentiment = 'fatigued';
      vibe_advice = 'Energy is low. Take a brief walk, stretch, or drink water before returning to your tasks.';
    } else if (lower.includes('stress') || lower.includes('anxious') || lower.includes('worry') || lower.includes('scared') || lower.includes('heavy') || lower.includes('overwhelm')) {
      sentiment = 'anxious';
      vibe_advice = 'Take a deep breath. Focus on just ONE small, easy task to build momentum.';
    } else if (lower.includes('lazy') || lower.includes('procrastinate') || lower.includes('distract') || lower.includes('phone') || lower.includes('scroll')) {
      sentiment = 'procrastinating';
      vibe_advice = 'Procrastination is just fear of starting. Set a timer for 5 minutes and just do that.';
    } else if (lower.includes('good') || lower.includes('happy') || lower.includes('excited') || lower.includes('yes') || lower.includes('great') || lower.includes('awesome')) {
      sentiment = 'happy';
      vibe_advice = 'Phenomenal energy! Ride this wave and tackle your highest priority task.';
    }
    return { sentiment, vibe_advice };
  }
}

// ============================================================================
// HABITS ENDPOINTS
// ============================================================================
app.get('/api/habits', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM habits WHERE user_id = $1 ORDER BY created_at ASC', [req.userId]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/habits', authMiddleware, async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    const result = await pool.query(
      'INSERT INTO habits (user_id, title, completed) VALUES ($1, $2, 0) RETURNING *',
      [req.userId, title]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/habits/:id', authMiddleware, async (req, res) => {
  try {
    const { completed } = req.body;
    const habitId = req.params.id;
    const check = await pool.query('SELECT * FROM habits WHERE id = $1 AND user_id = $2', [habitId, req.userId]);
    if (check.rows.length === 0) return res.status(404).json({ error: 'Habit not found' });
    
    const current = check.rows[0];
    const nextCompleted = completed ? 1 : 0;
    let nextStreak = current.streak;
    
    if (nextCompleted === 1 && current.completed === 0) {
      nextStreak += 1;
    } else if (nextCompleted === 0 && current.completed === 1) {
      nextStreak = Math.max(0, nextStreak - 1);
    }
    
    const result = await pool.query(
      'UPDATE habits SET completed = $1, streak = $2 WHERE id = $3 RETURNING *',
      [nextCompleted, nextStreak, habitId]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/habits/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM habits WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    res.json({ message: 'Habit deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// MICRO JOURNAL ENDPOINTS
// ============================================================================
app.get('/api/journal', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM journal_entries WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30', [req.userId]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/journal', authMiddleware, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'Journal text is required' });
    const { sentiment, vibe_advice } = await analyzeJournalVibe(text);
    const result = await pool.query(
      'INSERT INTO journal_entries (user_id, text, sentiment, vibe_advice) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.userId, text, sentiment, vibe_advice]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// REAL GOOGLE CALENDAR ICAL SYNC
// ============================================================================
app.post('/api/calendar/sync-ical', authMiddleware, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'iCal URL is required' });

    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch calendar feed');
    const icsText = await response.text();

    const events = [];
    const vevents = icsText.split('BEGIN:VEVENT');
    vevents.shift();

    for (const block of vevents) {
      const summaryMatch = block.match(/SUMMARY:(.*)/);
      const dtstartMatch = block.match(/DTSTART(?:;[^:]+)?:(.*)/);

      if (summaryMatch && dtstartMatch) {
        const title = summaryMatch[1].replace(/\\,/g, ',').trim();
        const startTimeStr = dtstartMatch[1].trim();

        let timeStr = 'All Day';
        if (startTimeStr.includes('T')) {
          const timePart = startTimeStr.split('T')[1];
          const hr = parseInt(timePart.substring(0, 2));
          const min = timePart.substring(2, 4);
          const ampm = hr >= 12 ? 'PM' : 'AM';
          const displayHour = hr % 12 === 0 ? 12 : hr % 12;
          timeStr = `${displayHour}:${min} ${ampm}`;
        }
        events.push({
          id: Math.random().toString(),
          title,
          time: timeStr,
          duration: 'Google Calendar'
        });
      }
    }
    res.json(events.slice(0, 10));
  } catch (error) {
    console.error('iCal parse error:', error.message);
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
