import { generatePersuasion, generateScripture } from './ollama.js';

/**
 * Execute a prophet's turn - recruit followers and create scripture
 * @param {object} prophet - The prophet agent
 * @param {object} gameState - Current game state
 * @returns {Promise<object>} - Actions taken this turn
 */
export async function prophetTurn(prophet, gameState) {
  const cult = gameState.cults.find(c => c.id === prophet.cultId);
  const actions = { persuasions: [], scripture: null };
  
  // Get unaffiliated agents to target
  const unaffiliated = gameState.agents.filter(a => !a.cultId && !a.isProphet);
  
  if (unaffiliated.length === 0) {
    // No one to recruit, try to create scripture instead
    if (Math.random() > 0.5) {
      const scripture = await generateScripture(cult, prophet);
      if (scripture) {
        cult.scripture.push({
          text: scripture,
          turn: gameState.turn,
          author: prophet.name
        });
        actions.scripture = scripture;
        gameState.logAction(`${prophet.name} proclaimed: "${scripture}"`);
      }
    }
    return actions;
  }
  
  // Pick 1-2 random targets to recruit
  const numTargets = Math.min(Math.random() > 0.5 ? 2 : 1, unaffiliated.length);
  const shuffled = unaffiliated.sort(() => Math.random() - 0.5);
  const targets = shuffled.slice(0, numTargets);
  
  // Generate persuasion for each target
  for (const target of targets) {
    try {
      const pitch = await generatePersuasion(prophet, target, cult);
      
      // Store persuasion attempt in game state for followers to see
      if (!gameState.persuasions) gameState.persuasions = [];
      
      const persuasion = {
        prophetId: prophet.id,
        prophetName: prophet.name,
        targetId: target.id,
        targetName: target.name,
        cultId: cult.id,
        cultName: cult.name,
        pitch,
        turn: gameState.turn
      };
      
      gameState.persuasions.push(persuasion);
      actions.persuasions.push(persuasion);
      
      gameState.logAction(`${prophet.name} pitched to ${target.name}: "${pitch.substring(0, 50)}..."`);
    } catch (error) {
      console.error(`Prophet ${prophet.name} failed to persuade:`, error.message);
    }
  }
  
  // 20% chance to also create scripture this turn
  if (Math.random() > 0.8) {
    try {
      const scripture = await generateScripture(cult, prophet);
      if (scripture) {
        cult.scripture.push({
          text: scripture,
          turn: gameState.turn,
          author: prophet.name
        });
        actions.scripture = scripture;
        gameState.logAction(`${prophet.name} proclaimed: "${scripture}"`);
      }
    } catch (error) {
      console.error(`Prophet ${prophet.name} failed to create scripture:`, error.message);
    }
  }
  
  return actions;
}

/**
 * Get all recent persuasions targeting a specific agent
 * @param {string} agentId - Target agent ID
 * @param {object} gameState - Current game state
 * @param {number} lookbackTurns - How many turns to look back
 * @returns {array} - Array of persuasion attempts
 */
export function getPersuasionsFor(agentId, gameState, lookbackTurns = 3) {
  if (!gameState.persuasions) return [];
  
  const minTurn = gameState.turn - lookbackTurns;
  return gameState.persuasions.filter(p => 
    p.targetId === agentId && p.turn >= minTurn
  );
}

export default { prophetTurn, getPersuasionsFor };
