import fs from 'fs';

const lines = fs.readFileSync('assets/randomizer/ShopLineupParam.txt', 'utf8').trim().split('\n');
const slots = new Map();
for (const line of lines) {
  const match = line.match(/^(\d+)\s+(.+)$/);
  if (match) {
    const id = Number(match[1]);
    const name = match[2].trim();
    if (!slots.has(name)) slots.set(name, []);
    slots.get(name).push(id);
  }
}

const multi = [...slots.entries()].filter(([name, ids]) => ids.length > 1);
console.log('Total slots with multiple rows:', multi.length);
console.log('Sample slots with multiple rows:', multi.slice(0, 10));
