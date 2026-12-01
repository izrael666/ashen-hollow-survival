// Ashen Hollow — the game itself: state, the loop, gathering, crafting,
// the day/night clock, wolves, hunger and health, and the screens.
// Static files only, no network: it runs from game/index.html.
import { generateWorld, nearestNode, NODE_DEFS, WORLD_W, WORLD_H, SPAWN } from './world.js';
import { makePlayer, makeWolf, wolvesForNight, wolfSpawnPoint, stepWolf, spearHits, PLAYER_SPEED, PLAYER_RADIUS } from './entities.js';
import { Input } from './input.js';
import { sfx } from './audio.js';
import { drawGame, drawHud, drawTitle, drawPaused, drawGameOver, createNightCanvas, VIEW_W, VIEW_H } from './render.js';
import { setupShot } from './shots.js';
import { makeRng } from './rng.js';

const DAY_LENGTH = 120; // seconds: 60 of day, 60 of night
const NIGHT_ALPHA = 0.82;
const HUNGER_DRAIN = 100 / 300; // a full belly lasts about five minutes
const BEST_KEY = 'ashen-hollow-best';

// The four things a survivor can make. Cooked Meal needs a lit fire close by.
function makeRecipes() {
  const afford = (state, cost) =>
    Object.entries(cost).every(([k, v]) => state.inv[k] >= v);
  const nearFire = (state, dist) =>
    state.fires.some((f) => f.lit && Math.hypot(f.x - state.player.x, f.y - state.player.y) < dist);
  return [
    {
      name: 'Torch', gives: 'torch', cost: { wood: 2, fiber: 1 },
      costText: '2 Wood + 1 Fiber',
      canCraft: (s) => afford(s, { wood: 2, fiber: 1 }),
    },
    {
      name: 'Campfire', gives: 'campfire', cost: { wood: 5, stone: 3 },
      costText: '5 Wood + 3 Stone',
      canCraft: (s) => afford(s, { wood: 5, stone: 3 }),
    },
    {
      name: 'Spear', gives: 'spear', cost: { wood: 3, stone: 2 },
      costText: '3 Wood + 2 Stone',
      canCraft: (s) => afford(s, { wood: 3, stone: 2 }),
    },
    {
      name: 'Cooked Meal', gives: 'meal', cost: { berry: 3 },
      costText: '3 Berry · needs a lit fire',
      canCraft: (s) => afford(s, { berry: 3 }) && nearFire(s, 340),
    },
  ];
}

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // A private window is fine: the best score is a nicety, not the game.
  }
}

function makeState(seed) {
  const rng = makeRng(seed);
  const world = generateWorld(seed);
  return {
    seed,
    rng,
    world,
    mode: 'title', // title | playing | paused | over
    time: 0, // render clock, always runs (title blink, flame flicker)
    cycleT: 8, // seconds into the 120-second day/night cycle
    day: 1,
    score: 0,
    best: loadBest(),
    kills: 0,
    gathered: 0,
    survivalT: 0,
    player: makePlayer(SPAWN.x, SPAWN.y),
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, torch: 0, campfire: 0, spear: 0, meal: 0 },
    fires: [],
    wolves: [],
    floats: [],
    gather: null,
    craftOpen: false,
    muted: false,
    nightAlpha: 0,
    nightSpawned: false,
    cam: { x: 0, y: 0 },
    recipes: makeRecipes(),
    ui: { slots: [], craftBtn: null, panelBtns: [], muteBtn: null },
    frozen: false, // screenshot mode: render the scene, run no gameplay
  };
}

function addFloat(state, x, y, text, color = '#fff') {
  state.floats.push({ x, y, text, color, life: 1.1 });
  if (state.floats.length > 24) state.floats.shift();
}

function nightAlphaFor(cycleT) {
  if (cycleT < 60) return 0;
  if (cycleT < 65) return ((cycleT - 60) / 5) * NIGHT_ALPHA;
  if (cycleT < 115) return NIGHT_ALPHA;
  return ((120 - cycleT) / 5) * NIGHT_ALPHA;
}

function startNight(state) {
  const count = wolvesForNight(state.day);
  for (let i = 0; i < count; i++) {
    const p = wolfSpawnPoint(state.player, state.rng);
    state.wolves.push(makeWolf(p.x, p.y, state.day));
  }
  state.nightSpawned = true;
  sfx.howl();
  addFloat(state, state.player.x, state.player.y - 40, `Night ${state.day} — ${count} wolves hunt`, '#c9a7ff');
}

function startDawn(state) {
  state.day += 1;
  state.cycleT -= DAY_LENGTH;
  state.nightSpawned = false;
  for (const wolf of state.wolves) wolf.state = 'leaving';
  sfx.dawn();
  addFloat(state, state.player.x, state.player.y - 40, `Dawn of Day ${state.day}`, '#ffe9a3');
}

function gameOver(state) {
  state.mode = 'over';
  state.craftOpen = false;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
}

function restart(state, seed) {
  const fresh = makeState(seed ?? Math.floor(Math.random() * 1e9));
  Object.assign(state, fresh, { mode: 'playing', best: Math.max(state.best, fresh.best) });
}

function tryCraft(state, index) {
  const recipe = state.recipes[index];
  if (!recipe || !recipe.canCraft(state)) return;
  for (const [k, v] of Object.entries(recipe.cost)) state.inv[k] -= v;
  state.inv[recipe.gives] += 1;
  state.score += 10;
  sfx.craft();
  addFloat(state, state.player.x, state.player.y - 44, `Crafted ${recipe.name}  +10`, '#ffd23e');
}

function eatBerry(state) {
  if (state.inv.berry <= 0) return;
  state.inv.berry -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 25);
  sfx.eat();
  addFloat(state, state.player.x, state.player.y - 44, '+25 Hunger', '#ff9a7a');
}

function eatMeal(state) {
  if (state.inv.meal <= 0) return;
  state.inv.meal -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 60);
  state.player.hp = Math.min(100, state.player.hp + 10);
  sfx.eat();
  addFloat(state, state.player.x, state.player.y - 44, '+60 Hunger  +10 HP', '#ff9a7a');
}

function placeFire(state) {
  if (state.inv.campfire <= 0) return;
  state.inv.campfire -= 1;
  const p = state.player;
  state.fires.push({ x: p.x + 24 * p.facing, y: p.y + 34, lit: true });
  sfx.place();
  addFloat(state, p.x, p.y - 44, 'Campfire lit — wolves keep away', '#ffb347');
}

function swingSpear(state, angle) {
  const p = state.player;
  if (state.inv.spear <= 0 || p.swingCd > 0) return;
  p.swingT = 0.32;
  p.swingCd = 0.45;
  p.swingAngle = angle;
  sfx.swing();
  const hits = spearHits(p, state.wolves, 74, 1.0);
  for (const wolf of hits) {
    wolf.hp -= 1;
    wolf.flashT = 0.25;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y) || 1;
    wolf.knockX = ((wolf.x - p.x) / d) * 420;
    wolf.knockY = ((wolf.y - p.y) / d) * 420;
    if (wolf.hp <= 0) {
      state.wolves.splice(state.wolves.indexOf(wolf), 1);
      state.kills += 1;
      state.score += 25;
      sfx.kill();
      addFloat(state, wolf.x, wolf.y - 30, '+25  Wolf down!', '#ffd23e');
    } else {
      addFloat(state, wolf.x, wolf.y - 30, 'Hit!', '#fff');
    }
  }
}

function finishGather(state, node) {
  const def = NODE_DEFS[node.kind];
  for (const [k, v] of Object.entries(def.yields)) {
    state.inv[k] += v;
    addFloat(state, node.x, node.y - 30, `+${v} ${k[0].toUpperCase() + k.slice(1)}`, '#b8e986');
  }
  state.gathered += 1;
  state.score += 1;
  node.charges -= 1;
  if (node.charges <= 0) node.regrow = 45;
  sfx.pickup();
  state.gather = null;
}

// ---- per-frame update ---------------------------------------------------------

function update(state, input, dt) {
  const p = state.player;
  p.swingT = Math.max(0, p.swingT - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);

  // Movement: WASD or arrows, one speed in every direction.
  let mx = 0;
  let my = 0;
  if (input.held('w', 'ArrowUp')) my -= 1;
  if (input.held('s', 'ArrowDown')) my += 1;
  if (input.held('a', 'ArrowLeft')) mx -= 1;
  if (input.held('d', 'ArrowRight')) mx += 1;
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (len > 0) {
    mx /= len;
    my /= len;
    p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W - PLAYER_RADIUS, p.x + mx * PLAYER_SPEED * dt));
    p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H - PLAYER_RADIUS, p.y + my * PLAYER_SPEED * dt));
    p.walkPhase += dt * 11;
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
  }

  // Camera follows the player, clamped to the valley.
  state.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2));
  state.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2));

  // The day/night clock and its two transitions.
  const wasNight = state.cycleT >= 60;
  state.cycleT += dt;
  if (state.cycleT >= DAY_LENGTH) startDawn(state);
  const isNight = state.cycleT >= 60;
  if (isNight && !wasNight && !state.nightSpawned) startNight(state);
  state.nightAlpha = nightAlphaFor(state.cycleT);

  // Hunger drains; an empty belly drains health; a full one mends it by day.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) p.hp -= 2.5 * dt;
  else if (p.hunger > 60 && !isNight) p.hp = Math.min(100, p.hp + 1.5 * dt);
  if (p.hp <= 0) {
    p.hp = 0;
    gameOver(state);
    return;
  }

  // Surviving pays: one point every ten seconds on your feet.
  state.survivalT += dt;
  if (state.survivalT >= 10) {
    state.survivalT -= 10;
    state.score += 1;
  }

  // Node regrowth.
  for (const node of state.world.nodes) {
    if (node.charges <= 0) {
      node.regrow -= dt;
      if (node.regrow <= 0) node.charges = NODE_DEFS[node.kind].max;
    }
  }

  // Gathering: hold E near a node, or click a node within reach; each
  // yield takes 0.5s. A click-gather runs on its own; a key-gather stops
  // the moment E is released or the player walks away.
  const near = nearestNode(state.world.nodes, p.x, p.y, 88);
  if (state.gather) {
    const g = state.gather;
    const inReach = Math.hypot(g.node.x - p.x, g.node.y - p.y) <= 120;
    const stillHeld = !g.byKey || input.held('e');
    if (!inReach || !stillHeld || g.node.charges <= 0) {
      state.gather = null;
    } else {
      g.t += dt;
      if (g.t >= g.need) finishGather(state, g.node);
    }
  } else if (input.held('e') && near) {
    state.gather = { node: near, t: 0, need: 0.5, byKey: true };
    sfx.chop();
  }

  // Wolves.
  for (const wolf of [...state.wolves]) {
    stepWolf(wolf, dt, p, state.fires, (dmg) => {
      p.hp -= dmg;
      p.hurtT = 0.7;
      sfx.bite();
      addFloat(state, p.x, p.y - 40, `-${dmg} HP`, '#ff6b5e');
      if (p.hp <= 0) {
        p.hp = 0;
        gameOver(state);
      }
    });
    if (wolf.state === 'leaving' && Math.hypot(wolf.x - p.x, wolf.y - p.y) > 1050) {
      state.wolves.splice(state.wolves.indexOf(wolf), 1);
    }
  }

  // Floating text fades.
  for (const f of [...state.floats]) {
    f.life -= dt;
    if (f.life <= 0) state.floats.splice(state.floats.indexOf(f), 1);
  }

  // One-shot keys.
  if (input.wasPressed('c')) {
    state.craftOpen = !state.craftOpen;
    sfx.click();
  }
  if (input.wasPressed('f')) placeFire(state);
  if (input.wasPressed('q')) eatBerry(state);
  if (input.wasPressed('r')) eatMeal(state);
  if (input.wasPressed('m')) {
    state.muted = sfx.toggleMute();
  }
  if (input.wasPressed('p') || input.wasPressed('Escape')) {
    state.mode = 'paused';
    state.craftOpen = false;
    sfx.click();
  }
  if (state.craftOpen) {
    for (let i = 0; i < 4; i++) {
      if (input.wasPressed(String(i + 1))) tryCraft(state, i);
    }
  }
  if (input.wasPressed(' ')) {
    const m = input.mouse;
    const wx = m.x + state.cam.x;
    const wy = m.y + state.cam.y;
    swingSpear(state, Math.atan2(wy - p.y, wx - p.x));
  }

  // Mouse clicks: UI first, then the world.
  if (input.wasClicked()) {
    const m = input.mouse;
    const ui = state.ui;
    if (ui.muteBtn && m.x >= ui.muteBtn.x && m.x <= ui.muteBtn.x + ui.muteBtn.w && m.y >= ui.muteBtn.y && m.y <= ui.muteBtn.y + ui.muteBtn.h) {
      state.muted = sfx.toggleMute();
    } else if (ui.craftBtn && m.x >= ui.craftBtn.x && m.x <= ui.craftBtn.x + ui.craftBtn.w && m.y >= ui.craftBtn.y && m.y <= ui.craftBtn.y + ui.craftBtn.h) {
      state.craftOpen = !state.craftOpen;
      sfx.click();
    } else if (state.craftOpen && ui.panelBtns.some((b) => m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h)) {
      const b = ui.panelBtns.find((bb) => m.x >= bb.x && m.x <= bb.x + bb.w && m.y >= bb.y && m.y <= bb.y + bb.h);
      tryCraft(state, b.index);
    } else if (ui.slots.some((s) => m.x >= s.x && m.x <= s.x + s.w && m.y >= s.y && m.y <= s.y + s.h)) {
      const slot = ui.slots.find((s) => m.x >= s.x && m.x <= s.x + s.w && m.y >= s.y && m.y <= s.y + s.h);
      if (slot.key === 'berry') eatBerry(state);
      else if (slot.key === 'meal') eatMeal(state);
      else sfx.click();
    } else {
      // A world click: gather a node in reach, else swing the spear at it.
      const wx = m.x + state.cam.x;
      const wy = m.y + state.cam.y;
      const node = nearestNode(state.world.nodes, wx, wy, 60);
      if (node && Math.hypot(node.x - p.x, node.y - p.y) < 120) {
        state.gather = { node, t: 0, need: 0.5, byKey: false };
        sfx.chop();
      } else if (state.inv.spear > 0) {
        swingSpear(state, Math.atan2(wy - p.y, wx - p.x));
      }
    }
  }
}

// ---- boot and loop ---------------------------------------------------------------

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const nightCanvas = createNightCanvas();
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed') || 1);
  const shot = params.get('shot');
  const state = makeState(seed);
  const input = new Input(canvas);
  window.__ashen = state; // for a quick look while play-testing

  if (shot) {
    setupShot(state, shot);
    state.frozen = true;
    state.mode = shot === 'start' ? 'title' : 'playing';
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    state.time += dt;

    if (!state.frozen) {
      if (state.mode === 'title') {
        if (input.wasPressed('Enter') || input.wasClicked()) {
          sfx.unlock();
          state.mode = 'playing';
          sfx.click();
        }
      } else if (state.mode === 'playing') {
        update(state, input, dt);
      } else if (state.mode === 'paused') {
        if (input.wasPressed('p') || input.wasPressed('Escape')) {
          state.mode = 'playing';
          sfx.click();
        }
      } else if (state.mode === 'over') {
        if (input.wasPressed('r')) restart(state);
      }
    }

    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (state.mode === 'title') {
      // The title shows the valley behind it, mid-morning.
      state.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, SPAWN.x - VIEW_W / 2));
      state.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, SPAWN.y - VIEW_H / 2));
      drawGame(ctx, nightCanvas, state, state.time);
      drawTitle(ctx, state);
    } else {
      drawGame(ctx, nightCanvas, state, state.time);
      state.ui = drawHud(ctx, state);
      if (state.mode === 'paused') drawPaused(ctx);
      if (state.mode === 'over') drawGameOver(ctx, state);
    }
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
