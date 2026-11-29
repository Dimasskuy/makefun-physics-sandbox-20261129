// Renderer canvas 2D: langit senja bengkel, lantai kayu, grid snap, body bertekstur
// per material, rantai joint, garis drag, partikel, teks pop, dan banner tantangan.
// Semua gambar digambar dari kode — tanpa gambar eksternal sama sekali.
import { MATERIALS } from './materials.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBody(b) {
    const mat = MATERIALS[b.material];
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    if (b.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fillStyle = mat.color;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 4;
      ctx.strokeStyle = mat.dark;
      ctx.stroke();
      if (b.material === 'bomb') {
        ctx.beginPath();
        ctx.arc(-b.r * 0.25, -b.r * 0.25, b.r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = mat.light;
        ctx.fill();
        ctx.strokeStyle = '#c9a86a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.r * 0.4, -b.r * 0.7);
        ctx.quadraticCurveTo(b.r * 0.9, -b.r * 1.1, b.r * 0.7, -b.r * 1.35);
        ctx.stroke();
        ctx.fillStyle = '#ffcf3c';
        ctx.beginPath();
        ctx.arc(b.r * 0.7, -b.r * 1.35, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.material === 'balloon') {
        ctx.beginPath();
        ctx.moveTo(0, b.r * 0.9);
        ctx.lineTo(0, b.r * 1.9);
        ctx.strokeStyle = '#8a5c28';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-b.r * 0.35, -b.r * 0.35, b.r * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fill();
        ctx.fillStyle = mat.dark;
        ctx.fillRect(-b.r * 0.12, b.r * 0.82, b.r * 0.24, b.r * 0.2);
      } else {
        // Sorot + sumbu roda/baut supaya bola tidak polos.
        ctx.beginPath();
        ctx.arc(-b.r * 0.3, -b.r * 0.3, b.r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = mat.dark;
        ctx.fill();
        if (b.material === 'steel') {
          ctx.strokeStyle = mat.light;
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2 + 0.4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * b.r * 0.4, Math.sin(a) * b.r * 0.4);
            ctx.lineTo(Math.cos(a) * b.r * 0.75, Math.sin(a) * b.r * 0.75);
            ctx.stroke();
          }
        }
      }
    } else if (b.shape === 'tri') {
      ctx.beginPath();
      ctx.moveTo(0, -b.h / 2);
      ctx.lineTo(-b.w / 2, b.h / 2);
      ctx.lineTo(b.w / 2, b.h / 2);
      ctx.closePath();
      ctx.fillStyle = mat.color;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3;
      ctx.strokeStyle = mat.dark;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -b.h / 2 + 8);
      ctx.lineTo(0, b.h / 2 - 8);
      ctx.strokeStyle = mat.light;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      const x = -b.w / 2;
      const y = -b.h / 2;
      ctx.beginPath();
      ctx.rect(x, y, b.w, b.h);
      ctx.fillStyle = mat.color;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3;
      ctx.strokeStyle = mat.dark;
      ctx.stroke();
      if (b.material === 'wood') {
        ctx.strokeStyle = mat.dark;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + b.h * 0.3);
        ctx.lineTo(x + b.w - 6, y + b.h * 0.3);
        ctx.moveTo(x + 6, y + b.h * 0.65);
        ctx.lineTo(x + b.w - 6, y + b.h * 0.65);
        ctx.stroke();
        ctx.fillStyle = mat.dark;
        ctx.beginPath();
        ctx.arc(x + 8, y + 8, 2.5, 0, Math.PI * 2);
        ctx.arc(x + b.w - 8, y + b.h - 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.material === 'stone') {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.arc(x + b.w * 0.3, y + b.h * 0.35, 5, 0, Math.PI * 2);
        ctx.arc(x + b.w * 0.65, y + b.h * 0.7, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mat.light;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 4, b.w - 8, b.h - 8);
      } else if (b.material === 'steel') {
        ctx.fillStyle = mat.light;
        for (const [bx, by] of [[8, 8], [b.w - 8, 8], [8, b.h - 8], [b.w - 8, b.h - 8]]) {
          ctx.beginPath();
          ctx.arc(x + bx, y + by, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 6);
        ctx.lineTo(x + b.w - 6, y + 6);
        ctx.stroke();
      } else if (b.material === 'ice') {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.moveTo(x + 8, y + b.h - 8);
        ctx.lineTo(x + b.w * 0.5, y + 8);
        ctx.lineTo(x + b.w - 8, y + b.h - 8);
        ctx.closePath();
        ctx.fill();
      } else if (b.material === 'rubber') {
        ctx.strokeStyle = mat.light;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 7, y + 7, b.w - 14, b.h - 14);
      }
    }
    ctx.restore();
  }

  function drawBackground(world, width, height) {
    const { left, right, floor, top } = world.arena;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#2b3a55');
    sky.addColorStop(0.55, '#7a5a72');
    sky.addColorStop(1, '#e08a4e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    // Matahari senja + awan.
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.arc(right - 130, 110, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (const [cx, cy, r] of [[left + 180, 90, 34], [left + 230, 100, 26], [(left + right) / 2, 70, 30]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dinding bengkel kiri/kanan.
    ctx.fillStyle = '#3a2f26';
    ctx.fillRect(0, top, left, floor - top);
    ctx.fillRect(right, top, width - right, floor - top);
    // Lantai kayu.
    const floorGrad = ctx.createLinearGradient(0, floor, 0, height);
    floorGrad.addColorStop(0, '#7a5230');
    floorGrad.addColorStop(1, '#54371f');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floor, width, height - floor);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x < width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, floor);
      ctx.lineTo(x - 18, height);
      ctx.stroke();
    }
    ctx.fillStyle = '#2c1f14';
    ctx.fillRect(0, floor - 4, width, 4);
    // Jurang digambar gelap.
    if (world.gap) {
      ctx.fillStyle = '#120d08';
      ctx.fillRect(world.gap.x0, floor, world.gap.x1 - world.gap.x0, height - floor);
      ctx.fillStyle = '#ff5a2a';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JURANG', (world.gap.x0 + world.gap.x1) / 2, floor + 34);
    }
  }

  function drawGrid(world, width, height, snap) {
    if (!snap) return;
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1;
    for (let x = world.arena.left; x < world.arena.right; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, world.arena.top);
      ctx.lineTo(x, world.arena.floor);
      ctx.stroke();
    }
    for (let y = world.arena.top; y < world.arena.floor; y += 20) {
      ctx.beginPath();
      ctx.moveTo(world.arena.left, y);
      ctx.lineTo(world.arena.right, y);
      ctx.stroke();
    }
  }

  return {
    draw(world, tools, goals, effects, width, height, showGrid) {
      ctx.clearRect(0, 0, width, height);
      const shake = effects.shakeOffset();
      ctx.save();
      ctx.translate(shake.x, shake.y);
      drawBackground(world, width, height);
      drawGrid(world, width, height, showGrid);
      // Rantai / batang pin.
      ctx.strokeStyle = '#2b2b33';
      ctx.lineWidth = 3;
      for (const j of world.joints) {
        const a = world.bodies.find((b) => b.id === j.a);
        const b = world.bodies.find((b) => b.id === j.b);
        if (!a || !b || a.dead || b.dead) continue;
        const ax = a.isStatic ? j.ax : a.x + j.lax * Math.cos(a.angle) - j.lay * Math.sin(a.angle);
        const ay = a.isStatic ? j.ay : a.y + j.lax * Math.sin(a.angle) + j.lay * Math.cos(a.angle);
        const bx = b.x + j.lbx * Math.cos(b.angle) - j.lby * Math.sin(b.angle);
        const by = b.y + j.lbx * Math.sin(b.angle) + j.lby * Math.cos(b.angle);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = '#ffd23c';
        ctx.beginPath();
        ctx.arc(ax, ay, 4, 0, Math.PI * 2);
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const b of world.bodies) {
        if (b.dead || b.ghost) continue;
        drawBody(b);
      }
      // Garis seret + jejak lempar.
      if (tools.dragged) {
        ctx.strokeStyle = 'rgba(255,210,60,0.9)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(tools.dragged.body.x, tools.dragged.body.y);
        ctx.lineTo(tools.mouse.x, tools.mouse.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffd23c';
        ctx.beginPath();
        ctx.arc(tools.mouse.x, tools.mouse.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Pin pertama yang menunggu pasangan.
      if (tools.pinFirst) {
        ctx.strokeStyle = '#7dd87d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(tools.pinFirst.x, tools.pinFirst.y, Math.max(tools.pinFirst.r ?? 20, 34) + 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Partikel.
      for (const p of effects.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      // Teks pop.
      ctx.textAlign = 'center';
      for (const p of effects.popups) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.globalAlpha = 1;
      // Banner mode tantangan.
      if (goals.mode !== 'free') {
        ctx.textAlign = 'left';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        const label = goals.mode === 'tower'
          ? `MENARA TERTINGGI — ${Math.ceil(goals.timer)} dtk — ${goals.score} m`
          : goals.mode === 'bridge'
            ? `JEMBATAN — Gerobak: ${goals.cart && !goals.cart.dead ? 'siap' : '—'} — Skor ${goals.score}`
            : `RUNTUHKAN — Tembakan: ${3 - world.shotsFired}/3 — Hancur ${goals.score}%`;
        const w = ctx.measureText(label).width + 24;
        ctx.fillRect(world.arena.left + 12, 12, w, 34);
        ctx.fillStyle = '#ffd23c';
        ctx.fillText(label, world.arena.left + 24, 35);
      }
      if (goals.message) {
        ctx.textAlign = 'center';
        ctx.font = 'bold 26px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        const w = ctx.measureText(goals.message).width + 36;
        ctx.fillRect((width - w) / 2, 64, w, 44);
        ctx.fillStyle = '#7dd87d';
        ctx.fillText(goals.message, width / 2, 94);
      }
      ctx.restore();
      // Flash ledakan (di luar shake supaya menutup layar).
      if (effects.flashAlpha > 0) {
        ctx.fillStyle = `rgba(255,240,200,${effects.flashAlpha * 0.55})`;
        ctx.fillRect(0, 0, width, height);
      }
    },
  };
}
