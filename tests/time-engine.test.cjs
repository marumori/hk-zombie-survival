const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync(new URL('../game.js', `file://${__filename}`), 'utf8');
const match = src.match(/function advanceMinutes\(n\)\s*\{[\s\S]*?\n\}/);
if (!match) throw new Error('advanceMinutes() not found');
let ticks = 0;
const context = {
  state: { ending: null, elapsedMinutes: 1380, nextDailyAt: 1440, day: 1, clockStartMinutes: 510, hour: 7, minute: 30, phase: 'first24', actionsToday: 3, waterCollectedThisDay: 4 },
  dailyTick() { ticks++; }
};
vm.createContext(context);
vm.runInContext(match[0], context);
vm.runInContext('advanceMinutes(120)', context);
if (ticks !== 1) throw new Error(`Expected one daily tick, got ${ticks}`);
if (context.state.day !== 2) throw new Error(`Expected Day 2, got ${context.state.day}`);
if (context.state.elapsedMinutes !== 1500) throw new Error('Elapsed minutes incorrect');
if (context.state.hour !== 9 || context.state.minute !== 30) throw new Error(`Expected 09:30, got ${context.state.hour}:${context.state.minute}`);
if (context.state.actionsToday !== 0 || context.state.waterCollectedThisDay !== 0) throw new Error('Daily counters were not reset');
vm.runInContext('advanceMinutes(2880)', context);
if (ticks !== 3) throw new Error(`Expected two more daily ticks, got total ${ticks}`);
if (context.state.day !== 4) throw new Error(`Expected Day 4, got ${context.state.day}`);
console.log('PASS: daily boundary, clock continuity, multi-day ticks and daily resets');
