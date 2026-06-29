class AdaptivePriorityEngine {
  constructor(pool) {
    this.pool = pool;
  }

  async calculateContextualPriority(task, userData) {
    const factors = {};

    // 1. Urgency factor (0-10)
    const now = new Date();
    const deadline = task.deadline ? new Date(task.deadline) : null;
    const daysRemaining = deadline
      ? (deadline - now) / (1000 * 60 * 60 * 24)
      : 999;
    const estimatedDaysNeeded = (task.estimated_hours || 5) / 8;

    if (daysRemaining < 0) {
      factors.urgency = 10;
    } else if (daysRemaining < estimatedDaysNeeded) {
      factors.urgency = 10; 
    } else if (daysRemaining < estimatedDaysNeeded * 2) {
      factors.urgency = 8;
    } else if (daysRemaining < estimatedDaysNeeded * 3) {
      factors.urgency = 6;
    } else {
      factors.urgency = Math.max(2, 10 - (daysRemaining / 7));
    }

    // 2. Impact factor (0-10) - based on user priority input
    factors.impact = task.priority || 5;

    // 3. Dependency factor (0-5)
    let dependencyCount = 0;
    try {
      const dependentTasks = await this.pool.query(
        `SELECT COUNT(*) as count FROM tasks WHERE dependencies LIKE ? AND user_id = ?`,
        [`%${task.id}%`, userData.userId]
      );
      dependencyCount = parseInt(dependentTasks.rows[0].count || 0);
    } catch (err) {
      console.error('Error fetching dependency count:', err);
    }
    factors.dependencies = Math.min(dependencyCount * 2, 5);

    // 4. Energy factor (0-5)
    const currentHour = new Date().getHours();
    const userProductiveHours = userData.preferences?.productive_hours 
      ? Object.keys(userData.preferences.productive_hours).map(h => parseInt(h))
      : [9, 10, 11, 14, 15];
    factors.energy = userProductiveHours.includes(currentHour) ? 3 : 1;

    // 5. Streak factor (0-3)
    let streakCount = 0;
    try {
      const recentCompletions = await this.pool.query(
        `SELECT COUNT(*) as count FROM tasks 
         WHERE user_id = ? AND status = 'completed' 
         AND updated_at > datetime('now', '-7 days')`,
        [userData.userId]
      );
      streakCount = parseInt(recentCompletions.rows[0].count || 0);
    } catch (err) {
      console.error('Error fetching recent completions:', err);
    }
    factors.streak = Math.min((streakCount / 7) * 3, 3);

    // 6. Complexity factor (negative, -0 to -3)
    const complexity = (task.estimated_hours || 2) / 2; 
    if (complexity > 8) factors.complexity = -3;
    else if (complexity > 4) factors.complexity = -1;
    else factors.complexity = 0;

    // Weighted calculation
    const weights = {
      urgency: 0.40,      
      impact: 0.25,       
      dependencies: 0.15, 
      energy: 0.10,       
      streak: 0.05,       
      complexity: 0.05    
    };

    let finalScore = 0;
    for (const [factor, value] of Object.entries(factors)) {
      finalScore += (value * (weights[factor] || 0));
    }

    const roundedScore = Math.min(Math.max(Math.round(finalScore * 10) / 10, 1), 10);

    return {
      score: roundedScore,
      factors,
      reasoning: this.getReasoningText(factors, task)
    };
  }

  getReasoningText(factors, task) {
    const reasons = [];
    
    if (factors.urgency >= 8) reasons.push('🔴 Very urgent');
    if (factors.dependencies > 2) reasons.push('⛓️ Blocking other tasks');
    if (factors.impact >= 8) reasons.push('⭐ High importance');
    if (factors.streak > 2) reasons.push('🔥 Keeping momentum');
    if (factors.energy > 2) reasons.push('⚡ Optimal energy');
    
    return reasons.join(' • ') || '📅 Standard Task';
  }
}

module.exports = { AdaptivePriorityEngine };
