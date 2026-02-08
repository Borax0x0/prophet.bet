import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_FILE = path.join(__dirname, '../../data/gameState.json');

class GameState {
  constructor() {
    this.cults = [];
    this.agents = [];
    this.turn = 0;
    this.logs = [];
    this.persuasions = []; // Prophet recruitment attempts
  }

  async initialize() {
    // Create 3 cults
    this.cults = [
      {
        id: 'hodl',
        name: 'Church of HODL',
        ideology: 'Never sell, diamond hands forever',
        followers: [],
        totalMoney: 0,
        scripture: []
      },
      {
        id: 'profits',
        name: 'Order of Quick Profits',
        ideology: 'Take profits fast, greed is good',
        followers: [],
        totalMoney: 0,
        scripture: []
      },
      {
        id: 'meme',
        name: 'Meme Enlightenment',
        ideology: 'Vibes over fundamentals, moon is destiny',
        followers: [],
        totalMoney: 0,
        scripture: []
      }
    ];

    // Create 20 agents
    const personalities = ['greedy', 'risk-averse', 'impulsive', 'logical', 'anxious'];
    const names = [
      'Satoshi', 'Vitalik', 'Chad', 'Wojak', 'Pepe', 'Bogdanoff', 'Doge',
      'Luna', 'Terra', 'Gwei', 'Wei', 'Nakamoto', 'Hal', 'Szabo',
      'Buterin', 'CZ', 'SBF', 'Kwon', 'Andre', 'Sifu'
    ];

    // 3 Prophets (one per cult)
    this.cults.forEach((cult, idx) => {
      const prophet = {
        id: `prophet-${cult.id}`,
        name: `Prophet ${names[idx]}`,
        personality: personalities[Math.floor(Math.random() * personalities.length)],
        balance: Math.floor(Math.random() * 51) + 10,
        cultId: cult.id,
        isProphet: true
      };
      this.agents.push(prophet);
      cult.followers.push(prophet.id);
    });

    // 17 Followers (unaffiliated)
    for (let i = 3; i < 20; i++) {
      this.agents.push({
        id: `agent-${i}`,
        name: names[i],
        personality: personalities[Math.floor(Math.random() * personalities.length)],
        balance: Math.floor(Math.random() * 51) + 10,
        cultId: null,
        isProphet: false
      });
    }

    this.logAction('Game initialized with 3 cults and 20 agents');
    await this.saveToDisk();
  }

getState() {
    return {
      cults: this.cults,
      agents: this.agents,
      turn: this.turn,
      logs: this.logs.slice(-50),
      persuasions: this.persuasions.slice(-20) // Last 20 persuasions
    };
  }

  joinCult(agentId, cultId) {
    const agent = this.agents.find(a => a.id === agentId);
    const cult = this.cults.find(c => c.id === cultId);
    
    if (!agent || !cult) return false;
    
    // Leave old cult if any
    if (agent.cultId) this.leaveCult(agentId);
    
    agent.cultId = cultId;
    cult.followers.push(agentId);
    
    this.logAction(`${agent.name} joined ${cult.name}`);
    return true;
  }

  leaveCult(agentId) {
    const agent = this.agents.find(a => a.id === agentId);
    if (!agent || !agent.cultId) return false;
    
    const cult = this.cults.find(c => c.id === agent.cultId);
    cult.followers = cult.followers.filter(id => id !== agentId);
    
    this.logAction(`${agent.name} left ${cult.name}`);
    agent.cultId = null;
    return true;
  }

  tithe(agentId, amount) {
    const agent = this.agents.find(a => a.id === agentId);
    if (!agent || !agent.cultId || agent.balance < amount) return false;
    
    const cult = this.cults.find(c => c.id === agent.cultId);
    
    agent.balance -= amount;
    cult.totalMoney += amount;
    
    this.logAction(`${agent.name} tithed ${amount} MONAD to ${cult.name}`);
    return true;
  }

  logAction(message) {
    this.logs.push({
      turn: this.turn,
      timestamp: new Date().toISOString(),
      message
    });
  }

  async saveToDisk() {
    const dir = path.dirname(STATE_FILE);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(this.getState(), null, 2));
  }

  async loadFromDisk() {
    try {
      const data = await fs.readFile(STATE_FILE, 'utf-8');
      const state = JSON.parse(data);
this.cults = state.cults;
      this.agents = state.agents;
      this.turn = state.turn;
      this.logs = state.logs;
      this.persuasions = state.persuasions || [];
      return true;
    } catch (err) {
      return false;
    }
  }
}

export default GameState;