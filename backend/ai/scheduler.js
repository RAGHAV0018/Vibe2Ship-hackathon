const { callGemini } = require('./gemini');

async function optimizeSchedule(userId, tasks, peakHours, lowEnergyHours) {
  const prompt = `You are a productivity expert. Analyze these tasks and create an optimal schedule.
  
User Chronotype Profile (Learned from past 5 days of database completions and mood checks):
- Peak Productivity Window: ${peakHours || "9 AM to 12 PM"}
- Low Energy / Tired Window: ${lowEnergyHours || "2 PM to 4 PM"}

Tasks to schedule:
${tasks.map(t => `- ID ${t.id}: "${t.title}" (${t.estimated_hours || 1} hours, priority/urgency score: ${t.priority || 5}, category: ${t.category || 'work'}, deadline: ${t.deadline || 'no deadline'})`).join('\n')}

Today's date: ${new Date().toISOString().split('T')[0]}

Scheduling instructions:
1. Schedule high-priority/urgent tasks (Priority >= 7) and critical meetings during the user's Peak Productivity Window (${peakHours || "9 AM to 12 PM"}).
2. Schedule low-priority/routine tasks (Priority < 5) and passive learning/other activities during the user's Low Energy Window (${lowEnergyHours || "2 PM to 4 PM"}).
3. Break large tasks into focused work sessions (25-90 min blocks) with break times.
4. Keep dates and times realistic and motivating.

Return JSON format:
{
  "schedule": [
    {
      "task_id": number,
      "date": "YYYY-MM-DD",
      "start_time": "HH:MM",
      "duration_minutes": number,
      "notes": "Explain why this time slot was selected based on user's peak/low-energy hours."
    }
  ],
  "reasoning": "Explain overall strategy and how the chronotype profile peak/low-energy hours were used to personalize the timetable."
}`;

  return await callGemini(null, prompt, true);
}

module.exports = { optimizeSchedule };
