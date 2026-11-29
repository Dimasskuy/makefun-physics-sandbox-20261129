// Juice (dari pola game-feel): trauma shake, hit-stop, partikel, flash, teks pop.
// Shake hanya menggeser kamera, tidak pernah menggerakkan body. Semua angka di sini
// memakai waktu nyata supaya efek tetap selesai walau simulasi di-hit-stop.
export function createEffects(random) {
  const fx = {
    trauma: 0,
    traumaDecay: 1.4,
    timeScale: 1,
    hitStopUntil: 0,
    hitStopId: 0,
    flashAlpha: 0,
    particles: [],
    popups: [],
    shakeTime: 0,
    shake(amount) {
      fx.trauma = Math.min(1, fx.trauma + amount);
    },
    hitStop(duration) {
      const id = ++fx.hitStopId;
      fx.timeScale = 0.08;
      fx.hitStopUntil = performance.now() + duration * 1000;
      window.setTimeout(() => {
        if (id === fx.hitStopId) fx.timeScale = 1;
      }, duration * 1000);
    },
    flash(alpha) {
      fx.flashAlpha = Math.max(fx.flashAlpha, alpha);
    },
    burst(x, y, count, colors, speed) {
      for (let i = 0; i < count; i++) {
        const a = random.next() * Math.PI * 2;
        const v = speed * (0.3 + random.next() * 0.7);
        fx.particles.push({
          x, y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 80,
          life: 0.5 + random.next() * 0.7,
          maxLife: 1,
          size: 2 + random.next() * 5,
          color: colors[Math.floor(random.next() * colors.length)],
          gravity: 500,
        });
      }
      if (fx.particles.length > 400) fx.particles.splice(0, fx.particles.length - 400);
    },
    trail(x, y, color) {
      fx.particles.push({
        x, y, vx: (random.next() - 0.5) * 30, vy: 20 + random.next() * 30,
        life: 0.6, maxLife: 0.6, size: 3 + random.next() * 3, color, gravity: -40,
      });
    },
    popup(x, y, text, color) {
      fx.popups.push({ x, y, text, color, life: 1 });
      if (fx.popups.length > 12) fx.popups.shift();
    },
    update(dt, realDt) {
      fx.trauma = Math.max(0, fx.trauma - fx.traumaDecay * realDt);
      fx.flashAlpha = Math.max(0, fx.flashAlpha - realDt * 1.8);
      fx.shakeTime += realDt;
      for (const p of fx.particles) {
        p.life -= dt;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      fx.particles = fx.particles.filter((p) => p.life > 0);
      for (const p of fx.popups) {
        p.life -= realDt;
        p.y -= 34 * realDt;
      }
      fx.popups = fx.popups.filter((p) => p.life > 0);
    },
    // Offset kamera dari trauma^2 (pukulan ringan nyaris tak terasa, besar menghantam).
    shakeOffset() {
      const s = fx.trauma * fx.trauma;
      if (s <= 0.001) return { x: 0, y: 0 };
      const t = fx.shakeTime * 30;
      return {
        x: 12 * s * Math.sin(t * 1.7),
        y: 9 * s * Math.sin(t * 2.3),
      };
    },
  };
  return fx;
}
