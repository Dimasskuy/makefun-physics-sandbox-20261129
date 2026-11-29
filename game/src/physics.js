// Engine fisika 2D tulisan sendiri: integrasi semi-implisit, tabrakan circle/polygon
// lewat SAT, solver impuls berurutan + koreksi posisi, gesekan dan restitusi per
// material, joint jarak (pin), dan tidur saat diam supaya menara tidak bergetar.
import { GRAVITY, MAX_SPEED, SOLVER_ITERATIONS, POSITION_SLOP, POSITION_PERCENT, SLEEP_SPEED, SLEEP_FRAMES } from './config.js';
import { MATERIALS } from './materials.js';

let nextId = 1;

export function createBody(shape, x, y, opts = {}) {
  const mat = MATERIALS[opts.material ?? 'wood'];
  const w = opts.w ?? 64;
  const h = opts.h ?? 64;
  const r = opts.r ?? 30;
  const area = shape === 'circle' ? Math.PI * r * r : shape === 'tri' ? (w * h) / 2 : w * h;
  const density = opts.density ?? mat.density;
  const mass = opts.isStatic ? Infinity : Math.max(0.05, area * density);
  const inertia = shape === 'circle'
    ? 0.5 * mass * r * r
    : (mass * (w * w + h * h)) / 12;
  return {
    id: nextId++,
    shape, x, y, vx: 0, vy: 0, angle: opts.angle ?? 0, angVel: 0,
    w, h, r, material: opts.material ?? 'wood',
    density, restitution: mat.restitution, friction: mat.friction,
    mass, invMass: opts.isStatic ? 0 : 1 / mass,
    inertia, invInertia: opts.isStatic ? 0 : 1 / inertia,
    isStatic: !!opts.isStatic, sleeping: false, sleepTime: 0,
    broken: false, dead: false, born: 0,
  };
}

// Titik sudut dunia sebuah body polygon (kotak: 4, segitiga: 3).
export function bodyVerts(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const local = b.shape === 'tri'
    ? [[0, -b.h / 2], [-b.w / 2, b.h / 2], [b.w / 2, b.h / 2]]
    : [[-b.w / 2, -b.h / 2], [b.w / 2, -b.h / 2], [b.w / 2, b.h / 2], [-b.w / 2, b.h / 2]];
  return local.map(([lx, ly]) => ({ x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c }));
}

function project(verts, ax, ay) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of verts) {
    const d = v.x * ax + v.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function overlap(a, b) {
  return Math.min(a.max, b.max) - Math.max(a.min, b.min);
}

// SAT polygon-polygon: kembalikan {nx, ny, depth, px, py} atau null.
function collidePolyPoly(a, b) {
  const va = bodyVerts(a);
  const vb = bodyVerts(b);
  let bestDepth = Infinity;
  let bestNx = 0;
  let bestNy = 0;
  const axes = [];
  for (const verts of [va, vb]) {
    for (let i = 0; i < verts.length; i++) {
      const p = verts[i];
      const q = verts[(i + 1) % verts.length];
      const ex = q.x - p.x;
      const ey = q.y - p.y;
      const len = Math.hypot(ex, ey) || 1;
      axes.push([-ey / len, ex / len]);
    }
  }
  for (const [ax, ay] of axes) {
    const pa = project(va, ax, ay);
    const pb = project(vb, ax, ay);
    const ov = overlap(pa, pb);
    if (ov <= 0) return null;
    if (ov < bestDepth) {
      bestDepth = ov;
      bestNx = ax;
      bestNy = ay;
    }
  }
  // Normal harus menunjuk dari a ke b.
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx * bestNx + dy * bestNy < 0) {
    bestNx = -bestNx;
    bestNy = -bestNy;
  }
  // Titik kontak: sudut b yang paling dalam di a (atau sebaliknya).
  let px = b.x;
  let py = b.y;
  let deepest = -Infinity;
  for (const v of vb) {
    const d = (v.x - a.x) * bestNx + (v.y - a.y) * bestNy;
    if (d > deepest) {
      deepest = d;
      px = v.x;
      py = v.y;
    }
  }
  for (const v of va) {
    const d = (v.x - b.x) * -bestNx + (v.y - b.y) * -bestNy;
    if (d > deepest) {
      deepest = d;
      px = v.x;
      py = v.y;
    }
  }
  return { nx: bestNx, ny: bestNy, depth: bestDepth, px, py };
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const sum = a.r + b.r;
  if (dist >= sum || dist === 0) return null;
  const nx = dx / dist;
  const ny = dy / dist;
  return { nx, ny, depth: sum - dist, px: a.x + nx * a.r, py: a.y + ny * a.r };
}

// Circle vs polygon: sumbu dari titik polygon terdekat ke pusat circle.
function collideCirclePoly(circle, poly) {
  const verts = bodyVerts(poly);
  let closest = null;
  let closestDist = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const p = verts[i];
    const q = verts[(i + 1) % verts.length];
    const ex = q.x - p.x;
    const ey = q.y - p.y;
    const len2 = ex * ex + ey * ey || 1;
    let t = ((circle.x - p.x) * ex + (circle.y - p.y) * ey) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = p.x + ex * t;
    const cy = p.y + ey * t;
    const d = Math.hypot(circle.x - cx, circle.y - cy);
    if (d < closestDist) {
      closestDist = d;
      closest = { x: cx, y: cy };
    }
  }
  if (closestDist >= circle.r) {
    // Pusat circle bisa jadi di dalam polygon: cek lewat SAT.
    const hit = collidePolyPoly(
      { ...circle, shape: 'box', w: circle.r * 2, h: circle.r * 2, angle: 0 },
      poly,
    );
    if (!hit) return null;
    return { nx: hit.nx, ny: hit.ny, depth: hit.depth, px: hit.px, py: hit.py };
  }
  let nx = circle.x - closest.x;
  let ny = circle.y - closest.y;
  const len = Math.hypot(nx, ny) || 1;
  nx /= len;
  ny /= len;
  // Normal harus menunjuk dari circle ke polygon? Solver memakai arah a->b,
  // jadi pemanggil yang menentukan urutan; di sini a=circle, b=poly.
  return { nx: -nx, ny: -ny, depth: circle.r - closestDist, px: closest.x, py: closest.y };
}

export function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
  if (a.shape === 'circle') {
    const hit = collideCirclePoly(a, b);
    return hit;
  }
  if (b.shape === 'circle') {
    const hit = collideCirclePoly(b, a);
    if (!hit) return null;
    return { nx: -hit.nx, ny: -hit.ny, depth: hit.depth, px: hit.px, py: hit.py };
  }
  return collidePolyPoly(a, b);
}

function applyImpulse(b, jx, jy, px, py) {
  if (b.invMass === 0) return;
  b.vx += jx * b.invMass;
  b.vy += jy * b.invMass;
  const rx = px - b.x;
  const ry = py - b.y;
  b.angVel += b.invInertia * (rx * jy - ry * jx);
}

function solveContact(a, b, hit) {
  const { nx, ny, px, py } = hit;
  const rax = px - a.x;
  const ray = py - a.y;
  const rbx = px - b.x;
  const rby = py - b.y;
  const rvx = (b.vx - b.angVel * rby) - (a.vx - a.angVel * ray);
  const rvy = (b.vy + b.angVel * rbx) - (a.vy + a.angVel * rax);
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const rest = Math.min(a.restitution, b.restitution);
  const e = vn < -120 ? rest : 0;
  const rnA = rax * ny - ray * nx;
  const rnB = rbx * ny - rby * nx;
  const kn = a.invMass + b.invMass + a.invInertia * rnA * rnA + b.invInertia * rnB * rnB;
  if (kn === 0) return 0;
  const jn = (-(1 + e) * vn) / kn;
  applyImpulse(a, -jn * nx, -jn * ny, px, py);
  applyImpulse(b, jn * nx, jn * ny, px, py);
  // Gesekan (Coulomb, dijepit mu * jn).
  const tx = -ny;
  const ty = nx;
  const rvx2 = (b.vx - b.angVel * rby) - (a.vx - a.angVel * ray);
  const rvy2 = (b.vy + b.angVel * rbx) - (a.vy + a.angVel * rax);
  const vt = rvx2 * tx + rvy2 * ty;
  const rtA = rax * ty - ray * tx;
  const rtB = rbx * ty - rby * tx;
  const kt = a.invMass + b.invMass + a.invInertia * rtA * rtA + b.invInertia * rtB * rtB;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = (-vt / kt);
  jt = Math.max(-mu * jn, Math.min(mu * jn, jt));
  applyImpulse(a, -jt * tx, -jt * ty, px, py);
  applyImpulse(b, jt * tx, jt * ty, px, py);
  return -vn;
}

function correctPosition(a, b, hit) {
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  const push = Math.max(hit.depth - POSITION_SLOP, 0) * POSITION_PERCENT / totalInv;
  a.x -= hit.nx * push * a.invMass;
  a.y -= hit.ny * push * a.invMass;
  b.x += hit.nx * push * b.invMass;
  b.y += hit.ny * push * b.invMass;
}

// Joint jarak: jaga jarak antara dua titik jangkar tetap seperti saat dibuat.
// Koreksi posisi + impuls di titik jangkar (termasuk putaran): tanpa impuls sudut,
// part yang dipin bisa berputar liar dan menembus dinding.
export function solveJoint(joint, bodies) {
  const a = bodies.find((b) => b.id === joint.a);
  const b = bodies.find((b) => b.id === joint.b);
  if (!a || !b || a.dead || b.dead) return;
  const anchor = (body, lx, ly, isStatic, px, py) => {
    if (isStatic) return { x: px, y: py };
    const c = Math.cos(body.angle);
    const s = Math.sin(body.angle);
    return { x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c };
  };
  const pa = anchor(a, joint.lax, joint.lay, a.isStatic, joint.ax, joint.ay);
  const pb = anchor(b, joint.lbx, joint.lby, b.isStatic, joint.ax, joint.ay);
  let dx = pb.x - pa.x;
  let dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  dx /= dist;
  dy /= dist;
  const diff = dist - joint.rest;
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  // Koreksi posisi, dibagi menurut massa.
  const correction = diff * 0.8;
  a.x += dx * correction * (a.invMass / totalInv);
  a.y += dy * correction * (a.invMass / totalInv);
  b.x -= dx * correction * (b.invMass / totalInv);
  b.y -= dy * correction * (b.invMass / totalInv);
  // Impuls sepanjang sumbu joint di titik jangkar: meredam kecepatan relatif
  // (termasuk putaran) supaya sendi tidak berayun dan berputar liar.
  const rax = pa.x - a.x;
  const ray = pa.y - a.y;
  const rbx = pb.x - b.x;
  const rby = pb.y - b.y;
  const rvx = (b.vx - b.angVel * rby) - (a.vx - a.angVel * ray);
  const rvy = (b.vy + b.angVel * rbx) - (a.vy + a.angVel * rax);
  const vn = rvx * dx + rvy * dy;
  const rnA = rax * dy - ray * dx;
  const rnB = rbx * dy - rby * dx;
  const kn = a.invMass + b.invMass + a.invInertia * rnA * rnA + b.invInertia * rnB * rnB;
  if (kn === 0) return;
  const j = (-vn * 0.4) / kn;
  applyImpulse(a, -j * dx, -j * dy, pa.x, pa.y);
  applyImpulse(b, j * dx, j * dy, pb.x, pb.y);
  // Las kaku: samakan juga kecepatan sudut kedua body supaya sambungan tidak
  // melipat. Pin biasa (roda, rantai) sengaja tidak kena ini — roda harus
  // tetap bisa berputar bebas di sumbunya.
  if (joint.rigid) {
    const relAng = b.angVel - a.angVel;
    const kAng = a.invInertia + b.invInertia;
    if (kAng > 0) {
      const torque = (relAng * 0.5) / kAng;
      a.angVel += torque * a.invInertia;
      b.angVel -= torque * b.invInertia;
    }
  }
}

// Satu langkah dunia. Mengembalikan daftar kejadian {type, body, speed, x, y}.
export function stepWorld(world, dt, events) {
  const { bodies, joints, gravityScale, wind, arena } = world;
  const g = GRAVITY * gravityScale;
  for (const b of bodies) {
    if (b.dead || b.isStatic || b.sleeping) continue;
    const mat = MATERIALS[b.material];
    const lift = mat.lift ?? 0;
    b.vy += g * (1 + lift) * dt;
    b.vx += wind * dt;
    // Hambatan udara ringan supaya balon tidak melesat.
    b.vx *= 1 - 0.12 * dt;
    b.vy *= 1 - 0.02 * dt;
    if (b.material === 'balloon') {
      // Balon ringan: hambatan besar, kecepatan naiknya pelan dan stabil.
      b.vx *= 1 - 0.8 * dt;
      b.vy *= 1 - 0.8 * dt;
      // Daya angkat balon kuat tapi kecepatan naiknya dijepit: satu balon naik
      // pelan, dua balon masih bisa mengangkat sasis kayu ringan.
      if (b.vy < -260) b.vy = -260;
    }
    b.vx = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vx));
    b.vy = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, b.vy));
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.angVel * dt;
    b.angVel *= 1 - 0.4 * dt;
  }
  // Dinding arena sebagai kotak statis.
  const walls = world.walls;
  const contacts = [];
  const all = [...bodies, ...walls];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (a.dead || b.dead) continue;
      if (a.ghost || b.ghost || a.deco || b.deco) continue;
      if (a.isStatic && b.isStatic) continue;
      if (a.sleeping && b.sleeping) continue;
      const hit = collide(a, b);
      if (hit) contacts.push({ a, b, hit });
    }
  }
  for (let iter = 0; iter < SOLVER_ITERATIONS; iter++) {
    for (const c of contacts) {
      const impact = solveContact(c.a, c.b, c.hit);
      if (iter === 0 && impact > 0) {
        events.push({ type: 'hit', body: c.b.isStatic ? c.a : c.b, speed: impact, x: c.hit.px, y: c.hit.py });
        if (c.a.sleeping) c.a.sleeping = false;
        if (c.b.sleeping) c.b.sleeping = false;
      }
    }
    for (const j of joints) solveJoint(j, bodies);
  }
  for (const c of contacts) correctPosition(c.a, c.b, c.hit);
  // Tidur: diam cukup lama = berhenti dihitung, hemat dan stabil.
  for (const b of bodies) {
    if (b.dead || b.isStatic) continue;
    const speed = Math.hypot(b.vx, b.vy) + Math.abs(b.angVel) * 20;
    if (speed < SLEEP_SPEED) {
      b.sleepTime += 1;
      if (b.sleepTime > SLEEP_FRAMES) {
        b.sleeping = true;
        b.vx = 0;
        b.vy = 0;
        b.angVel = 0;
      }
    } else {
      b.sleepTime = 0;
      b.sleeping = false;
    }
  }
  // Buang body yang entah bagaimana lolos arena.
  for (const b of bodies) {
    if (b.y > arena.bottom + 400 || b.x < -400 || b.x > arena.right + 400) b.dead = true;
  }
}
