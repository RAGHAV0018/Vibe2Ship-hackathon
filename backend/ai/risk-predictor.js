class RiskPredictor {
  async predictTaskRisk(task, userHistory = [], teamContext = {}) {
    const riskFactors = {};
    
    // Historical accuracy
    if (userHistory.length > 0) {
      const avgEstimate = userHistory.reduce((sum, h) => sum + (h.estimated_hours || 2), 0) / userHistory.length;
      const avgActual = userHistory.reduce((sum, h) => sum + (h.actual_hours || 2), 0) / userHistory.length;
      const errorRate = avgActual / avgEstimate; 
      
      riskFactors.estimationAccuracy = Math.min(errorRate * 2, 10);
    } else {
      riskFactors.estimationAccuracy = 3.0; // Default baseline
    }
    
    // Task complexity vs time available
    const daysAvailable = task.deadline 
      ? (new Date(task.deadline) - new Date()) / (1000 * 60 * 60 * 24)
      : 30;
    const daysNeeded = (task.estimated_hours || 8) / 8;
    const bufferRatio = daysAvailable / daysNeeded;
    
    if (daysAvailable < 0) {
      riskFactors.timeBuffer = 10; // Overdue
    } else if (bufferRatio < 1) {
      riskFactors.timeBuffer = 10; // Critical
    } else if (bufferRatio < 1.5) {
      riskFactors.timeBuffer = 8;
    } else if (bufferRatio < 2) {
      riskFactors.timeBuffer = 5;
    } else {
      riskFactors.timeBuffer = 2;
    }
    
    // Category risk
    const categoryRisks = {
      'learning': 5,      
      'health': 4,        
      'finance': 2,       
      'work': 3,          
      'personal': 4,
      'other': 3      
    };
    riskFactors.categoryRisk = categoryRisks[task.category] || 3;
    
    // Dependencies risk
    let dependencyCount = 0;
    if (task.dependencies) {
      try {
        const deps = typeof task.dependencies === 'string' 
          ? JSON.parse(task.dependencies) 
          : task.dependencies;
        if (Array.isArray(deps)) {
          dependencyCount = deps.length;
        }
      } catch (e) {
        // Not JSON array
      }
    }
    riskFactors.dependencyRisk = Math.min(dependencyCount * 1.5, 8);
    
    // Current workload
    const currentTasks = teamContext.openTasksCount || 0;
    riskFactors.workloadRisk = Math.min((currentTasks / 10) * 8, 8);
    
    // Calculate final risk score
    const riskScore = Object.values(riskFactors).reduce((a, b) => a + b, 0) / Object.keys(riskFactors).length;
    
    return {
      riskScore: Math.round(riskScore * 10) / 10,
      riskLevel: riskScore > 7 ? 'critical' : riskScore > 5 ? 'high' : riskScore > 3 ? 'medium' : 'low',
      factors: riskFactors,
      recommendations: this.getRiskRecommendations(riskScore, task)
    };
  }
  
  getRiskRecommendations(riskScore, task) {
    const recommendations = [];
    
    if (riskScore > 7) {
      recommendations.push('🚨 Break this into smaller milestones immediately');
      recommendations.push('📅 Add intermediate checkpoints today');
      recommendations.push('👥 Consider delegating or asking for help');
    } else if (riskScore > 4) {
      recommendations.push('⚠️ Start this task early to avoid crunch');
      recommendations.push('📊 Track progress daily');
      recommendations.push('🔗 Verify dependencies are resolved');
    } else {
      recommendations.push('✅ This task is manageable');
      recommendations.push('💡 Work on this during lower energy periods');
    }
    
    return recommendations;
  }
}

module.exports = { RiskPredictor };
