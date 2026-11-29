// TUMBLEWORKS — boot dan satu loop. Input dibaca tiap frame, dunia maju dengan
// langkah tetap 1/60 dtk, renderer mengecat apa adanya. Mode ?shot=<nama>&seed=<n>
// men-stage satu adegan deterministik, mengecat dua kali, lalu menyalakan
// window.__shotReady untuk screenshot.
import { STEP, BEST_KEY, SHAPES, TOOLS } from './config.js';
import { MATERIALS, MATERIAL_ORDER } from './materials.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createTools } from './tools.js';
import { createInput, ACTION_PAUSE, ACTION_RESET, ACTION_SLOWMO, ACTION_GRAVITY_FLIP, ACTION_ROTATE } from './input.js';
import { createRenderer } from './render.js';
import { createEffects } from './effects.js';
import { createAudio } from './audio.js';
import { createGoals, MODES } from './goals.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const stage = document.getElementById('stage');
const hudMode = document.getElementById('hud-mode');
const hudScore = document.getElementById('hud-score');
const hudInfo = document.getElementById('hud-info');
const hintBar = document.getElementById('hint');

const random = createRandom(seed);
const arena = { left: 0, top: 0, right: 1072, bottom: 752, floor: 706 };
const world = createWorld(random, arena);
const effects = createEffects(random);
const audio = createAudio();
const goals = createGoals(world, effects, audio);
const tools = createTools(world, effects, audio);
const renderer = createRenderer(canvas);

function resizeArena() {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  canvas.width = Math.max(320, w);
  canvas.height = Math.max(240, h);
  arena.right = canvas.width;
  arena.bottom = canvas.height;
  arena.floor = canvas.height - 46;
  world.buildWalls();
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Penyimpanan bisa mati (mode privat): skor terbaik lalu hanya seumur kunjungan.
  }
}

let best = readBest();
let lastThudAt = 0;

// Satu kejadian benturan -> debu, bunyi, guncang, dan kalau keras: patah / meledak.
function handleEvents(events) {
  const now = performance.now();
  for (const ev of events) {
    if (ev.speed < 140) continue;
    const b = ev.body;
    if (!b || b.dead || b.isStatic) continue;
    const strength = Math.min(1, ev.speed / 700);
    if (ev.speed > 200) {
      effects.burst(ev.x, ev.y, Math.min(14, 3 + Math.floor(strength * 10)), ['#d8c9a8', '#b8a888', '#ffffff'], 160 + strength * 160);
      effects.shake(strength * 0.45);
    }
    if (now - lastThudAt > 90 && ev.speed > 220) {
      lastThudAt = now;
      audio.thud(strength);
    }
    const mat = MATERIALS[b.material];
    if (b.material === 'bomb' && ev.speed > (mat.explodeSpeed ?? 300)) {
      world.explode(b, effects);
      audio.boom();
    } else if (mat.breakSpeed !== Infinity && ev.speed > mat.breakSpeed && !b.broken) {
      world.breakWood(b, effects);
      effects.shake(0.3);
      audio.crack();
    }
  }
}

function syncUI() {
  document.querySelectorAll('[data-shape]').forEach((el) => {
    el.classList.toggle('active', el.dataset.shape === tools.shape);
  });
  document.querySelectorAll('[data-material]').forEach((el) => {
    el.classList.toggle('active', el.dataset.material === tools.material);
  });
  document.querySelectorAll('[data-tool]').forEach((el) => {
    el.classList.toggle('active', el.dataset.tool === tools.tool);
  });
  document.querySelectorAll('[data-mode]').forEach((el) => {
    el.classList.toggle('active', el.dataset.mode === goals.mode);
  });
  document.getElementById('snap-toggle').classList.toggle('active', tools.snap);
  document.getElementById('sound-toggle').classList.toggle('active', audio.isEnabled());
  hintBar.textContent = MODES[goals.mode].hint;
}

function updateHud() {
  hudMode.textContent = `TUMBLEWORKS — ${MODES[goals.mode].label}`;
  const scoreText = goals.mode === 'tower'
    ? `Tinggi ${goals.score} m · ${Math.ceil(goals.timer)} dtk`
    : goals.mode === 'demolish'
      ? `Hancur ${goals.score}% · Peluru ${Math.max(0, 3 - world.shotsFired)}/3`
      : goals.mode === 'bridge'
        ? `Skor ${goals.score} · Gerobak ${goals.cart && !goals.cart.dead ? 'siap' : '—'}`
        : `Skor terbaik ${best}`;
  hudScore.textContent = scoreText;
  const alive = world.bodies.filter((b) => !b.dead && !b.ghost).length;
  hudInfo.textContent = `${alive} part · gravitasi ${world.gravityScale.toFixed(1)}x${world.gravityScale < 0 ? ' (terbalik)' : ''} · angin ${world.wind === 0 ? 'tenang' : world.wind > 0 ? '→' : '←'}`;
}

function bindUI() {
  document.querySelectorAll('[data-shape]').forEach((el) => {
    el.addEventListener('click', () => {
      tools.setShape(el.dataset.shape);
      tools.setTool('drag');
      audio.click();
      syncUI();
    });
  });
  document.querySelectorAll('[data-material]').forEach((el) => {
    el.addEventListener('click', () => {
      tools.setMaterial(el.dataset.material);
      audio.click();
      syncUI();
    });
  });
  document.querySelectorAll('[data-tool]').forEach((el) => {
    el.addEventListener('click', () => {
      tools.setTool(el.dataset.tool);
      audio.click();
      syncUI();
    });
  });
  document.querySelectorAll('[data-mode]').forEach((el) => {
    el.addEventListener('click', () => {
      goals.setMode(el.dataset.mode, arena);
      tools.cannonShots = el.dataset.mode === 'demolish' ? 3 : Infinity;
      audio.click();
      syncUI();
      updateHud();
    });
  });
  document.getElementById('gravity').addEventListener('input', (e) => {
    const v = Number.parseFloat(e.target.value);
    world.gravityScale = (world.gravityScale < 0 ? -1 : 1) * Math.abs(v);
    updateHud();
  });
  document.getElementById('wind-left').addEventListener('pointerdown', () => input.setWind(-1));
  document.getElementById('wind-right').addEventListener('pointerdown', () => input.setWind(1));
  for (const id of ['wind-left', 'wind-right']) {
    document.getElementById(id).addEventListener('pointerup', () => input.setWind(0));
    document.getElementById(id).addEventListener('pointerleave', () => input.setWind(0));
  }
  document.getElementById('wrecking').addEventListener('click', () => {
    world.wreckingBall(arena.left + 120, 80, 300);
    audio.pop();
  });
  document.getElementById('launch-cart').addEventListener('click', () => goals.launchCart());
  document.getElementById('clear').addEventListener('click', () => {
    for (const b of world.bodies) if (!b.isStatic) b.dead = true;
    world.joints = [];
    world.sweepDead();
    audio.click();
  });
  document.getElementById('snap-toggle').addEventListener('click', () => {
    tools.snap = !tools.snap;
    syncUI();
  });
  document.getElementById('sound-toggle').addEventListener('click', () => {
    audio.setEnabled(!audio.isEnabled());
    syncUI();
  });
  document.getElementById('pause-btn').addEventListener('click', () => {
    paused = !paused;
    document.getElementById('pause-btn').textContent = paused ? '▶ Lanjut' : '⏸ Jeda (P)';
  });
}

let paused = false;
let slowmo = false;

const input = createInput(canvas, {
  onPress(x, y) {
    if (paused) return;
    tools.press(x, y);
    updateHud();
  },
  onMove(x, y) {
    tools.move(x, y);
  },
  onRelease() {
    tools.release();
  },
  onKey(k) {
    const shape = SHAPES.find((s) => s.key === k);
    if (shape) {
      tools.setShape(shape.id);
      tools.setTool('drag');
      syncUI();
      return;
    }
    const tool = TOOLS.find((t) => t.key.toLowerCase() === k);
    if (tool) {
      tools.setTool(tool.id);
      syncUI();
      return;
    }
    if (k === 'm') {
      const i = MATERIAL_ORDER.indexOf(tools.material);
      tools.setMaterial(MATERIAL_ORDER[(i + 1) % MATERIAL_ORDER.length]);
      syncUI();
    }
  },
});

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_PAUSE) {
    paused = !paused;
    document.getElementById('pause-btn').textContent = paused ? '▶ Lanjut' : '⏸ Jeda (P)';
  }
  if (actions & ACTION_SLOWMO) slowmo = !slowmo;
  if (actions & ACTION_GRAVITY_FLIP) {
    world.gravityScale = -world.gravityScale;
    updateHud();
  }
  if (actions & ACTION_ROTATE) tools.rotate();
  if (actions & ACTION_RESET) {
    goals.setMode(goals.mode, arena);
    tools.cannonShots = goals.mode === 'demolish' ? 3 : Infinity;
    syncUI();
  }
}

function runShot(name) {
  resizeArena();
  stageShot(name, world, tools, goals, arena, handleEvents);
  tools.cannonShots = goals.mode === 'demolish' ? 3 : Infinity;
  syncUI();
  updateHud();
  let painted = 0;
  function paint() {
    renderer.draw(world, tools, goals, effects, canvas.width, canvas.height, tools.snap);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  resizeArena();
  goals.setMode('free', arena);
  window.addEventListener('resize', resizeArena);
  syncUI();
  updateHud();
  let accumulator = 0;
  let last = performance.now();
  let hudAt = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const realDt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    world.wind = input.windDirection() * 500;
    effects.update(realDt, realDt);
    if (!paused) {
      const scale = slowmo ? 0.35 : effects.timeScale;
      accumulator += realDt * scale;
      let guard = 0;
      while (accumulator >= STEP && guard < 8) {
        tools.applyDrag(STEP);
        const events = [];
        world.step(STEP, events);
        handleEvents(events);
        goals.update(STEP);
        accumulator -= STEP;
        guard += 1;
      }
      if (guard >= 8) accumulator = 0;
      // Jejak partikel balon yang sedang naik.
      if (Math.floor(now / 120) !== Math.floor((now - realDt * 1000) / 120)) {
        for (const b of world.bodies) {
          if (!b.dead && b.material === 'balloon' && b.vy < -40) {
            effects.trail(b.x, b.y + b.r, '#f7c877');
          }
        }
      }
    }
    if (now - hudAt > 150) {
      hudAt = now;
      updateHud();
      if (goals.mode === 'tower' && goals.score > best) {
        best = goals.score;
        saveBest(best);
      }
    }
    renderer.draw(world, tools, goals, effects, canvas.width, canvas.height, tools.snap);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !paused) {
      paused = true;
      document.getElementById('pause-btn').textContent = '▶ Lanjut';
    }
  });

  requestAnimationFrame(frame);
}

bindUI();
if (shot) runShot(shot);
else runGame();
