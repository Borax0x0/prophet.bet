import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BETTING_FILE = path.join(__dirname, '../../data/betting.json');

class BettingManager {
  constructor(gameState) {
    this.gameState = gameState;
    this.currentRound = null;
    this.roundHistory = [];
    this.users = {}; // odinnId -> { balance, bets }
    this.defaultBalance = 100; // Starting fake MONAD
    this.roundDuration = 10; // Turns per betting round
  }

  /**
   * Get or create a user's betting account
   */
  getUser(odinnId, odinnName = 'Anonymous') {
    if (!this.users[odinnId]) {
      this.users[odinnId] = {
        odinnId,
        odinnName,
        balance: this.defaultBalance,
        totalWon: 0,
        totalLost: 0
      };
    }
    return this.users[odinnId];
  }

  /**
   * Start a new betting round
   */
  startRound() {
    if (this.currentRound && this.currentRound.status === 'active') {
      return { error: 'A round is already active' };
    }

    const startTurn = this.gameState.turn;
    const endTurn = startTurn + this.roundDuration;

    this.currentRound = {
      id: `round-${Date.now()}`,
      startTurn,
      endTurn,
      status: 'active', // active | betting_closed | resolved
      bets: [],
      pool: { hodl: 0, profits: 0, meme: 0 },
      totalPool: 0,
      winner: null,
      payouts: []
    };

    return { 
      success: true, 
      round: this.currentRound,
      message: `Betting round started! Resolves at turn ${endTurn}`
    };
  }

  /**
   * Place a bet on a cult
   */
  placeBet(odinnId, odinnName, cultId, amount) {
    // Validations
    if (!this.currentRound || this.currentRound.status !== 'active') {
      return { error: 'No active betting round' };
    }

    if (!['hodl', 'profits', 'meme'].includes(cultId)) {
      return { error: 'Invalid cult ID' };
    }

    if (amount <= 0 || !Number.isInteger(amount)) {
      return { error: 'Amount must be a positive integer' };
    }

    const user = this.getUser(odinnId, odinnName);

    if (user.balance < amount) {
      return { error: `Insufficient balance. You have ${user.balance} MONAD` };
    }

    // Check if user already bet on this cult this round
    const existingBet = this.currentRound.bets.find(
      b => b.odinnId === odinnId && b.cultId === cultId
    );
    if (existingBet) {
      return { error: 'You already bet on this cult this round' };
    }

    // Place the bet
    const bet = {
      odinnId,
      odinnName,
      cultId,
      amount,
      timestamp: new Date().toISOString()
    };

    this.currentRound.bets.push(bet);
    this.currentRound.pool[cultId] += amount;
    this.currentRound.totalPool += amount;
    user.balance -= amount;

    this.saveToDisk();

    return {
      success: true,
      bet,
      newBalance: user.balance,
      pool: this.currentRound.pool
    };
  }

  /**
   * Check if round should be resolved (called after each game turn)
   */
  checkAndResolve() {
    if (!this.currentRound || this.currentRound.status !== 'active') {
      return null;
    }

    if (this.gameState.turn >= this.currentRound.endTurn) {
      return this.resolveRound();
    }

    return null;
  }

  /**
   * Resolve the current betting round
   */
  resolveRound() {
    if (!this.currentRound || this.currentRound.status === 'resolved') {
      return { error: 'No active round to resolve' };
    }

    // Determine winner (most followers)
    const cultStats = this.gameState.cults.map(cult => ({
      id: cult.id,
      name: cult.name,
      followers: cult.followers.length,
      money: cult.totalMoney
    })).sort((a, b) => b.followers - a.followers);

    const winner = cultStats[0];
    this.currentRound.winner = winner.id;
    this.currentRound.status = 'resolved';
    this.currentRound.finalStats = cultStats;

    // Calculate payouts
    const winningPool = this.currentRound.pool[winner.id];
    const losingPool = this.currentRound.totalPool - winningPool;

    if (winningPool > 0) {
      // Distribute winnings proportionally
      const winningBets = this.currentRound.bets.filter(b => b.cultId === winner.id);
      
      winningBets.forEach(bet => {
        // Proportional share of losing pool + original bet back
        const share = bet.amount / winningPool;
        const winnings = Math.floor(losingPool * share) + bet.amount;
        
        const user = this.getUser(bet.odinnId);
        user.balance += winnings;
        user.totalWon += winnings - bet.amount;

        this.currentRound.payouts.push({
          odinnId: bet.odinnId,
          odinnName: bet.odinnName,
          betAmount: bet.amount,
          winnings,
          profit: winnings - bet.amount
        });
      });
    }

    // Mark losing bets
    const losingBets = this.currentRound.bets.filter(b => b.cultId !== winner.id);
    losingBets.forEach(bet => {
      const user = this.getUser(bet.odinnId);
      user.totalLost += bet.amount;
    });

    // Archive round
    this.roundHistory.push({ ...this.currentRound });
    
    const result = {
      success: true,
      winner: winner,
      round: this.currentRound,
      message: `${winner.name} wins with ${winner.followers} followers!`
    };

    this.currentRound = null;
    this.saveToDisk();

    return result;
  }

  /**
   * Get current betting status
   */
  getStatus() {
    const turnsRemaining = this.currentRound 
      ? Math.max(0, this.currentRound.endTurn - this.gameState.turn)
      : 0;

    return {
      hasActiveRound: !!this.currentRound && this.currentRound.status === 'active',
      currentRound: this.currentRound,
      turnsRemaining,
      roundHistory: this.roundHistory.slice(-5), // Last 5 rounds
      cultOdds: this.calculateOdds()
    };
  }

  /**
   * Get user's betting info
   */
  getUserInfo(odinnId) {
    const user = this.getUser(odinnId);
    const activeBets = this.currentRound?.bets.filter(b => b.odinnId === odinnId) || [];
    
    return {
      ...user,
      activeBets
    };
  }

  /**
   * Calculate implied odds based on pool distribution
   */
  calculateOdds() {
    if (!this.currentRound || this.currentRound.totalPool === 0) {
      return { hodl: 1, profits: 1, meme: 1 };
    }

    const pool = this.currentRound.pool;
    const total = this.currentRound.totalPool;

    // Odds = total pool / cult pool (potential multiplier)
    return {
      hodl: pool.hodl > 0 ? +(total / pool.hodl).toFixed(2) : 0,
      profits: pool.profits > 0 ? +(total / pool.profits).toFixed(2) : 0,
      meme: pool.meme > 0 ? +(total / pool.meme).toFixed(2) : 0
    };
  }

  /**
   * Reset a user's balance (for testing)
   */
  resetUserBalance(odinnId) {
    const user = this.getUser(odinnId);
    user.balance = this.defaultBalance;
    this.saveToDisk();
    return user;
  }

  /**
   * Persist betting state to disk
   */
  async saveToDisk() {
    const data = {
      currentRound: this.currentRound,
      roundHistory: this.roundHistory,
      users: this.users
    };
    
    const dir = path.dirname(BETTING_FILE);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(BETTING_FILE, JSON.stringify(data, null, 2));
  }

  /**
   * Load betting state from disk
   */
  async loadFromDisk() {
    try {
      const data = await fs.readFile(BETTING_FILE, 'utf-8');
      const state = JSON.parse(data);
      this.currentRound = state.currentRound;
      this.roundHistory = state.roundHistory || [];
      this.users = state.users || {};
      return true;
    } catch {
      return false;
    }
  }
}

export default BettingManager;
