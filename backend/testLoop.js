import GameState from './src/game/GameState.js';
import GameLoop from './src/game/GameLoop.js';

async function testGameLoop() {
  console.log('='.repeat(50));
  console.log('PROPHET.BET - Game Loop Test');
  console.log('='.repeat(50));

  // Initialize fresh game state
  const game = new GameState();
  await game.initialize();
  
  console.log('\nInitial State:');
  console.log(`  Cults: ${game.cults.map(c => c.name).join(', ')}`);
  console.log(`  Agents: ${game.agents.length} total`);
  console.log(`  Prophets: ${game.agents.filter(a => a.isProphet).length}`);
  console.log(`  Followers: ${game.agents.filter(a => !a.isProphet).length}`);

  // Create game loop
  const loop = new GameLoop(game);

  // Run 5 turns with 2-second delay between (for testing)
  console.log('\nRunning 5 test turns...\n');
  await loop.runTurns(5, 2000);

  // Final summary
  console.log('\n' + '='.repeat(50));
  console.log('FINAL RESULTS');
  console.log('='.repeat(50));
  
  game.cults.forEach(cult => {
    console.log(`\n${cult.name}:`);
    console.log(`  Followers: ${cult.followers.length}`);
    console.log(`  Treasury: ${cult.totalMoney} MONAD`);
    if (cult.scripture.length > 0) {
      console.log(`  Latest scripture: "${cult.scripture[cult.scripture.length - 1].text}"`);
    }
  });

  const unaffiliated = game.agents.filter(a => !a.cultId && !a.isProphet);
  console.log(`\nUnaffiliated agents: ${unaffiliated.length}`);
  unaffiliated.forEach(a => console.log(`  - ${a.name} (${a.personality})`));

  console.log('\n' + '='.repeat(50));
  console.log('Test complete! Check data/gameState.json for full state');
}

testGameLoop().catch(console.error);
