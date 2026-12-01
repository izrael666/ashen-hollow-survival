// The living things of Ashen Hollow: the survivor and the wolves.
// Wolves spawn each night, chase the survivor, and keep their distance
// from a lit campfire. Two spear swings kill one.
import { WORLD_W, WORLD_H } from './world.js';

export const PLAYER_SPEED = 230;
export const PLAYER_RADIUS = 16;

export function makePlayer(x, y) {
  return {
    x,
    y,
    hp: 100,
    hunger: 100,
    facing: 1, // 1 right, -1 left
    moving: false,
    walkPhase: 0,
    swingT: 0, // seconds left of the spear swing animation
    swingCd: 0, // cooldown before the next swing
    swingAngle: 0,
    hurtT: 0, // red flash timer after a bite
    fire: null, // the campfire the player stands near, if any
  };
}

export function makeWolf(x, y, day) {
  return {
    x,
    y,
    hp: 2,
    speed: Math.min(165 + day * 6, 205),
    biteCd: 0,
    state: 'hunt', // hunt | flee | leaving
    howlT: 0,
    flashT: 0, // white flash timer after a spear hit
    facing: 1, // 1 right, -1 left: which way the wolf runs
    knockX: 0,
    knockY: 0,
  };
}

// How many wolves the night of `day` brings: two on the first night,
// one more each night after, never more than six.
export function wolvesForNight(day) {
  return Math.min(2 + (day - 1), 6);
}

// Spawn points: around the player, just past the edge of the screen.
export function wolfSpawnPoint(player, rng) {
  const a = rng.range(0, Math.PI * 2);
  const d = rng.range(720, 860);
  return {
    x: Math.max(60, Math.min(WORLD_W - 60, player.x + Math.cos(a) * d)),
    y: Math.max(60, Math.min(WORLD_H - 60, player.y + Math.sin(a) * d)),
  };
}

// One wolf's step: chase the player, shy away from lit fires, bite close up.
export function stepWolf(wolf, dt, player, fires, onBite) {
  wolf.biteCd = Math.max(0, wolf.biteCd - dt);
  wolf.flashT = Math.max(0, wolf.flashT - dt);
  wolf.howlT += dt;

  // A lit fire within 250px turns a hunter into a circler: it keeps its
  // distance from the flames while still drifting toward the player.
  let nearFire = null;
  for (const fire of fires) {
    if (!fire.lit) continue;
    if (Math.hypot(wolf.x - fire.x, wolf.y - fire.y) < 250) {
      nearFire = fire;
      break;
    }
  }
  let mx = 0;
  let my = 0;
  if (wolf.state === 'leaving') {
    // Dawn: run for the nearest world edge and despawn there.
    const cx = WORLD_W / 2;
    const cy = WORLD_H / 2;
    const dx = wolf.x - cx;
    const dy = wolf.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    mx = dx / d;
    my = dy / d;
  } else if (nearFire) {
    const dx = wolf.x - nearFire.x;
    const dy = wolf.y - nearFire.y;
    const d = Math.hypot(dx, dy) || 1;
    const px = player.x - wolf.x;
    const py = player.y - wolf.y;
    const pd = Math.hypot(px, py) || 1;
    // Half away from the fire, half toward the player: a wary circle.
    mx = (dx / d) * 0.6 + (px / pd) * 0.4;
    my = (dy / d) * 0.6 + (py / pd) * 0.4;
  } else {
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const d = Math.hypot(dx, dy) || 1;
    mx = dx / d;
    my = dy / d;
  }

  // Knockback from a spear hit decays fast and adds to the step.
  wolf.x += (mx * wolf.speed + wolf.knockX) * dt;
  wolf.y += (my * wolf.speed + wolf.knockY) * dt;
  if (mx !== 0) wolf.facing = mx > 0 ? 1 : -1;
  wolf.knockX *= Math.max(0, 1 - dt * 8);
  wolf.knockY *= Math.max(0, 1 - dt * 8);
  wolf.x = Math.max(30, Math.min(WORLD_W - 30, wolf.x));
  wolf.y = Math.max(30, Math.min(WORLD_H - 30, wolf.y));

  const dist = Math.hypot(player.x - wolf.x, player.y - wolf.y);
  if (wolf.state !== 'leaving' && !nearFire && dist < 36 && wolf.biteCd <= 0) {
    wolf.biteCd = 1.2;
    onBite(8);
  }
  return dist;
}

// A spear swing hits every wolf inside range and in front of the swing.
export function spearHits(player, wolves, range, halfAngle) {
  const hits = [];
  for (const wolf of wolves) {
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > range + 14) continue;
    const ang = Math.atan2(dy, dx);
    let diff = ang - player.swingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) < halfAngle) hits.push(wolf);
  }
  return hits;
}
