const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(new URL('../game.js', `file://${__filename}`), 'utf8');
const match = src.match(/function dailyTick\(\)\s*\{[\s\S]*?\n\}/);
if (!match) throw new Error('dailyTick() not found');
const state = {
  daysSurvived: 0, day: 1, upgrades: [], inventory: { water: 2.5, food: 0.5 },
  player: { health: 100, sanity: 100, stamina: 50, infection: 0 },
  focus: 'radio', cashStatus: '', homeDefense: 100, difficultyMult: 1,
  milestones: [], ending: null
};
const context = {
  state,
  WATER_PER_DAY: 3,
  FOOD_PER_DAY: 1,
  clamp: (n, min=0, max=100) => Math.max(min, Math.min(max, n)),
  getItem: k => state.inventory[k] || 0,
  addItem: (k,n) => { state.inventory[k] = Math.max(0, (state.inventory[k] || 0) + n); },
  chance: () => false,
  pick: a => a[0],
  log: () => {},
  riskAt: () => 0,
  endGame: () => { state.ending = 'ended'; },
  checkEnding: () => {}
};
vm.createContext(context);
vm.runInContext(match[0], context);
vm.runInContext('dailyTick()', context);
const close=(a,b)=>Math.abs(a-b)<1e-8;
if (!close(state.inventory.water, 0) || !close(state.inventory.food, 0)) throw new Error('Partial resources were not consumed');
if (!close(state.player.health, 100 - 13*(0.5/3) - 9*0.5)) throw new Error(`Unexpected health: ${state.player.health}`);
if (!close(state.player.sanity, 100 - 8*(0.5/3) - 6*0.5)) throw new Error(`Unexpected sanity: ${state.player.sanity}`);
if (state.daysSurvived !== 1) throw new Error('Daily survival counter did not increment');
console.log('PASS: partial water/food consumption and proportional shortage penalties');
