// Tiga tantangan (teach -> test -> klimaks, pola level-design): Menara Tertinggi
// mengajari bangun, Jembatan menguji konstruksi, Runtuhkan jadi klimaks.
// Tiap mode menyiapkan scenenya sendiri dan menghitung skor live dari dunia.
import { createBody } from './physics.js';

export const MODES = {
  free: { label: 'Bebas', hint: 'Klik arena untuk spawn. Seret body untuk lempar. R = putar, G = balik gravitasi.' },
  tower: { label: 'Menara Tertinggi', hint: 'Bangun setinggi mungkin dalam 60 detik! Skor = tinggi menara.' },
  bridge: { label: 'Jembatan', hint: 'Rentangkan jembatan di atas jurang, lalu luncurkan gerobak sampai seberang.' },
  demolish: { label: 'Runtuhkan', hint: 'Hancurkan menara target dengan 3 tembakan meriam. Klik untuk menembak.' },
};

export function createGoals(world, effects, audio) {
  const goals = {
    mode: 'free',
    timer: 0,
    score: 0,
    best: 0,
    message: '',
    messageUntil: 0,
    cart: null,
    targetBlocks: [],
    startHeight: 0,
    setMode(mode, arena) {
      goals.mode = mode;
      goals.timer = mode === 'tower' ? 60 : 0;
      goals.score = 0;
      goals.message = '';
      goals.cart = null;
      goals.targetBlocks = [];
      world.reset();
      if (mode === 'free') goals.buildFreeScene(arena);
      else if (mode === 'tower') goals.buildTowerScene(arena);
      else if (mode === 'bridge') goals.buildBridgeScene(arena);
      else if (mode === 'demolish') goals.buildDemolishScene(arena);
    },
    buildFreeScene(arena) {
      const cx = (arena.left + arena.right) / 2;
      const floor = arena.floor;
      // Menara contoh: 3 lapis kayu + 1 batu di puncak.
      const rows = [
        ['wood', 'wood', 'wood'],
        ['wood', 'wood'],
        ['stone'],
      ];
      rows.forEach((row, ri) => {
        const y = floor - 33 - ri * 66;
        const totalW = row.length * 66;
        row.forEach((mat, ci) => {
          world.spawn('box', cx - totalW / 2 + 33 + ci * 66, y, mat);
        });
      });
      world.spawn('ball', cx + 220, floor - 31, 'rubber');
      world.spawn('ball', cx - 260, floor - 31, 'rubber');
      world.wreckingBall(arena.left + 120, 90, 300);
    },
    buildTowerScene(arena) {
      // Lantai bersih + beberapa balok awal di samping.
      const floor = arena.floor;
      for (let i = 0; i < 4; i++) {
        world.spawn('plank', arena.left + 80 + i * 30, floor - 14 - i * 28, 'wood');
        world.spawn('box', arena.right - 120 - (i % 2) * 70, floor - 33 - Math.floor(i / 2) * 66, 'wood');
      }
      goals.startHeight = floor;
    },
    buildBridgeScene(arena) {
      const floor = arena.floor;
      const gapW = 300;
      const x0 = (arena.left + arena.right) / 2 - gapW / 2;
      const x1 = x0 + gapW;
      world.gap = { x0, x1 };
      world.buildWalls();
      // Dua tiang penahan di tepi jurang: dekorasi statis (tanpa tabrakan supaya
      // gerobak bisa lewat) tapi tetap jadi jangkar las ujung jembatan.
      const postL = createBody('box', x0 - 10, floor - 100, { w: 64, h: 200, isStatic: true, material: 'stone' });
      const postR = createBody('box', x1 + 10, floor - 100, { w: 64, h: 200, isStatic: true, material: 'stone' });
      postL.deco = true;
      postR.deco = true;
      world.addBody(postL);
      world.addBody(postR);
      // Gerobak: sasis + 2 roda dipin, siap meluncur dari kiri. Roda spawn sudah
      // menyentuh lantai (pusat roda = lantai - jari-jari) supaya tidak berayun.
      const cartX = x0 - 190;
      const wheelY = floor - 26;
      const chassis = world.spawn('plank', cartX, wheelY - 36, 'wood');
      const w1 = world.spawn('wheel', cartX - 44, wheelY, 'rubber');
      const w2 = world.spawn('wheel', cartX + 44, wheelY, 'rubber');
      world.pin(chassis, w1, cartX - 44, wheelY - 36);
      world.pin(chassis, w2, cartX + 44, wheelY - 36);
      goals.cart = chassis;
      // Cadangan plank sengaja tidak di-spawn di sini: tumpukan di jalur gerobak
      // gampang ketabrak roda yang berayun. Pemain spawn plank sendiri dari toolbar.
      // Balon hias di kanan, jauh dari jalur gerobak.
      world.spawn('ball', arena.right - 150, floor - 31, 'balloon');
    },
    buildDemolishScene(arena) {
      const cx = (arena.left + arena.right) / 2 + 140;
      const floor = arena.floor;
      const rows = [
        ['wood', 'wood', 'wood', 'wood'],
        ['wood', 'stone', 'wood'],
        ['wood', 'wood'],
        ['stone'],
      ];
      rows.forEach((row, ri) => {
        const y = floor - 33 - ri * 66;
        const totalW = row.length * 66;
        row.forEach((mat, ci) => {
          const b = world.spawn('box', cx - totalW / 2 + 33 + ci * 66, y, mat);
          if (b) goals.targetBlocks.push({ body: b, x0: b.x, y0: b.y });
        });
      });
      goals.startHeight = floor;
    },
    launchCart() {
      if (!goals.cart || goals.cart.dead) return;
      // Lompatan kecil supaya roda bisa naik ke atas dek jembatan.
      goals.cart.vx = 420;
      goals.cart.vy = -300;
      goals.cart.sleeping = false;
      // Roda ikut meluncur: hanya body yang dipin ke sasis yang didorong,
      // bukan semua body di dekatnya (balon di dekatnya jangan ikut terlempar).
      for (const j of world.joints) {
        if (j.a !== goals.cart.id && j.b !== goals.cart.id) continue;
        const otherId = j.a === goals.cart.id ? j.b : j.a;
        const other = world.bodies.find((b) => b.id === otherId);
        if (other && !other.dead) {
          other.vx = 420;
          other.vy = -300;
          other.sleeping = false;
        }
      }
      audio.pop();
      effects.popup(goals.cart.x, goals.cart.y - 60, 'GEROBAK MELUNCUR!', '#ffd23c');
    },
    update(dt) {
      if (goals.mode === 'tower') {
        goals.timer = Math.max(0, goals.timer - dt);
        let top = world.arena.floor;
        for (const b of world.bodies) {
          if (b.dead || b.isStatic || b.ghost) continue;
          const bodyTop = b.y - (b.shape === 'circle' ? b.r : b.h / 2);
          if (bodyTop < top) top = bodyTop;
        }
        goals.score = Math.max(0, Math.round((world.arena.floor - top) / 10));
        if (goals.timer === 0 && goals.score > 0 && goals.message === '') {
          goals.message = `Waktu habis! Menara ${goals.score} m — rekor ${Math.max(goals.best, goals.score)} m`;
          goals.messageUntil = performance.now() + 4000;
          audio.win();
        }
      } else if (goals.mode === 'bridge') {
        if (goals.cart && !goals.cart.dead) {
          const gap = world.gap;
          if (gap && goals.cart.x > gap.x1 + 60 && goals.message === '') {
            goals.score = 100;
            goals.message = 'JEMBATAN LOLOS! Gerobak sampai seberang. +100';
            goals.messageUntil = performance.now() + 4000;
            audio.win();
            effects.popup(goals.cart.x, goals.cart.y - 60, '+100', '#7dd87d');
          }
        }
      } else if (goals.mode === 'demolish') {
        let displaced = 0;
        for (const t of goals.targetBlocks) {
          if (t.body.dead) {
            displaced++;
            continue;
          }
          if (Math.hypot(t.body.x - t.x0, t.body.y - t.y0) > 70 || Math.abs(t.body.angle) > 0.5) displaced++;
        }
        goals.score = goals.targetBlocks.length
          ? Math.round((displaced / goals.targetBlocks.length) * 100)
          : 0;
      }
      if (goals.message && performance.now() > goals.messageUntil) goals.message = '';
    },
  };
  return goals;
}
