import express from 'express';
import cors from 'cors';
import GameState from './game/GameState.js';
import GameLoop from './game/GameLoop.js';
import BettingManager from './betting/BettingManager.js';
import { setTurboMode, isTurboMode, healthCheck } from './ai/ollama.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize game state
const gameState = new GameState();
let gameLoop = null;
let bettingManager = null;

// Load existing state or initialize new game
async function initializeGame() {
  const loaded = await gameState.loadFromDisk();
  if (loaded) {
    console.log(`Loaded existing game at turn ${gameState.turn}`);
  } else {
    await gameState.initialize();
    console.log('Initialized new game');
  }
  gameLoop = new GameLoop(gameState);
  
  // Initialize betting
  bettingManager = new BettingManager(gameState);
  await bettingManager.loadFromDisk();
  
  // Hook into game loop to check betting resolution
  gameLoop.onTurnComplete = () => {
    const result = bettingManager.checkAndResolve();
    if (result && result.success) {
      console.log(`Betting round resolved: ${result.message}`);
    }
  };
}

// ============================================
// API ROUTES
// ============================================

// Health check
app.get('/api/health', async (req, res) => {
  const ollamaUp = await healthCheck();
  res.json({
    status: 'ok',
    ollama: ollamaUp,
    turboMode: isTurboMode(),
    turn: gameState.turn,
    gameRunning: gameLoop?.running || false,
    bettingActive: bettingManager?.currentRound?.status === 'active'
  });
});

// Get full game state
app.get('/api/state', (req, res) => {
  res.json(gameState.getState());
});

// Get all cults with stats
app.get('/api/cults', (req, res) => {
  const cults = gameState.cults.map(cult => ({
    ...cult,
    followerCount: cult.followers.length
  }));
  res.json(cults);
});

// Get single cult by ID
app.get('/api/cults/:id', (req, res) => {
  const cult = gameState.cults.find(c => c.id === req.params.id);
  if (!cult) {
    return res.status(404).json({ error: 'Cult not found' });
  }
  
  // Include full agent details for followers
  const followers = cult.followers.map(id => 
    gameState.agents.find(a => a.id === id)
  ).filter(Boolean);
  
  res.json({ ...cult, followerDetails: followers });
});

// Get all agents
app.get('/api/agents', (req, res) => {
  const agents = gameState.agents.map(agent => {
    const cult = agent.cultId 
      ? gameState.cults.find(c => c.id === agent.cultId)
      : null;
    return {
      ...agent,
      cultName: cult?.name || 'Unaffiliated'
    };
  });
  res.json(agents);
});

// Get single agent by ID
app.get('/api/agents/:id', (req, res) => {
  const agent = gameState.agents.find(a => a.id === req.params.id);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  res.json(agent);
});

// Get recent logs
app.get('/api/logs', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  res.json(gameState.logs.slice(-limit));
});

// Get persuasions
app.get('/api/persuasions', (req, res) => {
  res.json(gameState.persuasions || []);
});

// ============================================
// GAME CONTROL ROUTES
// ============================================

// Start game loop
app.post('/api/start', async (req, res) => {
  if (gameLoop?.running) {
    return res.status(400).json({ error: 'Game already running' });
  }
  
  const interval = parseInt(req.body.interval) || 30000;
  const started = await gameLoop.start(interval);
  
  if (started) {
    res.json({ message: 'Game started', interval });
  } else {
    res.status(500).json({ error: 'Failed to start game. Is Ollama running?' });
  }
});

// Stop game loop
app.post('/api/stop', (req, res) => {
  if (!gameLoop?.running) {
    return res.status(400).json({ error: 'Game not running' });
  }
  
  gameLoop.stop();
  res.json({ message: 'Game stopped' });
});

// Run single turn manually
app.post('/api/tick', async (req, res) => {
  if (gameLoop?.running) {
    return res.status(400).json({ error: 'Stop the game loop first' });
  }
  
  if (!gameLoop) {
    gameLoop = new GameLoop(gameState);
  }
  
  await gameLoop.tick();
  
  // Check betting after manual tick
  const bettingResult = bettingManager.checkAndResolve();
  
  res.json({ 
    message: 'Turn complete', 
    turn: gameState.turn,
    state: gameState.getState(),
    bettingResult
  });
});

// Reset game to initial state
app.post('/api/reset', async (req, res) => {
  if (gameLoop?.running) {
    gameLoop.stop();
  }
  
  await gameState.initialize();
  gameLoop = new GameLoop(gameState);
  
  // Reset betting too
  bettingManager = new BettingManager(gameState);
  
  res.json({ message: 'Game reset', state: gameState.getState() });
});

// Toggle turbo mode
app.post('/api/turbo', (req, res) => {
  const enabled = req.body.enabled ?? !isTurboMode();
  setTurboMode(enabled);
  res.json({ turboMode: enabled });
});

// ============================================
// BETTING ROUTES
// ============================================

// Get betting status
app.get('/api/betting/status', (req, res) => {
  res.json(bettingManager.getStatus());
});

// Get user betting info
app.get('/api/betting/user/:odinnId', (req, res) => {
  const userInfo = bettingManager.getUserInfo(req.params.odinnId);
  res.json(userInfo);
});

// Start a new betting round
app.post('/api/betting/start', (req, res) => {
  const result = bettingManager.startRound();
  if (result.error) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Place a bet
app.post('/api/betting/place', (req, res) => {
  const { odinnId, odinnName, cultId, amount } = req.body;
  
  if (!odinnId || !cultId || !amount) {
    return res.status(400).json({ error: 'Missing required fields: odinnId, cultId, amount' });
  }
  
  const result = bettingManager.placeBet(
    odinnId, 
    odinnName || 'Anonymous',
    cultId, 
    parseInt(amount)
  );
  
  if (result.error) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Force resolve current round (for testing)
app.post('/api/betting/resolve', (req, res) => {
  const result = bettingManager.resolveRound();
  if (result.error) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Reset user balance (for testing)
app.post('/api/betting/reset-balance', (req, res) => {
  const { odinnId } = req.body;
  if (!odinnId) {
    return res.status(400).json({ error: 'Missing odinnId' });
  }
  const user = bettingManager.resetUserBalance(odinnId);
  res.json(user);
});

// ============================================
// START SERVER
// ============================================

initializeGame().then(() => {
  app.listen(PORT, () => {
    console.log(`
========================================
  PROPHET.BET API Server
========================================
  Port: ${PORT}
  Game Turn: ${gameState.turn}
  Agents: ${gameState.agents.length}
  Cults: ${gameState.cults.length}
========================================

Endpoints:
  GET  /api/health      - Server status
  GET  /api/state       - Full game state
  GET  /api/cults       - All cults
  GET  /api/agents      - All agents
  GET  /api/logs        - Recent logs
  GET  /api/persuasions - Prophet pitches
  
  POST /api/start       - Start game loop
  POST /api/stop        - Stop game loop
  POST /api/tick        - Run single turn
  POST /api/reset       - Reset game
  POST /api/turbo       - Toggle turbo mode

BETTING:
  GET  /api/betting/status      - Current round info
  GET  /api/betting/user/:id    - User balance & bets
  POST /api/betting/start       - Start betting round
  POST /api/betting/place       - Place a bet
  POST /api/betting/resolve     - Force resolve (testing)
========================================
    `);
  });
});

export default app;
