const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface Cult {
  id: string;
  name: string;
  ideology: string;
  followers: string[];
  followerCount: number;
  totalMoney: number;
  scripture: { text: string; turn: number; author: string }[];
}

export interface Agent {
  id: string;
  name: string;
  personality: string;
  balance: number;
  cultId: string | null;
  cultName: string;
  isProphet: boolean;
}

export interface LogEntry {
  turn: number;
  timestamp: string;
  message: string;
}

export interface GameState {
  cults: Cult[];
  agents: Agent[];
  turn: number;
  logs: LogEntry[];
  persuasions: Persuasion[];
}

export interface Persuasion {
  prophetId: string;
  prophetName: string;
  targetId: string;
  targetName: string;
  cultId: string;
  cultName: string;
  pitch: string;
  turn: number;
}

export interface HealthStatus {
  status: string;
  ollama: boolean;
  turboMode: boolean;
  turn: number;
  gameRunning: boolean;
}

// API functions
export async function fetchHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_URL}/api/health`);
  return res.json();
}

export async function fetchState(): Promise<GameState> {
  const res = await fetch(`${API_URL}/api/state`);
  return res.json();
}

export async function fetchCults(): Promise<Cult[]> {
  const res = await fetch(`${API_URL}/api/cults`);
  return res.json();
}

export async function fetchAgents(): Promise<Agent[]> {
  const res = await fetch(`${API_URL}/api/agents`);
  return res.json();
}

export async function fetchLogs(limit = 50): Promise<LogEntry[]> {
  const res = await fetch(`${API_URL}/api/logs?limit=${limit}`);
  return res.json();
}

export async function startGame(interval = 30000): Promise<{ message: string }> {
  const res = await fetch(`${API_URL}/api/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ interval })
  });
  return res.json();
}

export async function stopGame(): Promise<{ message: string }> {
  const res = await fetch(`${API_URL}/api/stop`, { method: 'POST' });
  return res.json();
}

export async function runTick(): Promise<{ turn: number; state: GameState }> {
  const res = await fetch(`${API_URL}/api/tick`, { method: 'POST' });
  return res.json();
}

export async function resetGame(): Promise<{ state: GameState }> {
  const res = await fetch(`${API_URL}/api/reset`, { method: 'POST' });
  return res.json();
}

export async function toggleTurbo(enabled?: boolean): Promise<{ turboMode: boolean }> {
  const res = await fetch(`${API_URL}/api/turbo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled })
  });
  return res.json();
}

// ============================================
// BETTING API
// ============================================

export interface BettingRound {
  id: string;
  startTurn: number;
  endTurn: number;
  status: 'active' | 'betting_closed' | 'resolved';
  bets: Bet[];
  pool: { hodl: number; profits: number; meme: number };
  totalPool: number;
  winner: string | null;
  payouts: Payout[];
  finalStats?: { id: string; name: string; followers: number; money: number }[];
}

export interface Bet {
  odinnId: string;
  odinnName: string;
  cultId: string;
  amount: number;
  timestamp: string;
}

export interface Payout {
  odinnId: string;
  odinnName: string;
  betAmount: number;
  winnings: number;
  profit: number;
}

export interface BettingStatus {
  hasActiveRound: boolean;
  currentRound: BettingRound | null;
  turnsRemaining: number;
  roundHistory: BettingRound[];
  cultOdds: { hodl: number; profits: number; meme: number };
}

export interface UserBettingInfo {
  odinnId: string;
  odinnName: string;
  balance: number;
  totalWon: number;
  totalLost: number;
  activeBets: Bet[];
}

export async function fetchBettingStatus(): Promise<BettingStatus> {
  const res = await fetch(`${API_URL}/api/betting/status`);
  return res.json();
}

export async function fetchUserBetting(odinnId: string): Promise<UserBettingInfo> {
  const res = await fetch(`${API_URL}/api/betting/user/${odinnId}`);
  return res.json();
}

export async function startBettingRound(): Promise<{ success: boolean; round: BettingRound; message: string }> {
  const res = await fetch(`${API_URL}/api/betting/start`, { method: 'POST' });
  return res.json();
}

export async function placeBet(
  odinnId: string, 
  odinnName: string, 
  cultId: string, 
  amount: number
): Promise<{ success?: boolean; error?: string; bet?: Bet; newBalance?: number }> {
  const res = await fetch(`${API_URL}/api/betting/place`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ odinnId, odinnName, cultId, amount })
  });
  return res.json();
}

export async function resetUserBalance(odinnId: string): Promise<UserBettingInfo> {
  const res = await fetch(`${API_URL}/api/betting/reset-balance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ odinnId })
  });
  return res.json();
}
