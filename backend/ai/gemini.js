const axios = require('axios');

async function callGemini(systemInstruction, userMessage, responseJson = false, conversationHistory = []) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('⚠️ Warning: GEMINI_API_KEY is not defined in environment variables. AI features will fallback to mock data.');
    return getMockFallback(userMessage, responseJson);
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  // Map conversation history
  const contents = conversationHistory.map(msg => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content || '' }]
  }));

  // Append user message
  contents.push({
    role: 'user',
    parts: [{ text: userMessage }]
  });

  const payload = {
    contents,
    generationConfig: {}
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  if (responseJson) {
    payload.generationConfig.responseMimeType = 'application/json';
  }

  try {
    const response = await axios.post(url, payload, {
      headers: { 'Content-Type': 'application/json' }
    });

    const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Empty response from Gemini API');
    }

    if (responseJson) {
      try {
        return JSON.parse(text);
      } catch (jsonErr) {
        console.error('Failed to parse JSON response from Gemini:', text);
        throw jsonErr;
      }
    }

    return text;
  } catch (error) {
    console.error('Gemini API request failed:', error.response?.data || error.message);
    // Fallback to mock data if Gemini API fails
    return getMockFallback(userMessage, responseJson);
  }
}

// Fallback to mock data so the app still functions if no key is provided
function getMockFallback(userMessage, responseJson) {
  if (responseJson) {
    if (userMessage.includes('Parse this task')) {
      return {
        title: 'Task parsed without Gemini API key',
        description: 'Configure GEMINI_API_KEY in backend/.env for real AI extraction',
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        estimated_hours: 4,
        category: 'work',
        priority: 6,
        suggested_subtasks: [
          'Subtask 1: Add GEMINI_API_KEY to backend/.env',
          'Subtask 2: Test real task parsing',
          'Subtask 3: Explore priority algorithm'
        ]
      };
    }
    if (userMessage.includes('optimal schedule')) {
      return {
        schedule: [
          {
            task_id: 1,
            date: new Date().toISOString().split('T')[0],
            start_time: '09:00',
            duration_minutes: 120,
            notes: 'Default slot allocated in morning (mock schedule)'
          }
        ],
        reasoning: 'AI scheduling is running in fallback mode because no GEMINI_API_KEY was provided.'
      };
    }
    if (userMessage.includes('optimal breakdown')) {
      return {
        subtasks: [
          {
            title: 'Define requirements',
            description: 'Get project scopes and criteria',
            estimated_hours: 2,
            dependencies: [],
            risk_factors: ['Lack of alignment'],
            research_needed: ['Client specs'],
            success_criteria: ['Signed requirements document']
          },
          {
            title: 'Implementation',
            description: 'Code the main logic',
            estimated_hours: 4,
            dependencies: [0],
            risk_factors: ['Coding bugs'],
            research_needed: ['API docs'],
            success_criteria: ['Code runs successfully']
          }
        ],
        total_estimated_hours: 6,
        critical_path: [0, 1],
        suggested_schedule: {
          start_date: new Date().toISOString().split('T')[0],
          focus_sessions: [
            {
              day: 0,
              duration_hours: 6,
              subtasks: [0, 1]
            }
          ]
        },
        blockers: ['No Gemini API key supplied'],
        success_probability: 0.9
      };
    }
  }

  return 'Hi! I am currently running in mock demo mode because no GEMINI_API_KEY is defined in `backend/.env`. Go to https://aistudio.google.com/ to get a free key and unlock my full AI productivity capabilities!';
}

module.exports = { callGemini };
