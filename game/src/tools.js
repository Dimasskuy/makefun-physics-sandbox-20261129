// Alat pemain: spawn bentuk di titik klik, seret/lempar body (mouse joint pegas),
// pin dua body, hapus body, dan tembak meriam. Semua alat bekerja di koordinat kanvas.
import { GRID, ROTATE_STEP } from './config.js';

export function createTools(world, effects, audio) {
  const tools = {
    shape: 'box',
    material: 'wood',
    tool: 'drag',
    angle: 0,
    snap: false,
    dragged: null, // {body, ox, oy, px, py} — pegas mouse ke kursor
    dragPath: [],
    pinFirst: null,
    cannonShots: Infinity,
    mouse: { x: 0, y: 0, down: false },
    setShape(id) { tools.shape = id; },
    setMaterial(id) { tools.material = id; },
    setTool(id) {
      tools.tool = id;
      tools.pinFirst = null;
      tools.releaseDrag();
    },
    rotate() {
      tools.angle += ROTATE_STEP;
      if (tools.angle >= Math.PI * 2) tools.angle -= Math.PI * 2;
    },
    snapPoint(x, y) {
      if (!tools.snap) return { x, y };
      return { x: Math.round(x / GRID) * GRID, y: Math.round(y / GRID) * GRID };
    },
    bodyAt(x, y) {
      const bodies = world.bodies;
      for (let i = bodies.length - 1; i >= 0; i--) {
        const b = bodies[i];
        if (b.dead || b.isStatic || b.ghost) continue;
        if (b.shape === 'circle') {
          if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b;
        } else {
          const c = Math.cos(-b.angle);
          const s = Math.sin(-b.angle);
          const dx = x - b.x;
          const dy = y - b.y;
          const lx = dx * c - dy * s;
          const ly = dx * s + dy * c;
          if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
        }
      }
      return null;
    },
    press(x, y) {
      tools.mouse.down = true;
      tools.mouse.x = x;
      tools.mouse.y = y;
      audio.unlock();
      if (tools.tool === 'drag') {
        const body = tools.bodyAt(x, y);
        if (body) {
          body.sleeping = false;
          tools.dragged = { body, ox: x - body.x, oy: y - body.y, px: x, py: y, vx: 0, vy: 0 };
          tools.dragPath = [{ x, y }];
          return 'grab';
        }
        const p = tools.snapPoint(x, y);
        const spawned = world.spawn(tools.shape, p.x, p.y, tools.material, tools.angle);
        if (spawned) {
          audio.pop();
          effects.burst(p.x, p.y, 5, ['#ffffff', '#ffd23c'], 90);
        }
        return 'spawn';
      }
      if (tools.tool === 'pin') {
        const body = tools.bodyAt(x, y);
        if (!body) return null;
        if (!tools.pinFirst) {
          tools.pinFirst = body;
          audio.click();
          return 'pin-first';
        }
        if (body === tools.pinFirst) {
          tools.pinFirst = null;
          return null;
        }
        world.pin(tools.pinFirst, body, (tools.pinFirst.x + body.x) / 2, (tools.pinFirst.y + body.y) / 2);
        audio.pop();
        effects.popup((tools.pinFirst.x + body.x) / 2, (tools.pinFirst.y + body.y) / 2 - 12, 'DIPIN!', '#7dd87d');
        tools.pinFirst = null;
        return 'pin';
      }
      if (tools.tool === 'erase') {
        const body = tools.bodyAt(x, y);
        if (body) {
          effects.burst(body.x, body.y, 10, ['#ff6b6b', '#ffffff'], 180);
          world.removeBody(body);
          audio.click();
          return 'erase';
        }
        return null;
      }
      if (tools.tool === 'cannon') {
        if (tools.cannonShots <= 0) {
          effects.popup(x, y, 'Peluru habis!', '#ff6b6b');
          return null;
        }
        tools.cannonShots -= 1;
        world.shotsFired += 1;
        const startX = world.arena.left + 30;
        const startY = world.arena.floor - 60;
        const ball = world.spawn('ball', startX, startY, 'steel');
        if (ball) {
          const dx = x - startX;
          const dy = y - startY;
          const len = Math.hypot(dx, dy) || 1;
          ball.vx = (dx / len) * 950;
          ball.vy = (dy / len) * 950 - 120;
          ball.r = 22;
          effects.burst(startX, startY, 12, ['#ffd23c', '#ff9a3c'], 260);
          effects.shake(0.35);
          audio.boom();
        }
        return 'cannon';
      }
      return null;
    },
    move(x, y) {
      const prevX = tools.mouse.x;
      const prevY = tools.mouse.y;
      tools.mouse.x = x;
      tools.mouse.y = y;
      if (tools.dragged) {
        tools.dragged.vx = (x - prevX) * 60;
        tools.dragged.vy = (y - prevY) * 60;
        tools.dragPath.push({ x, y });
        if (tools.dragPath.length > 14) tools.dragPath.shift();
      }
    },
    releaseDrag() {
      if (!tools.dragged) return;
      const { body, vx, vy } = tools.dragged;
      // Lepas sambil bergerak = lempar dengan kecepatan itu (dijepit).
      body.vx = Math.max(-900, Math.min(900, vx));
      body.vy = Math.max(-900, Math.min(900, vy));
      body.angVel = 0;
      tools.dragged = null;
      tools.dragPath = [];
    },
    release() {
      tools.mouse.down = false;
      tools.releaseDrag();
    },
    // Pegas mouse: tiap langkah fisika, tarik body yang diseret ke kursor.
    applyDrag(dt) {
      const d = tools.dragged;
      if (!d || d.body.dead) {
        tools.dragged = null;
        return;
      }
      const b = d.body;
      const tx = tools.mouse.x - d.ox;
      const ty = tools.mouse.y - d.oy;
      const k = 0.09;
      b.vx += (tx - b.x) * k * 60 * dt * 4;
      b.vy += (ty - b.y) * k * 60 * dt * 4;
      b.vx *= 0.86;
      b.vy *= 0.86;
      b.angVel *= 0.9;
    },
  };
  return tools;
}
