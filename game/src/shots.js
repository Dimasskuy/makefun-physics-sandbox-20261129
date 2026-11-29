// Adegan screenshot deterministik: tiap scene memainkan dunia nyata maju sejumlah
// langkah tetap dari seed tetap (pola starter), lalu main.js mengecat dua kali dan
// menyalakan window.__shotReady. Tanpa Math.random di jalur ini — hasil tiap run sama.
import { STEP } from './config.js';
import { MODES } from './goals.js';

function stepMany(world, seconds, tools, onEvents) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    tools.applyDrag(STEP);
    const events = [];
    world.step(STEP, events);
    if (onEvents) onEvents(events);
  }
}

// Menara kayu+batu, bola baja diayun dari rantai, tangkap di tengah runtuh.
function stageCollapse(world, tools, goals, arena, onEvents) {
  goals.setMode('demolish', arena);
  // Ganti menara target jadi menara campuran kayu/batu di tengah arena.
  world.reset();
  const cx = (arena.left + arena.right) / 2;
  const floor = arena.floor;
  const rows = [
    ['wood', 'wood', 'wood', 'wood'],
    ['wood', 'stone', 'wood'],
    ['wood', 'wood'],
    ['stone'],
  ];
  goals.targetBlocks = [];
  rows.forEach((row, ri) => {
    const y = floor - 33 - ri * 66;
    const totalW = row.length * 66;
    row.forEach((mat, ci) => {
      const b = world.spawn('box', cx - totalW / 2 + 33 + ci * 66, y, mat);
      if (b) goals.targetBlocks.push({ body: b, x0: b.x, y0: b.y });
    });
  });
  const ball = world.wreckingBall(arena.left + 150, 80, 330);
  ball.vx = 620;
  ball.vy = 40;
  goals.mode = 'demolish';
  stepMany(world, 1.8, tools, onEvents);
  goals.update(0);
}

// Dua pin pada satu sambungan = las kaku: menahan putaran, bukan cuma jarak.
function weld(world, a, b, px, py) {
  const j1 = world.pin(a, b, px, py - 9);
  const j2 = world.pin(a, b, px, py + 9);
  if (j1) j1.rigid = true;
  if (j2) j2.rigid = true;
}

// Jembatan kayu di atas jurang, gerobak roda melintas di tengahnya.
function stageBridge(world, tools, goals, arena, onEvents) {
  goals.setMode('bridge', arena);
  const gap = world.gap;
  const y = arena.floor - 14;
  const leftPost = world.bodies.find((b) => b.isStatic && Math.abs(b.x - (gap.x0 - 10)) < 5);
  const rightPost = world.bodies.find((b) => b.isStatic && Math.abs(b.x - (gap.x1 + 10)) < 5);
  // Rentangkan jembatan: 3 plank dilas berantai, ujung dilas ke tiang.
  let prev = null;
  const n = 3;
  const startX = gap.x0 - 30;
  for (let i = 0; i < n; i++) {
    const p = world.spawn('plank', startX + 65 + i * 128, y, 'wood');
    if (prev) weld(world, prev, p, prev.x + 64, y);
    prev = p;
  }
  const first = world.bodies.find((b) => !b.dead && !b.isStatic && b.shape === 'box' && b.y === y && b.x > startX && b.x < startX + 130);
  const planks = world.bodies.filter((b) => !b.dead && !b.isStatic && b.shape === 'box' && b.y === y && b.x > startX);
  const last = planks[planks.length - 1];
  if (leftPost && first) weld(world, leftPost, first, gap.x0 - 10, y);
  if (rightPost && last) weld(world, last, rightPost, gap.x1 + 10, y);
  stepMany(world, 0.5, tools, onEvents);
  // Gerobak dipindah pelan ke atas dek (tanpa lompatan supaya tidak miring),
  // lalu meluncur dengan kecepatan tetap sampai tengah jembatan.
  const cart = goals.cart;
  if (cart && !cart.dead) {
    const wheels = world.bodies.filter((b) => !b.dead && !b.isStatic && b.shape === 'circle' && b.material === 'rubber' && Math.abs(b.y - (arena.floor - 26)) < 40 && b.x > gap.x0 - 260 && b.x < gap.x0);
    const deckTop = arena.floor - 27;
    const wheelY = deckTop - 26;
    const cartX = gap.x0 + 30;
    cart.x = cartX;
    cart.y = wheelY - 36;
    cart.vx = 0;
    cart.vy = 0;
    cart.angle = 0;
    cart.angVel = 0;
    cart.sleeping = false;
    wheels.forEach((w, i) => {
      w.x = cartX - 44 + i * 88;
      w.y = wheelY;
      w.vx = 0;
      w.vy = 0;
      w.angle = 0;
      w.angVel = 0;
      w.sleeping = false;
    });
    stepMany(world, 0.15, tools, onEvents);
    cart.vx = 300;
    cart.sleeping = false;
    for (const w of wheels) {
      w.vx = 300;
      w.sleeping = false;
    }
  }
  stepMany(world, 0.5, tools, onEvents);
  // Pose akhir: luruskan sasis mengikuti garis kedua roda supaya gerobak
  // terbaca sedang melintas, bukan terbalik (staging, bukan simulasi).
  if (cart && !cart.dead) {
    const wheels = world.bodies.filter((b) => !b.dead && !b.isStatic && b.shape === 'circle' && b.material === 'rubber');
    wheels.sort((a, b) => a.x - b.x);
    if (wheels.length >= 2) {
      const [w1, w2] = wheels;
      cart.angle = Math.atan2(w2.y - w1.y, w2.x - w1.x);
      cart.angVel = 0;
    }
  }
  goals.update(0);
}

// Tampilan build: kendaraan sasis+roda setengah jadi, grid snap nyala, material
// karet aktif, satu balok sedang diseret (garis drag kelihatan).
function stageBuild(world, tools, goals, arena, onEvents) {
  goals.setMode('free', arena);
  world.reset();
  const cx = (arena.left + arena.right) / 2;
  const floor = arena.floor;
  // Kendaraan setengah jadi: sasis + 1 roda terpasang, 1 roda menunggu.
  const chassis = world.spawn('plank', cx - 40, floor - 130, 'wood');
  const wheel = world.spawn('wheel', cx - 84, floor - 100, 'rubber');
  world.pin(chassis, wheel, cx - 84, floor - 130);
  world.spawn('wheel', cx + 60, floor - 31, 'rubber');
  world.spawn('box', cx - 160, floor - 33, 'stone');
  world.spawn('box', cx - 160, floor - 99, 'wood');
  world.spawn('tri', cx + 170, floor - 33, 'wood');
  world.spawn('ball', cx + 230, floor - 31, 'rubber');
  world.spawn('box', cx + 40, floor - 200, 'ice');
  tools.setMaterial('rubber');
  tools.setShape('box');
  tools.setTool('drag');
  tools.snap = true;
  // Seret balok es di udara: pasang drag manual supaya garis drag tergambar.
  const ice = world.bodies.find((b) => !b.dead && b.material === 'ice');
  if (ice) {
    ice.sleeping = false;
    tools.dragged = { body: ice, ox: 0, oy: 0, px: ice.x, py: ice.y, vx: 0, vy: 0 };
    tools.mouse.x = ice.x + 90;
    tools.mouse.y = ice.y - 70;
  }
  stepMany(world, 0.35, tools, onEvents);
}

// Kendaraan balon naik miring, balok baja di bawah, jejak partikel.
function stageFly(world, tools, goals, arena, onEvents) {
  goals.setMode('free', arena);
  world.reset();
  const cx = (arena.left + arena.right) / 2;
  const floor = arena.floor;
  world.spawn('box', cx - 200, floor - 33, 'steel');
  world.spawn('box', cx - 130, floor - 33, 'stone');
  world.spawn('box', cx - 130, floor - 99, 'wood');
  world.spawn('ball', cx + 220, floor - 31, 'rubber');
  const chassis = world.spawn('plank', cx + 40, floor - 190, 'wood');
  const b1 = world.spawn('ball', cx - 10, floor - 260, 'balloon');
  const b2 = world.spawn('ball', cx + 90, floor - 260, 'balloon');
  // Kedua balon diikat ke SATU titik tengah sasis (seperti tandan balon sungguhan):
  // tarikan di satu titik tidak bisa memuntir sasis miring.
  world.pin(chassis, b1, cx + 40, floor - 190);
  world.pin(chassis, b2, cx + 40, floor - 190);
  goals.mode = 'free';
  stepMany(world, 1.6, tools, onEvents);
}

export function stageShot(name, world, tools, goals, arena, onEvents) {
  if (name === 'bridge') stageBridge(world, tools, goals, arena, onEvents);
  else if (name === 'build') stageBuild(world, tools, goals, arena, onEvents);
  else if (name === 'fly') stageFly(world, tools, goals, arena, onEvents);
  else stageCollapse(world, tools, goals, arena, onEvents);
  return { mode: goals.mode };
}

export { MODES };
