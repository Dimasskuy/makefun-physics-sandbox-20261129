// Definisi 7 material. Angka di sini yang bikin tiap material terasa beda:
// kayu ringan dan bisa patah, batu berat, karet memantul, baja nyaris tak bisa hancur,
// es licin, balon naik melawan gravitasi, bom meledak saat benturan keras.
export const MATERIALS = {
  wood: {
    label: 'Kayu', density: 0.0016, restitution: 0.12, friction: 0.55,
    color: '#b07a3e', dark: '#8a5c28', light: '#d9a55f', breakSpeed: 430,
    hint: 'Ringan, bisa patah',
  },
  stone: {
    label: 'Batu', density: 0.0042, restitution: 0.05, friction: 0.8,
    color: '#8d9299', dark: '#6b7076', light: '#b4b9bf', breakSpeed: Infinity,
    hint: 'Berat dan kuat',
  },
  rubber: {
    label: 'Karet', density: 0.0012, restitution: 0.82, friction: 0.9,
    color: '#c23b4e', dark: '#8f2434', light: '#e86a7a', breakSpeed: Infinity,
    hint: 'Memantul tinggi',
  },
  steel: {
    label: 'Baja', density: 0.0078, restitution: 0.18, friction: 0.35,
    color: '#5d6b7a', dark: '#3c4653', light: '#8fa0b3', breakSpeed: Infinity,
    hint: 'Sangat berat',
  },
  ice: {
    label: 'Es', density: 0.0011, restitution: 0.3, friction: 0.04,
    color: '#a8d8e8', dark: '#6fb3cc', light: '#dcf2fa', breakSpeed: 560,
    hint: 'Licin sekali',
  },
  balloon: {
    label: 'Balon', density: 0.0004, restitution: 0.5, friction: 0.3,
    color: '#e8a13c', dark: '#b97a1e', light: '#f7c877', breakSpeed: Infinity,
    lift: -5, hint: 'Naik ke atas',
  },
  bomb: {
    label: 'Bom', density: 0.0022, restitution: 0.1, friction: 0.5,
    color: '#23232b', dark: '#101014', light: '#4a4a58', breakSpeed: Infinity,
    explodeSpeed: 300, hint: 'Meledak saat benturan keras',
  },
};

export const MATERIAL_ORDER = ['wood', 'stone', 'rubber', 'steel', 'ice', 'balloon', 'bomb'];
