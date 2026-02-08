import { prophetTurn } from '../ai/ProphetAgent.js';
import { followerTurn } from '../ai/FollowerAgent.js';
import { healthCheck } from '../ai/ollama.js';

class GameLoop {
  constructor(gameState) {
    this.gameState = gameState;
    this.running = false;
    this.intervalId = null;
    this.turnInterval = 30000; // 30 seconds default
    this.onTurnComplete = null; // Callback for external listeners
  }

  /**
   * Start the game loop
   * @param {number} interval - Optional custom interval in ms
   */
  async start(interval = 30000) {
    if (this.running) {
      console.log('Game loop already running');
      return false;
    }

    // Check Ollama is available
    const ollamaUp = await healthCheck();
    if (!ollamaUp) {
      console.error('Ollama is not running! Start it with: ollama serve');
      return false;
    }

    this.turnInterval = interval;
    this.running = true;
    
    console.log(`Game loop started (${interval/1000}s intervals)`);
    
    // Run first tick immediately
    await this.tick();
    
    // Then schedule subsequent ticks
    this.intervalId = setInterval(async () => {
      if (this.running) {
        await this.tick();
      }
    }, this.turnInterval);

    return true;
  }

  /**
   * Stop the game loop
   */
  stop() {
    if (!this.running) {
      console.log('Game loop not running');
      return false;
    }

    this.running = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    
    console.log('Game loop stopped');
    return true;
  }

  /**
   * Execute a single game turn
   */
  async tick() {
    const startTime = Date.now();
    
    try {
      // Increment turn
      this.gameState.turn++;
      console.log(`\n=== TURN ${this.gameState.turn} ===`);

      // Initialize persuasions array if needed
      if (!this.gameState.persuasions) {
        this.gameState.persuasions = [];
      }

      // Phase 1: Prophets act (in parallel)
      console.log('Prophets recruiting...');
      const prophets = this.gameState.agents.filter(a => a.isProphet);
      const prophetResults = await Promise.all(
        prophets.map(p => prophetTurn(p, this.gameState))
      );
      
      const totalPersuasions = prophetResults.reduce(
        (sum, r) => sum + r.persuasions.length, 0
      );
      console.log(`  ${totalPersuasions} persuasion attempts made`);

      // Phase 2: Followers act (batched, 5 at a time for performance)
      console.log('Followers deciding...');
      const followers = this.gameState.agents.filter(a => !a.isProphet);
      const followerResults = [];
      
      const BATCH_SIZE = 5;
      for (let i = 0; i < followers.length; i += BATCH_SIZE) {
        const batch = followers.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.all(
          batch.map(f => followerTurn(f, this.gameState))
        );
        followerResults.push(...batchResults);
      }

      // Count actions
      const actionCounts = followerResults.reduce((counts, action) => {
        counts[action.type] = (counts[action.type] || 0) + 1;
        return counts;
      }, {});
      console.log(`  Actions: ${JSON.stringify(actionCounts)}`);

      // Phase 3: Cleanup old persuasions (keep last 5 turns only)
      const minTurn = this.gameState.turn - 5;
      this.gameState.persuasions = this.gameState.persuasions.filter(
        p => p.turn >= minTurn
      );

      // Phase 4: Save state
      await this.gameState.saveToDisk();

      // Stats
      const elapsed = Date.now() - startTime;
      console.log(`Turn ${this.gameState.turn} complete in ${elapsed}ms`);
      
      // Log cult standings
      this.logCultStandings();

      // Notify listeners
      if (this.onTurnComplete) {
        this.onTurnComplete({
          turn: this.gameState.turn,
          elapsed,
          prophetResults,
          actionCounts
        });
      }

    } catch (error) {
      console.error('Error during game tick:', error);
      this.gameState.logAction(`Turn ${this.gameState.turn} error: ${error.message}`);
    }
  }

  /**
   * Log current cult standings
   */
  logCultStandings() {
    console.log('\nCult Standings:');
    this.gameState.cults.forEach(cult => {
      console.log(`  ${cult.name}: ${cult.followers.length} followers, ${cult.totalMoney} MONAD`);
    });
    
    const unaffiliated = this.gameState.agents.filter(a => !a.cultId && !a.isProphet).length;
    console.log(`  Unaffiliated: ${unaffiliated} agents`);
  }

  /**
   * Run a specific number of turns (for testing)
   * @param {number} numTurns - Number of turns to run
   * @param {number} delay - Delay between turns in ms (default 1000)
   */
  async runTurns(numTurns, delay = 1000) {
    console.log(`Running ${numTurns} turns...`);
    
    for (let i = 0; i < numTurns; i++) {
      await this.tick();
      if (i < numTurns - 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    console.log(`\nCompleted ${numTurns} turns`);
    return this.gameState.getState();
  }
}

export default GameLoop;
