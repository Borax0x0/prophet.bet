import GameState from './src/game/GameState.js';

async function test() {
  const game = new GameState();
  await game.initialize();
  
  console.log('✅ Game State Initialized\n');
  console.log('Cults:', game.cults.map(c => c.name));
  console.log('\nProphets:');
  game.agents.filter(a => a.isProphet).forEach(a => {
    const cult = game.cults.find(c => c.id === a.cultId);
    console.log(`  ${a.name} leads ${cult.name} (${a.personality}) - ${a.balance} MONAD`);
  });
  
  console.log('\nFollowers:');
  game.agents.filter(a => !a.isProphet).forEach(a => {
    console.log(`  ${a.name} (${a.personality}) - ${a.balance} MONAD - ${a.cultId || 'Unaffiliated'}`);
  });
  
  console.log('\n✅ State saved to data/gameState.json');
}

test();