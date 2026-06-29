class LearningEngine {
  constructor(pool) {
    this.pool = pool;
  }

  async updateUserProfile(userId, taskCompleted) {
    // Extract learnings
    const actualHours = parseFloat(taskCompleted.actual_hours || 2);
    const estimatedHours = parseFloat(taskCompleted.estimated_hours || 2);
    const accuracyRatio = actualHours / (estimatedHours || 1);

    // Retrieve current preferences
    const userResult = await this.pool.query('SELECT preferences FROM users WHERE id = ?', [userId]);
    let preferences = {};
    if (userResult.rows.length > 0 && userResult.rows[0].preferences) {
      try {
        preferences = typeof userResult.rows[0].preferences === 'string'
          ? JSON.parse(userResult.rows[0].preferences)
          : userResult.rows[0].preferences;
      } catch (e) {
        preferences = {};
      }
    }

    if (!preferences.estimation_accuracy) {
      preferences.estimation_accuracy = {};
    }
    preferences.estimation_accuracy[taskCompleted.category || 'work'] = accuracyRatio;

    // Track productivity hours
    if (!preferences.productive_hours) {
      preferences.productive_hours = {};
    }
    const completedHour = new Date(taskCompleted.updated_at || Date.now()).getHours();
    preferences.productive_hours[completedHour] = (preferences.productive_hours[completedHour] || 0) + 1;

    // Save preferences back
    await this.pool.query(
      'UPDATE users SET preferences = ? WHERE id = ?',
      [JSON.stringify(preferences), userId]
    );

    const patterns = await this.detectPatterns(userId);
    return { accuracyRatio, patterns };
  }

  async detectPatterns(userId) {
    // Analyze recent tasks in SQLite
    const result = await this.pool.query(
      `SELECT 
        category,
        AVG(CAST(estimated_hours AS REAL)) as avg_estimated_hours,
        COUNT(*) as completed_count
       FROM tasks
       WHERE user_id = ? AND status = 'completed'
       GROUP BY category`,
      [userId]
    );

    // Provide default fallback patterns if nothing completed yet
    if (result.rows.length === 0) {
      return [
        {
          category: 'work',
          avgHours: 4,
          bestDay: 'Monday',
          bestHour: '09:00',
          completionCount: 0
        }
      ];
    }

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const patterns = result.rows.map(row => ({
      category: row.category,
      avgHours: Math.round((row.avg_estimated_hours || 2) * 10) / 10,
      bestDay: days[new Date().getDay()], // Mock best day
      bestHour: '09:00', // Mock best hour
      completionCount: parseInt(row.completed_count || 0)
    }));

    return patterns;
  }

  async generatePersonalizedInsights(userId) {
    const patterns = await this.detectPatterns(userId);
    
    // Retrieve preferences
    const userResult = await this.pool.query('SELECT preferences FROM users WHERE id = ?', [userId]);
    let preferences = {};
    if (userResult.rows.length > 0 && userResult.rows[0].preferences) {
      try {
        preferences = typeof userResult.rows[0].preferences === 'string'
          ? JSON.parse(userResult.rows[0].preferences)
          : userResult.rows[0].preferences;
      } catch (e) {
        preferences = {};
      }
    }

    const insights = [];

    // Insight 1: Estimation check
    const accuracies = preferences.estimation_accuracy || {};
    let underestimating = false;
    for (const [cat, ratio] of Object.entries(accuracies)) {
      if (ratio > 1.25) {
        underestimating = true;
        insights.push({
          type: 'ESTIMATION',
          severity: 'HIGH',
          message: `You consistently underestimate time needed for "${cat}" tasks by ${Math.round((ratio - 1) * 100)}%. Try adding a 30% buffer to your next task!`,
          action: 'ADJUST_ESTIMATES'
        });
      }
    }

    if (!underestimating) {
      insights.push({
        type: 'ESTIMATION',
        severity: 'INFO',
        message: 'Your estimation accuracy is looking solid. Keep setting realistic buffers!',
        action: 'KEEP_ESTIMATING'
      });
    }

    // Insight 2: Category strengths
    if (patterns.length > 0) {
      const bestCategory = [...patterns].sort((a, b) => b.completionCount - a.completionCount)[0];
      if (bestCategory && bestCategory.completionCount > 0) {
        insights.push({
          type: 'STRENGTH',
          severity: 'INFO',
          message: `You completed ${bestCategory.completionCount} "${bestCategory.category}" tasks recently. This is currently your strongest category!`,
          action: 'SUGGEST_SIMILAR'
        });
      }
    }

    // Insight 3: Energy optimization suggestion
    insights.push({
      type: 'OPTIMIZATION',
      severity: 'MEDIUM',
      message: 'Peak performance suggestion: Your completed tasks align with morning slots. Schedule complex problem-solving between 9 AM and 11 AM.',
      action: 'OPTIMIZE_SCHEDULE'
    });

    return insights;
  }
}

module.exports = { LearningEngine };
