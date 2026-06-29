const { callGemini } = require('./gemini');

async function intelligentTaskBreakdown(task, userHistory = []) {
  const userContext = userHistory.length > 0 
    ? `User's task history:\n${userHistory.map(h => `- ${h.title}: completed in ${h.actual_hours}h (estimated: ${h.estimated_hours}h)`).join('\n')}`
    : '';

  const prompt = `Task: "${task.title}"
Description: ${task.description || 'None'}
Deadline: ${task.deadline || 'No deadline'}
User's usual productivity: ${userContext}

Create an optimal breakdown for this task. Consider:
1. Logical sequential steps
2. Dependencies between subtasks
3. Realistic time estimates based on user history
4. Necessary research/preparation
5. Testing/validation phases

Return ONLY valid JSON:
{
  "subtasks": [
    {
      "title": "specific actionable title",
      "description": "how to do it",
      "estimated_hours": 1.5,
      "dependencies": [0], // indices of dependent tasks
      "risk_factors": ["what could go wrong"],
      "research_needed": ["what to look up"],
      "success_criteria": ["how to verify completion"]
    }
  ],
  "total_estimated_hours": 8,
  "critical_path": [0, 2, 3], // sequence that takes longest
  "suggested_schedule": {
    "start_date": "YYYY-MM-DD",
    "focus_sessions": [
      {
        "day": 0,
        "duration_hours": 2,
        "subtasks": [0, 1]
      }
    ]
  },
  "blockers": ["potential issues to watch for"],
  "success_probability": 0.85
}`;

  return await callGemini(null, prompt, true);
}

module.exports = { intelligentTaskBreakdown };
