// TUMBLEWORKS — Bengkel Runtuh. Semua angka penyeimbang ada di sini, satu tempat.
// Arena diukur dalam piksel layar; gravitasi 1400 px/s^2 terasa berat tapi tetap lincah.
export const STEP = 1 / 60;
export const GRAVITY = 1400;
export const MAX_SPEED = 1300;
export const SOLVER_ITERATIONS = 8;
export const POSITION_SLOP = 0.5;
export const POSITION_PERCENT = 0.8;
export const SLEEP_SPEED = 9;
export const SLEEP_FRAMES = 30;
export const MAX_BODIES = 220;

// Dinding arena dihitung dari ukuran kanvas saat jalan; nilai awal ini hanya cadangan.
export const ARENA = {
  left: 0,
  top: 0,
  right: 1072,
  bottom: 756,
  floor: 710,
  wall: 14,
};

// Bentuk yang bisa di-spawn dari toolbar (tombol 1-5).
export const SHAPES = [
  { id: 'box', label: 'Kotak', key: '1', w: 64, h: 64 },
  { id: 'plank', label: 'Balok', key: '2', w: 130, h: 26 },
  { id: 'tri', label: 'Segitiga', key: '3', w: 72, h: 64 },
  { id: 'ball', label: 'Bola', key: '4', r: 30 },
  { id: 'wheel', label: 'Roda', key: '5', r: 26 },
];

// Alat di toolbar: pindah/drag, sambung pin, hapus, meriam.
export const TOOLS = [
  { id: 'drag', label: 'Pindah', key: 'Q' },
  { id: 'pin', label: 'Pin', key: 'W' },
  { id: 'erase', label: 'Hapus', key: 'E' },
  { id: 'cannon', label: 'Meriam', key: 'C' },
];

export const BEST_KEY = 'tumbleworks-best';
export const ROTATE_STEP = Math.PI / 12;
export const GRID = 20;
