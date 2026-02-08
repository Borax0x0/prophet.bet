import axios from 'axios';

const OLLAMA_URL = 'http://localhost:11434/api/generate';
const MODEL = process.env.OLLAMA_MODEL || 'llama3.1:8b';
const TIMEOUT = parseInt(process.env.OLLAMA_TIMEOUT) || 60000; // 60s default

// Turbo mode: skip LLM, use rule-based responses (for slow hardware)
let turboMode = process.env.TURBO_MODE === 'true';

/**
 * Send a prompt to Ollama and get a response
 * @param {string} prompt - The prompt to send
 * @param {object} options - Optional settings (temperature, etc.)
 * @returns {Promise<string>} - The generated text
 */
export async function generate(prompt, options = {}) {
  // Skip LLM in turbo mode
  if (turboMode) {
    return null;
  }

  const { temperature = 0.7, maxTokens = 150 } = options;
  
  try {
    const response = await axios.post(OLLAMA_URL, {
      model: MODEL,
      prompt,
      stream: false,
      options: {
        temperature,
        num_predict: maxTokens
      }
    }, {
      timeout: TIMEOUT
    });
    
    return response.data.response.trim();
  } catch (error) {
    console.error('Ollama error:', error.message);
    return null;
  }
}

// Toggle turbo mode at runtime
export function setTurboMode(enabled) {
  turboMode = enabled;
  console.log(`Turbo mode: ${enabled ? 'ON' : 'OFF'}`);
}

export function isTurboMode() {
  return turboMode;
}

/**
 * Generate a persuasion pitch from a prophet to recruit an agent
 * @param {object} prophet - The prophet agent
 * @param {object} target - The target agent to recruit
 * @param {object} cult - The cult the prophet leads
 * @returns {Promise<string>} - Persuasive pitch text
 */
export async function generatePersuasion(prophet, target, cult) {
  const prompt = `You are ${prophet.name}, the charismatic leader of "${cult.name}".
Your cult's core belief: "${cult.ideology}"
Your personality: ${prophet.personality}

You're trying to recruit ${target.name}, who is ${target.personality} and has ${target.balance} MONAD.

Write a short, compelling 2-3 sentence pitch to convince them to join your cult. 
Be persuasive and match your approach to their personality.
Only output the pitch, nothing else.`;

  const response = await generate(prompt, { temperature: 0.9, maxTokens: 100 });
  return response || `Join ${cult.name}! ${cult.ideology}`;
}

/**
 * Generate scripture/commandment for a cult
 * @param {object} cult - The cult
 * @param {object} prophet - The prophet creating scripture
 * @returns {Promise<string>} - Scripture text
 */
export async function generateScripture(cult, prophet) {
  const prompt = `You are ${prophet.name}, prophet of "${cult.name}".
Core belief: "${cult.ideology}"

Create a short, memorable commandment or parable for your followers (1-2 sentences max).
Make it sound like crypto cult wisdom. Be creative and slightly unhinged.
Only output the commandment, nothing else.`;

  const response = await generate(prompt, { temperature: 0.95, maxTokens: 60 });
  return response || `Trust in ${cult.name}, and gains shall follow.`;
}

/**
 * Check if Ollama is running and accessible
 * @returns {Promise<boolean>}
 */
export async function healthCheck() {
  try {
    await axios.get('http://localhost:11434/api/tags', { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}

export default { generate, generatePersuasion, generateScripture, healthCheck, setTurboMode, isTurboMode };
