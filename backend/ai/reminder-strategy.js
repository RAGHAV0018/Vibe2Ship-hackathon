class ReminderStrategy {
  async generateSmartReminders(task, userBehavior = {}) {
    const reminders = [];
    const now = new Date();
    if (!task.deadline) return [];

    const deadline = new Date(task.deadline);
    const msRemaining = deadline - now;

    if (msRemaining < 0) {
      // Overdue strategy
      reminders.push({
        time: new Date(),
        type: 'overdue',
        message: `🚨 "${task.title}" is overdue! Let's get it completed now.`,
        priority: 10,
        action: 'START_TIMER'
      });
      return reminders;
    }

    // Strategy 1: Early warning (at 50% of time buffer)
    const warningTime = new Date(now.getTime() + msRemaining * 0.5);
    reminders.push({
      time: warningTime,
      type: 'medium',
      message: `🎯 "${task.title}" is coming up. Got your plan?`,
      priority: 4,
      action: 'SUGGEST_BREAKDOWN'
    });

    // Strategy 2: Crunch warning (24 hours before)
    const crunchTime = new Date(deadline.getTime() - 24 * 60 * 60 * 1000);
    if (crunchTime > now) {
      reminders.push({
        time: crunchTime,
        type: 'critical',
        message: `⚠️ Crunch time! "${task.title}" is due in 24 hours.`,
        priority: 8,
        action: 'PUSH_HARD'
      });
    }

    // Strategy 3: Productivity hour nudge
    const optimalHour = userBehavior.mostProductiveHour || 9;
    const nudgeTime = new Date();
    nudgeTime.setHours(optimalHour, 0, 0, 0);
    if (nudgeTime < now) {
      nudgeTime.setDate(nudgeTime.getDate() + 1);
    }

    if (nudgeTime < deadline) {
      reminders.push({
        time: nudgeTime,
        type: 'high',
        message: `⚡ Optimal focus window: let's tackle "${task.title}"!`,
        priority: 6,
        action: 'START_TIMER'
      });
    }

    return reminders.sort((a, b) => a.time - b.time);
  }
}

module.exports = { ReminderStrategy };
