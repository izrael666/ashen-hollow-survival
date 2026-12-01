// World generation for Ashen Hollow: a fixed-size clearing with a pond,
// gatherable nodes (trees, rocks, berry bushes, grass tufts) and decoration.
// Everything is placed from one seeded generator, so seed 1 always builds
// the same valley — the screenshots can rely on it.
import { makeRng } from './rng.js';

export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const SPAWN = { x: 1200, y: 980 };

// What each node yields when gathered, and how many charges it holds.
export const NODE_DEFS = {
  tree: { label: 'Pine', yields: { wood: 2 }, max: 3, radius: 26 },
  rock: { label: 'Rock', yields: { stone: 2 }, max: 3, radius: 24 },
  bush: { label: 'Berry Bush', yields: { berry: 1 }, max: 2, radius: 22 },
  grass: { label: 'Tall Grass', yields: { fiber: 2 }, max: 2, radius: 18 },
};

const NODE_COUNTS = { tree: 26, rock: 16, bush: 14, grass: 22 };

export function generateWorld(seed) {
  const rng = makeRng(seed);
  // The pond sits off-centre so the spawn clearing stays dry.
  const pond = {
    x: rng.range(500, 800),
    y: rng.range(420, 620),
    rx: rng.range(150, 200),
    ry: rng.range(100, 130),
  };
  const nodes = [];
  const placed = [];
  const clearOfPond = (x, y, pad) => {
    const dx = (x - pond.x) / (pond.rx + pad);
    const dy = (y - pond.y) / (pond.ry + pad);
    return dx * dx + dy * dy > 1;
  };
  const clearOfSpawn = (x, y) => Math.hypot(x - SPAWN.x, y - SPAWN.y) > 130;
  const clearOfOthers = (x, y, r) =>
    placed.every((p) => Math.hypot(x - p.x, y - p.y) > r + p.r);

  for (const [kind, count] of Object.entries(NODE_COUNTS)) {
    const def = NODE_DEFS[kind];
    let tries = 0;
    let made = 0;
    while (made < count && tries < 400) {
      tries++;
      const x = rng.range(90, WORLD_W - 90);
      const y = rng.range(90, WORLD_H - 90);
      if (!clearOfPond(x, y, 70) || !clearOfSpawn(x, y)) continue;
      if (!clearOfOthers(x, y, def.radius)) continue;
      const node = {
        kind,
        x,
        y,
        charges: def.max,
        max: def.max,
        regrow: 0,
        sway: rng.range(0, Math.PI * 2),
      };
      nodes.push(node);
      placed.push({ x, y, r: def.radius });
      made++;
    }
  }

  // Decoration only: grass tufts, wildflowers and pebbles that never gather.
  const decor = [];
  for (let i = 0; i < 240; i++) {
    const x = rng.range(40, WORLD_W - 40);
    const y = rng.range(40, WORLD_H - 40);
    if (!clearOfPond(x, y, 20)) continue;
    decor.push({
      kind: rng.pick(['tuft', 'tuft', 'flower', 'pebble']),
      x,
      y,
      s: rng.range(0.7, 1.4),
      tone: rng.int(0, 2),
    });
  }
  return { seed, pond, nodes, decor };
}

// The closest node to a point, within a reach, that still has charges.
export function nearestNode(nodes, x, y, reach) {
  let best = null;
  let bestD = reach;
  for (const node of nodes) {
    if (node.charges <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}
