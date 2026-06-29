const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const dbPath = path.join(__dirname, '../backend/productivity.db');

try {
  const db = new DatabaseSync(dbPath);
  
  console.log('========================================================================');
  console.log('💾 PRODUCTIVITY COMPANION DATABASE INSPECTION');
  console.log('========================================================================');
  
  console.log('\n👥 REGISTERED USERS:');
  const users = db.prepare('SELECT id, email, created_at, preferences FROM users;').all();
  if (users.length === 0) {
    console.log('No users registered yet.');
  } else {
    const formattedUsers = users.map(u => {
      let prefKeys = [];
      try {
        prefKeys = Object.keys(JSON.parse(u.preferences || '{}'));
      } catch (e) {
        prefKeys = Object.keys(u.preferences || {});
      }
      return {
        ID: u.id,
        Email: u.email,
        'Created At': u.created_at,
        'Preferences Saved': prefKeys.join(', ') || 'None'
      };
    });
    console.table(formattedUsers);
  }

  console.log('\n📋 BACKLOG TASKS:');
  const tasks = db.prepare('SELECT id, user_id, title, status, priority, estimated_hours, category, deadline FROM tasks;').all();
  if (tasks.length === 0) {
    console.log('No tasks found.');
  } else {
    console.table(tasks.slice(0, 20)); // Limit to 20 rows in console
    if (tasks.length > 20) {
      console.log(`... and ${tasks.length - 20} more tasks`);
    }
  }
  
  console.log('\n⚡ REMINDERS GENERATED:');
  const reminders = db.prepare('SELECT id, task_id, user_id, type, reminder_time FROM reminders;').all();
  if (reminders.length === 0) {
    console.log('No reminders found.');
  } else {
    console.table(reminders);
  }
} catch (error) {
  console.error('Failed to read database:', error.message);
}
