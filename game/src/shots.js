// Screenshot scenes for Ashen Hollow: `?shot=start|day|night|craft` poses
// the game for its four screenshots. Each scene is deterministic — the
// same seed builds the same valley — and the game is frozen afterwards,
// so the shot never drifts while the browser waits.
import { nearestNode, NODE_DEFS, SPAWN } from './world.js';
import { makeWolf, wolvesForNight, wolfSpawnPoint } from './entities.js';

function give(state, items) {
  for (const [k, v] of Object.entries(items)) state.inv[k] += v;
}

function lightCampfire(state, x, y) {
  state.fires.push({ x, y, lit: true });
}

function nightAlphaFor(cycleT) {
  if (cycleT < 60) return 0;
  if (cycleT < 65) return ((cycleT - 60) / 5) * 0.82;
  if (cycleT < 115) return 0.82;
  return ((120 - cycleT) / 5) * 0.82;
}

// Place the player in the clearing with the camera already centred.
function centreCamera(state) {
  state.cam.x = Math.max(0, Math.min(2400 - 1280, state.player.x - 640));
  state.cam.y = Math.max(0, Math.min(1800 - 720, state.player.y - 360));
}

export function setupShot(state, shot) {
  const p = state.player;
  if (shot === 'start') {
    state.cycleT = 20;
    state.nightAlpha = 0;
    centreCamera(state);
    return;
  }
  if (shot === 'day') {
    // Mid-day, mid-gather: the survivor works a berry bush with a full belt.
    state.cycleT = 25;
    state.nightAlpha = 0;
    state.score = 42;
    give(state, { wood: 6, stone: 4, berry: 3, fiber: 5 });
    p.x = SPAWN.x + 40;
    p.y = SPAWN.y + 30;
    const bush = nearestNode(state.world.nodes, p.x, p.y, 500);
    if (bush) {
      p.x = bush.x - 46;
      p.y = bush.y + 30;
      state.gather = { node: bush, t: 0.3, need: 0.5, byKey: false };
    }
    centreCamera(state);
    return;
  }
  if (shot === 'night') {
    // Mid-night: a lit campfire, a torch in hand, a wolf closing in.
    state.cycleT = 88;
    state.nightAlpha = nightAlphaFor(88);
    state.score = 137;
    state.kills = 1;
    give(state, { wood: 4, stone: 2, berry: 2, fiber: 2, torch: 1, spear: 1 });
    p.x = SPAWN.x + 60;
    p.y = SPAWN.y + 40;
    lightCampfire(state, p.x + 90, p.y + 70);
    const wolf = makeWolf(p.x + 260, p.y - 60, 1);
    wolf.state = 'hunt';
    state.wolves.push(wolf);
    const second = makeWolf(p.x - 320, p.y + 120, 1);
    state.wolves.push(second);
    centreCamera(state);
    return;
  }
  if (shot === 'craft') {
    // Late afternoon with a stocked pack and the crafting panel open.
    state.cycleT = 48;
    state.nightAlpha = 0;
    state.score = 96;
    state.craftOpen = true;
    give(state, { wood: 9, stone: 7, berry: 6, fiber: 5, campfire: 1 });
    p.x = SPAWN.x - 30;
    p.y = SPAWN.y - 20;
    lightCampfire(state, p.x + 150, p.y + 90);
    centreCamera(state);
    return;
  }
  // An unknown shot name falls back to the title.
  state.cycleT = 20;
  centreCamera(state);
}

// Re-exported for the dossier outline: the scenes this game can pose.
export const SHOT_NAMES = ['start', 'day', 'night', 'craft'];
export { NODE_DEFS };
