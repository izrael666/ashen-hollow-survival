// All drawing for Ashen Hollow: the valley, its nodes and creatures, the
// night darkness (cut on an offscreen canvas so the game art survives),
// the HUD, the inventory bar laid out with measureText, and the screens.
import { NODE_DEFS, WORLD_W, WORLD_H } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const FONT = "'Georgia', 'Times New Roman', serif";

// ---- small drawing helpers -------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

// One mini icon per inventory item, drawn with plain canvas shapes.
export function drawIcon(ctx, key, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2;
  if (key === 'wood') {
    ctx.fillStyle = '#8a5a2b';
    ctx.strokeStyle = '#5d3a17';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.55, s * 0.3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c89b62';
    ctx.beginPath();
    ctx.ellipse(s * 0.28, -s * 0.16, s * 0.2, s * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'stone') {
    ctx.fillStyle = '#8d8d94';
    ctx.strokeStyle = '#55555c';
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, s * 0.3);
    ctx.lineTo(-s * 0.3, -s * 0.35);
    ctx.lineTo(s * 0.25, -s * 0.4);
    ctx.lineTo(s * 0.5, s * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (key === 'berry') {
    ctx.fillStyle = '#c22e4a';
    ctx.strokeStyle = '#7d1226';
    for (const [dx, dy] of [[-0.22, 0.1], [0.22, 0.12], [0, -0.28]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, s * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.3);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.55, s * 0.5, -s * 0.4);
    ctx.stroke();
  } else if (key === 'fiber') {
    ctx.strokeStyle = '#7fb069';
    ctx.lineWidth = 2.5;
    for (const dx of [-0.35, -0.12, 0.12, 0.35]) {
      ctx.beginPath();
      ctx.moveTo(dx * s, s * 0.4);
      ctx.quadraticCurveTo(dx * s + s * 0.15, 0, dx * s - s * 0.05, -s * 0.45);
      ctx.stroke();
    }
  } else if (key === 'torch') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.5);
    ctx.lineTo(0, -s * 0.05);
    ctx.stroke();
    flame(ctx, 0, -s * 0.35, s * 0.45);
  } else if (key === 'campfire') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.35);
    ctx.lineTo(s * 0.4, -s * 0.1);
    ctx.moveTo(s * 0.4, s * 0.35);
    ctx.lineTo(-s * 0.4, -s * 0.1);
    ctx.stroke();
    flame(ctx, 0, -s * 0.15, s * 0.5);
  } else if (key === 'spear') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.45);
    ctx.lineTo(s * 0.3, -s * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.strokeStyle = '#7a7e88';
    ctx.beginPath();
    ctx.moveTo(s * 0.3, -s * 0.3);
    ctx.lineTo(s * 0.55, -s * 0.55);
    ctx.lineTo(s * 0.15, -s * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (key === 'meal') {
    ctx.fillStyle = '#d8c49a';
    ctx.strokeStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.arc(0, s * 0.05, s * 0.45, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c22e4a';
    ctx.beginPath();
    ctx.arc(-s * 0.15, -s * 0.1, s * 0.14, 0, Math.PI * 2);
    ctx.arc(s * 0.18, -s * 0.12, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function flame(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, '#ffe08a');
  g.addColorStop(0.5, '#ff9a2e');
  g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---- the world -------------------------------------------------------------

function drawGround(ctx, cam, world, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#2c4a22');
  g.addColorStop(1, '#223d1b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mown patches of lighter grass for texture.
  ctx.fillStyle = 'rgba(255,255,200,0.04)';
  for (let i = 0; i < 26; i++) {
    const px = ((i * 397) % WORLD_W) - cam.x;
    const py = ((i * 631) % WORLD_H) - cam.y;
    ctx.beginPath();
    ctx.ellipse(px, py, 120, 70, (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The pond: blue water with a sandy rim and a slow shimmer.
  const p = world.pond;
  const px = p.x - cam.x;
  const py = p.y - cam.y;
  ctx.fillStyle = '#c9b078';
  ctx.beginPath();
  ctx.ellipse(px, py, p.rx + 10, p.ry + 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7d9e';
  ctx.beginPath();
  ctx.ellipse(px, py, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, py, p.rx * 0.7, p.ry * 0.6, 0, t * 0.4, t * 0.4 + 4.2);
  ctx.stroke();
  // Decoration: tufts, flowers, pebbles.
  for (const d of world.decor) {
    const dx = d.x - cam.x;
    const dy = d.y - cam.y;
    if (dx < -20 || dx > VIEW_W + 20 || dy < -20 || dy > VIEW_H + 20) continue;
    if (d.kind === 'tuft') {
      ctx.strokeStyle = '#4a7a35';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx - 6 * d.s, dy);
      ctx.lineTo(dx - 7 * d.s, dy - 10 * d.s);
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx, dy - 12 * d.s);
      ctx.moveTo(dx + 6 * d.s, dy);
      ctx.lineTo(dx + 7 * d.s, dy - 10 * d.s);
      ctx.stroke();
    } else if (d.kind === 'flower') {
      const cols = ['#e8e36a', '#e89ac0', '#ffffff'];
      ctx.fillStyle = cols[d.tone];
      ctx.beginPath();
      ctx.arc(dx, dy - 4 * d.s, 3.5 * d.s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7d7d72';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 5 * d.s, 3.5 * d.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // World edge: a dark tree line so the clearing reads as a place.
  ctx.strokeStyle = '#1a2f16';
  ctx.lineWidth = 26;
  ctx.strokeRect(-cam.x - 13, -cam.y - 13, WORLD_W + 26, WORLD_H + 26);
}

function drawNode(ctx, node, cam, t) {
  const x = node.x - cam.x;
  const y = node.y - cam.y;
  if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) return;
  const empty = node.charges <= 0;
  ctx.save();
  ctx.globalAlpha = empty ? 0.45 : 1;
  if (node.kind === 'tree') {
    const sway = Math.sin(t * 1.2 + node.sway) * 0.03;
    ctx.fillStyle = '#5d3a17';
    ctx.fillRect(x - 5, y - 6, 10, 26);
    ctx.fillStyle = '#2e6b2a';
    ctx.beginPath();
    ctx.moveTo(x - 26, y - 4);
    ctx.lineTo(x + sway * 40, y - 62);
    ctx.lineTo(x + 26, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a8a34';
    ctx.beginPath();
    ctx.moveTo(x - 19, y - 26);
    ctx.lineTo(x + sway * 40, y - 78);
    ctx.lineTo(x + 19, y - 26);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === 'rock') {
    ctx.fillStyle = '#8d8d94';
    ctx.strokeStyle = '#55555c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 22, y + 10);
    ctx.lineTo(x - 14, y - 18);
    ctx.lineTo(x + 12, y - 22);
    ctx.lineTo(x + 24, y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (node.kind === 'bush') {
    ctx.fillStyle = '#2e6b2a';
    ctx.beginPath();
    ctx.arc(x - 12, y, 14, 0, Math.PI * 2);
    ctx.arc(x + 12, y, 14, 0, Math.PI * 2);
    ctx.arc(x, y - 10, 15, 0, Math.PI * 2);
    ctx.fill();
    if (!empty) {
      ctx.fillStyle = '#c22e4a';
      for (const [dx, dy] of [[-10, -4], [6, -12], [12, 2], [-2, 4]]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Tall grass tuft.
    ctx.strokeStyle = '#7fb069';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const dx of [-14, -5, 5, 14]) {
      ctx.moveTo(x + dx, y + 8);
      ctx.quadraticCurveTo(x + dx + 4, y - 12, x + dx - 2, y - 26);
    }
    ctx.stroke();
  }
  ctx.restore();
  if (!empty) {
    // Charges as small dots under the node.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < node.charges; i++) {
      ctx.beginPath();
      ctx.arc(x - (node.charges - 1) * 5 + i * 10, y + 24, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFire(ctx, fire, cam, t) {
  const x = fire.x - cam.x;
  const y = fire.y - cam.y;
  const flick = Math.sin(t * 9 + fire.x) * 0.15 + Math.sin(t * 13.7) * 0.1;
  const glow = ctx.createRadialGradient(x, y - 10, 4, x, y - 10, 90);
  glow.addColorStop(0, 'rgba(255,170,60,0.35)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 10, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 8);
  ctx.lineTo(x + 18, y - 6);
  ctx.moveTo(x + 18, y + 8);
  ctx.lineTo(x - 18, y - 6);
  ctx.stroke();
  flame(ctx, x, y - 12, 22 + flick * 14);
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, cam, t, hasSpear) {
  const x = player.x - cam.x;
  const y = player.y - cam.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : Math.sin(t * 2) * 0.8;
  ctx.save();
  if (player.hurtT > 0) {
    ctx.shadowColor = '#ff2222';
    ctx.shadowBlur = 18;
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: a hooded survivor in a green cloak.
  ctx.fillStyle = '#3f6b34';
  ctx.beginPath();
  ctx.moveTo(x - 11, y + 16);
  ctx.quadraticCurveTo(x - 13, y - 6, x, y - 10 + bob * 0.4);
  ctx.quadraticCurveTo(x + 13, y - 6, x + 11, y + 16);
  ctx.closePath();
  ctx.fill();
  // Hooded head.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x, y - 16 + bob * 0.4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e5230';
  ctx.beginPath();
  ctx.arc(x, y - 18 + bob * 0.4, 10, Math.PI, 0);
  ctx.fill();
  // Spear in hand, raised while swinging.
  if (hasSpear) {
    const ang = player.swingT > 0 ? player.swingAngle : -0.7 * player.facing;
    ctx.save();
    ctx.translate(x + 10 * player.facing, y - 2);
    ctx.rotate(ang);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(20, -14);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(20, -14);
    ctx.lineTo(30, -22);
    ctx.lineTo(24, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Swing arc flash.
  if (player.swingT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 62, player.swingAngle - 0.9, player.swingAngle + 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWolf(ctx, wolf, cam, t) {
  const x = wolf.x - cam.x;
  const y = wolf.y - cam.y;
  const dir = wolf.facing || 1;
  const run = Math.sin(t * 10 + wolf.howlT * 3) * 2;
  ctx.save();
  if (wolf.flashT > 0) ctx.globalAlpha = 0.6;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.flashT > 0 ? '#d8d8d8' : '#5a5a62';
  // Body and head, facing the player side.
  ctx.beginPath();
  ctx.ellipse(x, y + run * 0.3, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  const hx = x + 20 * dir;
  ctx.beginPath();
  ctx.moveTo(hx - 8, y - 8);
  ctx.lineTo(hx - 2, y - 20);
  ctx.lineTo(hx + 4, y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(hx + 4, y - 6, 9, 0, Math.PI * 2);
  ctx.fill();
  // Snout and glowing eyes.
  ctx.fillStyle = '#3a3a42';
  ctx.beginPath();
  ctx.moveTo(hx + 8, y - 8);
  ctx.lineTo(hx + 18, y - 3);
  ctx.lineTo(hx + 8, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(hx + 5, y - 8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#5a5a62';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 2);
  ctx.quadraticCurveTo(x - 30, y - 8 + run, x - 28, y + 4);
  ctx.stroke();
  ctx.restore();
  // Health pips above a hurt wolf.
  if (wolf.hp < 2) {
    ctx.fillStyle = '#ff4444';
    for (let i = 0; i < wolf.hp; i++) ctx.fillRect(x - 10 + i * 11, y - 34, 9, 4);
  }
}

// ---- night darkness --------------------------------------------------------
// The darkness is painted on an offscreen canvas and holes are punched in
// it with destination-out, so the game art underneath is never erased.
export function createNightCanvas() {
  const c = document.createElement('canvas');
  c.width = VIEW_W;
  c.height = VIEW_H;
  return c;
}

export function drawNight(ctx, nightCanvas, state, cam) {
  const nctx = nightCanvas.getContext('2d');
  nctx.globalCompositeOperation = 'source-over';
  nctx.clearRect(0, 0, VIEW_W, VIEW_H);
  nctx.fillStyle = `rgba(4, 7, 20, ${state.nightAlpha})`;
  nctx.fillRect(0, 0, VIEW_W, VIEW_H);
  nctx.globalCompositeOperation = 'destination-out';
  const hole = (sx, sy, r, strength) => {
    const g = nctx.createRadialGradient(sx, sy, 4, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.7, `rgba(0,0,0,${strength * 0.7})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    nctx.fillStyle = g;
    nctx.beginPath();
    nctx.arc(sx, sy, r, 0, Math.PI * 2);
    nctx.fill();
  };
  for (const fire of state.fires) {
    if (fire.lit) hole(fire.x - cam.x, fire.y - 10 - cam.y, 270, 0.96);
  }
  if (state.inv.torch > 0) {
    hole(state.player.x - cam.x, state.player.y - cam.y, 165, 0.9);
  }
  hole(state.player.x - cam.x, state.player.y - cam.y, 70, 0.55);
  ctx.drawImage(nightCanvas, 0, 0);
}

// ---- the whole scene ---------------------------------------------------------

export function drawGame(ctx, nightCanvas, state, t) {
  const { cam } = state;
  drawGround(ctx, cam, state.world, t);
  // Depth sort: nodes, fires, wolves and the player by their y.
  const drawables = [];
  for (const node of state.world.nodes) drawables.push({ y: node.y, kind: 'node', node });
  for (const fire of state.fires) drawables.push({ y: fire.y, kind: 'fire', fire });
  for (const wolf of state.wolves) drawables.push({ y: wolf.y, kind: 'wolf', wolf });
  drawables.push({ y: state.player.y, kind: 'player' });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) {
    if (d.kind === 'node') drawNode(ctx, d.node, cam, t);
    else if (d.kind === 'fire') drawFire(ctx, d.fire, cam, t);
    else if (d.kind === 'wolf') drawWolf(ctx, d.wolf, cam, t);
    else drawPlayer(ctx, state.player, cam, t, state.inv.spear > 0);
  }
  // Gather progress ring above the node being worked.
  if (state.gather) {
    const g = state.gather;
    const gx = g.node.x - cam.x;
    const gy = g.node.y - cam.y - 46;
    const frac = g.t / g.need;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(gx, gy, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(gx, gy, 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(NODE_DEFS[g.node.kind].label, gx, gy - 22);
  }
  // Floating pickup / damage text.
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / 1.1);
    ctx.fillStyle = f.color;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y - (1.1 - f.life) * 34);
  }
  ctx.globalAlpha = 1;
  if (state.nightAlpha > 0.01) drawNight(ctx, nightCanvas, state, cam);
  // Hurt vignette after a bite.
  if (state.player.hurtT > 0) {
    const v = ctx.createRadialGradient(640, 360, 240, 640, 360, 720);
    v.addColorStop(0, 'rgba(255,0,0,0)');
    v.addColorStop(1, `rgba(255,0,0,${0.35 * state.player.hurtT})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ---- HUD ---------------------------------------------------------------------

const INV_ORDER = [
  ['wood', 'Wood'],
  ['stone', 'Stone'],
  ['berry', 'Berry'],
  ['fiber', 'Fiber'],
  ['torch', 'Torch'],
  ['campfire', 'Campfire'],
  ['spear', 'Spear'],
  ['meal', 'Meal'],
];

// The inventory bar is measured, never guessed: each slot is as wide as its
// label and count need, so nothing ever overlaps.
export function drawHud(ctx, state) {
  const ui = { slots: [], craftBtn: null, panelBtns: [], muteBtn: null };
  const p = state.player;
  const isNight = state.cycleT >= 60;
  // Top-left vitals.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  bar(ctx, 18, 18, 220, 18, p.hp / 100, '#c0392b', `HP ${Math.ceil(p.hp)}`);
  bar(ctx, 18, 44, 220, 18, p.hunger / 100, '#d68910', `Hunger ${Math.ceil(p.hunger)}`);
  // Top-centre day clock.
  const cycFrac = state.cycleT / 120;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 500, 14, 280, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${state.day} — ${isNight ? 'Night' : 'Day'}`, 640, 36);
  ctx.fillStyle = '#333';
  ctx.fillRect(516, 48, 248, 8);
  ctx.fillStyle = isNight ? '#7a6fd0' : '#f5c542';
  ctx.fillRect(516, 48, 248 * cycFrac, 8);
  ctx.fillStyle = isNight ? '#b8aee8' : '#ffe9a3';
  ctx.beginPath();
  ctx.arc(524 + 232 * cycFrac, 52, 7, 0, Math.PI * 2);
  ctx.fill();
  // Top-right score.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, 1030, 14, 232, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`Score ${state.score}`, 1246, 36);
  ctx.fillStyle = '#ffd23e';
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`Best ${state.best}`, 1246, 56);
  // Bottom inventory bar, measured slot by slot.
  ctx.font = `12px ${FONT}`;
  const slotH = 52;
  const y = VIEW_H - slotH - 12;
  const widths = INV_ORDER.map(([key, label]) => {
    const lw = Math.max(ctx.measureText(label).width, ctx.measureText(`x${state.inv[key]}`).width);
    return Math.ceil(lw) + 44;
  });
  const gap = 6;
  const totalW = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
  let sx = Math.round((VIEW_W - totalW) / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, sx - 8, y - 6, totalW + 16, slotH + 12, 10);
  ctx.fill();
  INV_ORDER.forEach(([key, label], i) => {
    const w = widths[i];
    const cx = sx + w / 2;
    ctx.fillStyle = state.inv[key] > 0 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, sx + 1, y + 1, w - 2, slotH - 2, 7);
    ctx.fill();
    drawIcon(ctx, key, sx + 16, y + slotH / 2, 15);
    ctx.fillStyle = state.inv[key] > 0 ? '#fff' : '#999';
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(label, sx + 30, y + 22);
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`x${state.inv[key]}`, sx + 30, y + 40);
    ui.slots.push({ key, x: sx, y, w, h: slotH });
    sx += w + gap;
  });
  // Bottom-right hint buttons.
  ctx.textAlign = 'right';
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('WASD move · E gather · Space attack · C craft · F place fire · Q eat berry · R eat meal · P pause · M mute', 1262, VIEW_H - 74);
  // Craft toggle button above the hints.
  const cb = { x: 1150, y: VIEW_H - 132, w: 112, h: 34 };
  ctx.fillStyle = state.craftOpen ? '#d68910' : 'rgba(0,0,0,0.6)';
  roundRect(ctx, cb.x, cb.y, cb.w, cb.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Craft [C]', cb.x + cb.w / 2, cb.y + 22);
  ui.craftBtn = cb;
  // Mute button, top-right under the score.
  const mb = { x: 1236, y: 76, w: 26, h: 26 };
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, mb.x, mb.y, mb.w, mb.h, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `14px ${FONT}`;
  ctx.fillText(state.muted ? '✕' : '♪', mb.x + 13, mb.y + 18);
  ui.muteBtn = mb;
  // Crafting panel: 252px tall, four recipes, room for every button.
  if (state.craftOpen) {
    const px = VIEW_W - 330;
    const py = 110;
    const pw = 310;
    const ph = 252;
    ctx.fillStyle = 'rgba(12,16,12,0.92)';
    roundRect(ctx, px, py, pw, ph, 10);
    ctx.fill();
    ctx.strokeStyle = '#d68910';
    ctx.lineWidth = 2;
    roundRect(ctx, px, py, pw, ph, 10);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Crafting', px + 16, py + 26);
    ctx.fillStyle = '#ccc';
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Keys 1–4 craft · Cooked Meal needs a lit fire', px + 16, py + 44);
    state.recipes.forEach((r, i) => {
      const ry = py + 56 + i * 48;
      const can = r.canCraft(state);
      drawIcon(ctx, r.gives, px + 24, ry + 20, 15);
      ctx.fillStyle = can ? '#fff' : '#888';
      ctx.font = `bold 14px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(r.name, px + 46, ry + 16);
      ctx.fillStyle = '#bbb';
      ctx.font = `12px ${FONT}`;
      ctx.fillText(r.costText, px + 46, ry + 34);
      const btn = { x: px + pw - 82, y: ry + 4, w: 66, h: 32 };
      ctx.fillStyle = can ? '#2e7d32' : '#444';
      roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 6);
      ctx.fill();
      ctx.fillStyle = can ? '#fff' : '#999';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Craft', btn.x + btn.w / 2, btn.y + 21);
      ui.panelBtns.push({ index: i, ...btn });
    });
  }
  return ui;
}

// ---- screens -------------------------------------------------------------------

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(4, 8, 14, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawTitle(ctx, state) {
  dim(ctx, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('ASHEN HOLLOW', 640, 190);
  ctx.fillStyle = '#fff';
  ctx.font = `italic 22px ${FONT}`;
  ctx.fillText('Survive the nights. Gather by day, craft by firelight.', 640, 232);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#ddd';
  const lines = [
    'WASD / Arrows — move      E or click — gather wood, stone, berries, fiber',
    'C — crafting: torch, campfire, spear, cooked meal      F — place a campfire',
    'Space or click — spear attack (2 hits kill a wolf)      Q — eat a berry, R — eat a meal',
    'Wolves hunt every night and fear firelight. Hunger drains your health — eat.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 28));
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 22px ${FONT}`;
  const blink = Math.floor(state.time * 1.6) % 2 === 0;
  if (blink) ctx.fillText('Press ENTER or click to play', 640, 460);
  if (state.best > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`Best score: ${state.best}`, 640, 500);
  }
  ctx.fillStyle = '#999';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('An original survival game. No network, no downloads — just you, the valley, and the wolves.', 640, 660);
}

export function drawPaused(ctx) {
  dim(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('Paused', 640, 340);
  ctx.font = `18px ${FONT}`;
  ctx.fillText('Press P to keep surviving', 640, 380);
}

export function drawGameOver(ctx, state) {
  dim(ctx, 0.78);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText('The night took you', 640, 260);
  ctx.fillStyle = '#fff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`You survived ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'} and killed ${state.kills} ${state.kills === 1 ? 'wolf' : 'wolves'}.`, 640, 320);
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`Score ${state.score}   ·   Best ${state.best}`, 640, 370);
  ctx.fillStyle = '#fff';
  ctx.font = `18px ${FONT}`;
  ctx.fillText('Press R to try again', 640, 430);
}
