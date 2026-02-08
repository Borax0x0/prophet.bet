import { getPersuasionsFor } from './ProphetAgent.js';

// Personality-to-cult affinity mapping
// Higher score = better match
const PERSONALITY_CULT_AFFINITY = {
  'greedy': { 'profits': 40, 'hodl': 20, 'meme': 15 },
  'risk-averse': { 'hodl': 40, 'profits': 10, 'meme': 5 },
  'impulsive': { 'meme': 40, 'profits': 25, 'hodl': 5 },
  'logical': { 'hodl': 30, 'profits': 30, 'meme': 10 },
  'anxious': { 'hodl': 35, 'meme': 20, 'profits': 15 }
};

// Decision thresholds
const JOIN_THRESHOLD = 50;      // Minimum score to join a cult
const LEAVE_THRESHOLD = 25;     // Below this, consider leaving
const TITHE_THRESHOLD = 60;     // Above this, willing to tithe
const TITHE_PERCENT_MIN = 5;    // Min % of balance to tithe
const TITHE_PERCENT_MAX = 15;   // Max % of balance to tithe

/**
 * Evaluate how attractive a cult is to an agent
 * @param {object} agent - The agent evaluating
 * @param {object} cult - The cult being evaluated
 * @param {object} gameState - Current game state
 * @returns {number} - Score 0-100
 */
export function evaluateCult(agent, cult, gameState) {
  let score = 0;
  
  // 1. Personality affinity (0-40 points)
  const affinity = PERSONALITY_CULT_AFFINITY[agent.personality];
  score += affinity ? (affinity[cult.id] || 0) : 0;
  
  // 2. Cult popularity - follower count (0-25 points)
  // More followers = more legitimate (social proof)
  const followerBonus = Math.min(cult.followers.length * 3, 25);
  score += followerBonus;
  
  // 3. Cult wealth - treasury size (0-20 points)
  // Richer cult = more successful
  const wealthBonus = Math.min(cult.totalMoney / 10, 20);
  score += wealthBonus;
  
  // 4. Recent persuasion attempts (0-15 points)
  // Being targeted by prophet increases interest
  const persuasions = getPersuasionsFor(agent.id, gameState, 3);
  const cultPersuasions = persuasions.filter(p => p.cultId === cult.id);
  if (cultPersuasions.length > 0) {
    score += Math.min(cultPersuasions.length * 5, 15);
  }
  
  // 5. Random factor (0-10 points) - adds unpredictability
  score += Math.random() * 10;
  
  // Personality-specific modifiers
  if (agent.personality === 'anxious') {
    // Anxious agents prefer larger, more stable cults
    if (cult.followers.length >= 5) score += 5;
  }
  
  if (agent.personality === 'greedy') {
    // Greedy agents care more about cult wealth
    score += Math.min(cult.totalMoney / 20, 10);
  }
  
  if (agent.personality === 'impulsive') {
    // Impulsive agents have more random variance
    score += (Math.random() - 0.5) * 20;
  }
  
  return Math.max(0, Math.min(100, score));
}

/**
 * Decide what action an agent should take this turn
 * @param {object} agent - The agent deciding
 * @param {object} gameState - Current game state
 * @returns {object} - Action to take: { type: 'join'|'leave'|'tithe'|'stay', ... }
 */
export function decideAction(agent, gameState) {
  // Prophets don't use this logic
  if (agent.isProphet) {
    return { type: 'stay' };
  }
  
  // Evaluate all cults
  const cultScores = gameState.cults.map(cult => ({
    cult,
    score: evaluateCult(agent, cult, gameState)
  })).sort((a, b) => b.score - a.score);
  
  const bestCult = cultScores[0];
  const currentCult = agent.cultId 
    ? cultScores.find(c => c.cult.id === agent.cultId) 
    : null;
  
  // Agent is unaffiliated - consider joining
  if (!agent.cultId) {
    if (bestCult.score >= JOIN_THRESHOLD) {
      return { 
        type: 'join', 
        cultId: bestCult.cult.id,
        reason: `Score ${Math.round(bestCult.score)} exceeded threshold`
      };
    }
    return { type: 'stay', reason: 'No cult meets threshold' };
  }
  
  // Agent is in a cult - consider leaving, tithing, or staying
  
  // Check if should leave (current cult score too low OR better option available)
  if (currentCult.score < LEAVE_THRESHOLD) {
    return { 
      type: 'leave', 
      reason: `Satisfaction dropped to ${Math.round(currentCult.score)}`
    };
  }
  
  // Check if much better cult available (score difference > 25)
  if (bestCult.cult.id !== agent.cultId && bestCult.score - currentCult.score > 25) {
    // Personality affects likelihood of switching
    const switchChance = agent.personality === 'impulsive' ? 0.7 :
                         agent.personality === 'logical' ? 0.4 :
                         agent.personality === 'anxious' ? 0.2 : 0.3;
    
    if (Math.random() < switchChance) {
      return { 
        type: 'join', 
        cultId: bestCult.cult.id,
        reason: `Switching: ${bestCult.cult.name} scored ${Math.round(bestCult.score)} vs current ${Math.round(currentCult.score)}`
      };
    }
  }
  
  // Consider tithing if happy with current cult
  if (currentCult.score >= TITHE_THRESHOLD && agent.balance > 5) {
    const titheChance = agent.personality === 'greedy' ? 0.2 :
                        agent.personality === 'anxious' ? 0.5 :
                        agent.personality === 'impulsive' ? 0.6 : 0.4;
    
    if (Math.random() < titheChance) {
      const percent = TITHE_PERCENT_MIN + Math.random() * (TITHE_PERCENT_MAX - TITHE_PERCENT_MIN);
      const amount = Math.max(1, Math.floor(agent.balance * percent / 100));
      
      return { 
        type: 'tithe', 
        amount,
        reason: `Happy member (score ${Math.round(currentCult.score)}), tithing ${amount} MONAD`
      };
    }
  }
  
  return { type: 'stay', reason: 'Content with current cult' };
}

/**
 * Execute a follower's turn
 * @param {object} agent - The follower agent
 * @param {object} gameState - Current game state
 * @returns {object} - Action taken
 */
export async function followerTurn(agent, gameState) {
  const action = decideAction(agent, gameState);
  
  switch (action.type) {
    case 'join':
      gameState.joinCult(agent.id, action.cultId);
      break;
    case 'leave':
      gameState.leaveCult(agent.id);
      break;
    case 'tithe':
      gameState.tithe(agent.id, action.amount);
      break;
    case 'stay':
    default:
      // Do nothing, maybe log occasionally
      if (Math.random() > 0.9) {
        gameState.logAction(`${agent.name} is ${agent.cultId ? 'content' : 'observing'}`);
      }
      break;
  }
  
  return action;
}

export default { evaluateCult, decideAction, followerTurn };
