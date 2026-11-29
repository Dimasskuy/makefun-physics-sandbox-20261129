// State dunia: daftar body, joint, dinding arena, gravitasi, angin, jurang, dan
// semua aksi yang mengubah dunia (spawn, hapus, pin, ledakan, pecah kayu).
import { createBody, stepWorld } from './physics.js';
import { MATERIALS } from './materials.js';
import { MAX_BODIES } from './config.js';

export function createWorld(random, arena) {
  const world = {
    random,
    arena,
    bodies: [],
    joints: [],
    walls: [],
    gravityScale: 1,
    wind: 0,
    gap: null, // {x0, x1} jurang di lantai, dipakai mode Jembatan
    time: 0,
    shotsFired: 0,
    buildWalls() {
      const { left, right, floor, top } = arena;
      const mk = (x, y, w, h) => createBody('box', x, y, { w, h, isStatic: true, material: 'stone' });
      world.walls = [
        mk(left - 20, (top + floor) / 2, 40, floor - top + 200), // kiri
        mk(right + 20, (top + floor) / 2, 40, floor - top + 200), // kanan
        mk((left + right) / 2, floor + 20, right - left + 80, 40), // lantai
        mk((left + right) / 2, top - 60, right - left + 80, 40), // langit-langit
      ];
      // Lantai berlubang untuk jurang: ganti lantai jadi dua potong.
      if (world.gap) {
        const { x0, x1 } = world.gap;
        world.walls[2] = mk((left + x0) / 2, floor + 20, x0 - left + 20, 40);
        world.walls.push(mk((x1 + right) / 2, floor + 20, right - x1 + 20, 40));
      }
    },
    reset() {
      world.bodies = [];
      world.joints = [];
      world.gap = null;
      world.time = 0;
      world.shotsFired = 0;
      world.wind = 0;
      world.buildWalls();
    },
    step(dt, events) {
      world.time += dt;
      stepWorld(world, dt, events);
      world.sweepDead();
    },
    addBody(body) {
      if (world.bodies.filter((b) => !b.dead).length >= MAX_BODIES) return null;
      world.bodies.push(body);
      return body;
    },
    spawn(shape, x, y, material = 'wood', angle = 0) {
      const defs = { box: { w: 64, h: 64 }, plank: { w: 130, h: 26 }, tri: { w: 72, h: 64 }, ball: { r: 30 }, wheel: { r: 26 } };
      const d = defs[shape] ?? defs.box;
      const bodyShape = shape === 'ball' || shape === 'wheel' ? 'circle' : shape === 'tri' ? 'tri' : 'box';
      const body = createBody(bodyShape, x, y, { ...d, material, angle });
      return world.addBody(body);
    },
    removeBody(body) {
      body.dead = true;
      world.joints = world.joints.filter((j) => j.a !== body.id && j.b !== body.id);
    },
    // Pin dua body di titik dunia yang sama (atau satu body ke titik statis).
    pin(a, b, px, py) {
      const toLocal = (body) => {
        const c = Math.cos(-body.angle);
        const s = Math.sin(-body.angle);
        const dx = px - body.x;
        const dy = py - body.y;
        return { x: dx * c - dy * s, y: dx * s + dy * c };
      };
      const la = toLocal(a);
      const lb = b ? toLocal(b) : { x: 0, y: 0 };
      const rest = b
        ? Math.hypot(
          (a.x + la.x * Math.cos(a.angle) - la.y * Math.sin(a.angle)) - (b.x + lb.x * Math.cos(b.angle) - lb.y * Math.sin(b.angle)),
          (a.y + la.x * Math.sin(a.angle) + la.y * Math.cos(a.angle)) - (b.y + lb.x * Math.sin(b.angle) + lb.y * Math.cos(b.angle)),
        )
        : 0;
      const joint = {
        a: a.id, b: b ? b.id : 0,
        lax: la.x, lay: la.y, lbx: lb.x, lby: lb.y,
        ax: px, ay: py, rest,
      };
      world.joints.push(joint);
      return joint;
    },
    // Bola penghancur: titik jangkar statis + rantai + bola baja.
    wreckingBall(ax, ay, length, radius = 34) {
      const anchor = createBody('box', ax, ay, { w: 10, h: 10, isStatic: true, material: 'steel' });
      anchor.ghost = true; // jangkar rantai: tidak digambar, tidak ikut tabrakan
      world.bodies.push(anchor);
      const ball = createBody('circle', ax + length * 0.7, ay + Math.sqrt(Math.max(0, length * length - (length * 0.7) ** 2)), { r: radius, material: 'steel' });
      world.addBody(ball);
      world.joints.push({ a: anchor.id, b: ball.id, lax: 0, lay: 0, lbx: 0, lby: 0, ax, ay, rest: length });
      return ball;
    },
    explode(bomb, effects) {
      const R = 260;
      for (const b of world.bodies) {
        if (b.dead || b.isStatic || b === bomb) continue;
        const dx = b.x - bomb.x;
        const dy = b.y - bomb.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > R) continue;
        const force = (1 - d / R) * 900;
        b.sleeping = false;
        b.vx += (dx / d) * force;
        b.vy += (dy / d) * force - 160;
        b.angVel += (world.random.next() - 0.5) * 8;
      }
      effects.burst(bomb.x, bomb.y, 34, ['#ff9a3c', '#ff5a2a', '#ffd23c', '#5a5a5a'], 420);
      effects.flash(0.5);
      effects.shake(0.9);
      effects.hitStop(0.12);
      effects.popup(bomb.x, bomb.y - 30, 'BOOM!', '#ff5a2a');
      bomb.dead = true;
    },
    // Kayu patah jadi dua potong saat benturan keras (sekali saja per body).
    breakWood(body, effects) {
      if (body.broken || body.shape !== 'box' || body.w < 34) {
        body.dead = true;
        effects.burst(body.x, body.y, 10, ['#b07a3e', '#8a5c28'], 200);
        return;
      }
      body.broken = true;
      body.dead = true;
      const half = body.w / 2;
      for (const side of [-1, 1]) {
        const c = Math.cos(body.angle);
        const s = Math.sin(body.angle);
        const ox = side * half * 0.5 * c;
        const oy = side * half * 0.5 * s;
        const part = createBody('box', body.x + ox, body.y + oy, {
          w: half, h: body.h, material: 'wood', angle: body.angle + (world.random.next() - 0.5) * 0.4,
        });
        part.vx = body.vx + side * 90;
        part.vy = body.vy - 60;
        part.angVel = (world.random.next() - 0.5) * 4;
        part.broken = true;
        world.addBody(part);
      }
      effects.burst(body.x, body.y, 12, ['#b07a3e', '#d9a55f'], 260);
    },
    sweepDead() {
      world.bodies = world.bodies.filter((b) => !b.dead);
      world.joints = world.joints.filter((j) => world.bodies.some((b) => b.id === j.a) && world.bodies.some((b) => b.id === j.b));
    },
  };
  world.buildWalls();
  return world;
}
