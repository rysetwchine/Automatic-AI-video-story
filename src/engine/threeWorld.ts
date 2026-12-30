import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ActiveBuyerState,
  BackgroundId,
  CameraShot,
  CharacterDefinition,
  CharacterEmote,
  CharacterExpression,
  CharacterPose,
  CharacterProp,
  CharacterStyle,
  LocationType,
  SaleItemKind,
  SceneMood,
  StoryScene,
  TimeOfDay,
  WeatherCondition,
} from '../types/story';
import { CUTOUT_HEIGHT, CUTOUT_WIDTH, drawCharacterCutout } from './characterCutout';
import { resolveSemanticLocation } from './scenePlanner';

export const THREE_WIDTH = 720;
export const THREE_HEIGHT = 1280;

export interface WorldAnimState {
  basketFill: number;
  basketItemColor: string;
  basketItemKind?: SaleItemKind;
  showGoodsBasket: boolean;
  chestOpen: number;
  chestCoinsFill: number;
  campfireLevel: number;
  lanternLevel: number;
  flowerBloom: number;
  basketAppear: number;
  treasureAppear: number;
  campfireAppear: number;
  lanternPostAppear: number;
  flowersAppear: number;
  wellAppear: number;
  boatAppear: number;
  activeShot?: CameraShot;
  prevShot?: CameraShot;
  shotBlend?: number;
  focusObject?: string;
  emote?: CharacterEmote;
  emoteProgress?: number;
  activeBuyer?: ActiveBuyerState;
  isSellingScene?: boolean;
}

const BUYER_EXTRAS: CharacterDefinition[] = [
  {
    id: 'extra-buyer-1',
    name: 'Buyer 1',
    gender: 'female',
    age: 'adult',
    skinTone: '#b8825a',
    hairStyle: 'ponytail',
    hairColor: '#2a1a12',
    clothes: 'blouse_skirt',
    shirtColor: '#2e9e9b',
    shortsColor: '#6e3f52',
    accessories: ['flower'],
    hasGlasses: false,
    hasFreckles: false,
    hat: 'none',
  },
  {
    id: 'extra-buyer-2',
    name: 'Buyer 2',
    gender: 'male',
    age: 'adult',
    skinTone: '#8f5c3a',
    hairStyle: 'curly',
    hairColor: '#261810',
    clothes: 'vest',
    shirtColor: '#4a7fb5',
    shortsColor: '#d9a441',
    accessories: ['cap'],
    hasGlasses: false,
    hasFreckles: false,
    hat: 'cap',
  },
  {
    id: 'extra-buyer-3',
    name: 'Buyer 3',
    gender: 'male',
    age: 'child',
    skinTone: '#c4916a',
    hairStyle: 'spiky',
    hairColor: '#1f1612',
    clothes: 'overalls',
    shirtColor: '#5ea85b',
    shortsColor: '#3f6b8a',
    accessories: [],
    hasGlasses: false,
    hasFreckles: true,
    hat: 'none',
  },
];

interface MoodConfig {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  cloudTop: string;
  cloudBottom: string;
  mtnNear: string;
  mtnMid: string;
  mtnFar: string;
  hutGlow: number;
  showStars: boolean;
  sunDiscOpacity: number;
  sunDiscColor: string;
}

const MOODS: Record<BackgroundId, MoodConfig> = {
  village_farm: {
    skyTop: '#358fe8',
    skyMid: '#7bc6fa',
    skyHorizon: '#fff1d6',
    fogColor: '#e9f0ec',
    fogNear: 20,
    fogFar: 112,
    sunColor: '#fff0cc',
    sunIntensity: 2.15,
    sunPos: [14, 20, 14],
    hemiSky: '#c7e8ff',
    hemiGround: '#9a7e53',
    hemiIntensity: 1.15,
    cloudTop: '#fffdf7',
    cloudBottom: '#dbe9f7',
    mtnNear: '#5da657',
    mtnMid: '#4f9c92',
    mtnFar: '#7faec9',
    hutGlow: 0.45,
    showStars: false,
    sunDiscOpacity: 0.72,
    sunDiscColor: '#fff7d4',
  },
  sunset_farm: {
    skyTop: '#4c5199',
    skyMid: '#f08b63',
    skyHorizon: '#ffe1a3',
    fogColor: '#f7c995',
    fogNear: 20,
    fogFar: 108,
    sunColor: '#ffc17d',
    sunIntensity: 2.1,
    sunPos: [-12, 10, -22],
    hemiSky: '#ffd0a6',
    hemiGround: '#755332',
    hemiIntensity: 0.95,
    cloudTop: '#fff0d6',
    cloudBottom: '#e8a280',
    mtnNear: '#4d7349',
    mtnMid: '#4c6f82',
    mtnFar: '#8286a6',
    hutGlow: 2.2,
    showStars: false,
    sunDiscOpacity: 0.92,
    sunDiscColor: '#fff0ad',
  },
  hut_interior: {
    skyTop: '#3b95e8',
    skyMid: '#84ccfa',
    skyHorizon: '#fff3db',
    fogColor: '#ecf1eb',
    fogNear: 19,
    fogFar: 106,
    sunColor: '#ffefd0',
    sunIntensity: 2.0,
    sunPos: [-10, 18, 12],
    hemiSky: '#d4ecff',
    hemiGround: '#9c784c',
    hemiIntensity: 1.1,
    cloudTop: '#fffdf7',
    cloudBottom: '#ddebf5',
    mtnNear: '#5ca359',
    mtnMid: '#519e96',
    mtnFar: '#83b2cc',
    hutGlow: 1.1,
    showStars: false,
    sunDiscOpacity: 0.65,
    sunDiscColor: '#fff8d9',
  },
  town_market: {
    skyTop: '#2f8ce6',
    skyMid: '#7bc7fa',
    skyHorizon: '#fff2d8',
    fogColor: '#e8f0ed',
    fogNear: 21,
    fogFar: 112,
    sunColor: '#fff1d1',
    sunIntensity: 2.2,
    sunPos: [14, 22, 14],
    hemiSky: '#cceaff',
    hemiGround: '#997c51',
    hemiIntensity: 1.15,
    cloudTop: '#fffdf7',
    cloudBottom: '#dcebf7',
    mtnNear: '#5aa656',
    mtnMid: '#4d9c92',
    mtnFar: '#7eaec9',
    hutGlow: 0.35,
    showStars: false,
    sunDiscOpacity: 0.7,
    sunDiscColor: '#fff9de',
  },
  night_village: {
    skyTop: '#0d1d42',
    skyMid: '#1e3a6e',
    skyHorizon: '#42618c',
    fogColor: '#2c4870',
    fogNear: 18,
    fogFar: 102,
    sunColor: '#abcfff',
    sunIntensity: 0.92,
    sunPos: [-14, 20, -14],
    hemiSky: '#567eb5',
    hemiGround: '#2b2620',
    hemiIntensity: 0.6,
    cloudTop: '#7f98bd',
    cloudBottom: '#3c5375',
    mtnNear: '#274d3d',
    mtnMid: '#244d61',
    mtnFar: '#395d82',
    hutGlow: 3.2,
    showStars: true,
    sunDiscOpacity: 0.88,
    sunDiscColor: '#f7f2cf',
  },
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createPathTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(101);

  // Soft warm sandy-tan dirt base with grass-blended soft edges
  const edgeGrad = ctx.createLinearGradient(0, 0, size, 0);
  edgeGrad.addColorStop(0.0, '#6aa344');
  edgeGrad.addColorStop(0.09, '#8cad4b');
  edgeGrad.addColorStop(0.18, '#cbb082');
  edgeGrad.addColorStop(0.5, '#dec69b');
  edgeGrad.addColorStop(0.82, '#cbb082');
  edgeGrad.addColorStop(0.91, '#8cad4b');
  edgeGrad.addColorStop(1.0, '#6aa344');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle soft worn track shading down middle
  for (let i = 0; i < 60; i++) {
    const x = 90 + rand() * (size - 180);
    const y = rand() * size;
    const rx = 24 + rand() * 44;
    const ry = 36 + rand() * 75;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(173, 137, 89, 0.12)' : 'rgba(244, 229, 198, 0.14)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft organic grass tufts nibbling along both borders
  for (let i = 0; i < 120; i++) {
    const left = i % 2 === 0;
    const x = left ? 25 + rand() * 68 : size - 25 - rand() * 68;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(92, 152, 56, 0.5)' : 'rgba(128, 178, 66, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y, 16 + rand() * 24, 10 + rand() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Very gentle earthy speckles (kept soft so captions read effortlessly)
  for (let i = 0; i < 420; i++) {
    const x = 95 + rand() * (size - 190);
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 99, 60, 0.12)' : 'rgba(255, 246, 222, 0.15)';
    ctx.beginPath();
    ctx.arc(x, y, 1 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFieldGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(202);

  // Softer natural meadow green matched to storybook palette
  ctx.fillStyle = '#75b249';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 54;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(148, 198, 72, 0.16)' : 'rgba(84, 140, 52, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createThatchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(303);

  ctx.fillStyle = '#d9ad4c';
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal nipa shingle rows
  for (let row = 0; row < 12; row++) {
    const y = row * (size / 12);
    ctx.fillStyle = 'rgba(112, 74, 24, 0.22)';
    ctx.fillRect(0, y, size, 6);
  }

  for (let i = 0; i < 580; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 22 + rand() * 48;
    ctx.strokeStyle =
      rand() > 0.55 ? '#efd073' : rand() > 0.25 ? '#b38430' : '#855c1d';
    ctx.lineWidth = 2 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 12, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSawaliWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#c89855';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const even = (x / step + y / step) % 2 === 0;
      ctx.fillStyle = even ? '#d9af6f' : '#b28141';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      ctx.strokeStyle = 'rgba(110, 70, 28, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, step - 1, step - 1);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStonePavingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(707);

  // Warm concrete/mortar base
  ctx.fillStyle = '#928b80';
  ctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;
  const grout = 5;

  const stonePalette = ['#c8c0b3', '#bdb4a6', '#cfc8bc', '#b6ada0', '#c3bbb0'];

  for (let r = 0; r < rows; r++) {
    const offsetX = r % 2 === 0 ? 0 : tileW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * tileW + offsetX + grout * 0.5;
      const y = r * tileH + grout * 0.5;
      const w = tileW - grout;
      const h = tileH - grout;

      ctx.fillStyle = stonePalette[Math.floor(rand() * stonePalette.length)];
      ctx.fillRect(x, y, w, h);

      // Subtle bevel highlight & shadow for stone slab depth
      ctx.fillStyle = 'rgba(255, 250, 240, 0.22)';
      ctx.fillRect(x, y, w, 4);
      ctx.fillRect(x, y, 4, h);
      ctx.fillStyle = 'rgba(72, 66, 58, 0.18)';
      ctx.fillRect(x, y + h - 4, w, 4);
      ctx.fillRect(x + w - 4, y, 4, h);

      // Fine concrete grain speckles
      for (let s = 0; s < 14; s++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(60,54,48,0.09)';
        ctx.fillRect(x + rand() * w, y + rand() * h, 3 + rand() * 7, 3 + rand() * 5);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSignboardTexture(
  label: string,
  bgColor: string,
  textColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 144;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  // Clean painted wooden border frame
  ctx.strokeStyle = 'rgba(255, 248, 228, 0.72)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = textColor;
  ctx.font = '800 68px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), w / 2, h / 2 + 3);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTilledSoilTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(551);

  // Rich dark loamy tilled earth base
  ctx.fillStyle = '#4f351f';
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal furrow troughs & sunlit crests
  const furrowCount = 8;
  const furrowH = size / furrowCount;
  for (let i = 0; i < furrowCount; i++) {
    const y = i * furrowH;
    const grad = ctx.createLinearGradient(0, y, 0, y + furrowH);
    grad.addColorStop(0.0, 'rgba(34, 21, 11, 0.58)');
    grad.addColorStop(0.28, 'rgba(98, 68, 41, 0.38)');
    grad.addColorStop(0.55, 'rgba(79, 53, 31, 0.1)');
    grad.addColorStop(0.88, 'rgba(28, 17, 9, 0.55)');
    grad.addColorStop(1.0, 'rgba(34, 21, 11, 0.58)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, size, furrowH);
  }

  // Organic soil clods & damp pebbles
  for (let i = 0; i < 620; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 2 + rand() * 8;
    const ry = 1.5 + rand() * 5;
    ctx.fillStyle =
      rand() > 0.52 ? 'rgba(112, 78, 47, 0.34)' : 'rgba(32, 19, 10, 0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildTilledFarmField(maxAnisotropy: number): {
  group: THREE.Group;
  clods: Array<{ mesh: THREE.Mesh; vx: number; vz: number; height: number; delay: number }>;
} {
  const group = new THREE.Group();

  // Wide dark tilled soil plot replacing the dirt path cleanly around the digging spot
  const soilTex = createTilledSoilTexture(maxAnisotropy);
  const plot = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 22),
    new THREE.MeshStandardMaterial({
      map: soilTex,
      roughness: 0.96,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  plot.rotation.x = -Math.PI / 2;
  plot.position.set(0, 0.015, -6.5);
  plot.receiveShadow = true;
  group.add(plot);

  const ridgeMat = new THREE.MeshStandardMaterial({ color: '#472f1a', roughness: 0.96 });
  const darkClodMat = new THREE.MeshStandardMaterial({ color: '#3b2514', roughness: 0.97 });
  const sproutMatA = new THREE.MeshStandardMaterial({ color: '#58b33c', roughness: 0.78 });
  const sproutMatB = new THREE.MeshStandardMaterial({ color: '#70c949', roughness: 0.76 });

  const ridgeGeo = new THREE.CylinderGeometry(0.18, 0.34, 1, 8, 1);
  ridgeGeo.rotateZ(Math.PI / 2);

  const leafBladeGeo = new THREE.ConeGeometry(0.06, 0.28, 5);
  leafBladeGeo.translate(0, 0.14, 0);

  const addSprout = (x: number, y: number, z: number, seed: number) => {
    const r = mulberry32(seed);
    const tuft = new THREE.Group();
    tuft.position.set(x, y, z);
    const leafCount = 3 + Math.floor(r() * 2);
    for (let i = 0; i < leafCount; i++) {
      const ang = (i / leafCount) * Math.PI * 2 + r() * 0.4;
      const blade = new THREE.Mesh(leafBladeGeo, i % 2 === 0 ? sproutMatA : sproutMatB);
      blade.rotation.set(0.32 + r() * 0.22, ang, 0.15);
      blade.scale.setScalar(0.85 + r() * 0.45);
      tuft.add(blade);
    }
    group.add(tuft);
  };

  // Raised curved dark soil furrows running side-to-side across the plot (leaving a flat standing spot right at x ∈ [-0.85, 1.05], z ∈ [-2.55, -1.4])
  const furrowRows = [-8.8, -7.4, -6.0, -4.6, -3.35, -0.45, 0.75];
  furrowRows.forEach((fz, rIdx) => {
    const segments: Array<[number, number]> =
      fz > -1.0
        ? [
            [-4.6, -1.35],
            [1.4, 4.6],
          ]
        : [
            [-5.2, 5.2],
          ];
    segments.forEach(([xStart, xEnd], sIdx) => {
      const len = xEnd - xStart;
      const cx = (xStart + xEnd) * 0.5;
      const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
      ridge.scale.set(len, 0.48, 0.88);
      ridge.position.set(cx, 0.03, fz);
      ridge.receiveShadow = true;
      ridge.castShadow = true;
      group.add(ridge);

      // Young vibrant green crops sprouting along the furrows
      const cropCount = Math.max(2, Math.floor(len / 0.88));
      for (let c = 0; c < cropCount; c++) {
        const sx = xStart + 0.35 + (c / Math.max(1, cropCount - 1)) * (len - 0.7);
        // Leave a neat corridor right behind/beside Mang Cardo's shovel so silhouettes stay crisp
        if (fz > -3.6 && fz < -2.6 && sx > -0.6 && sx < 1.1) continue;
        addSprout(sx, 0.085, fz, 7000 + rIdx * 97 + sIdx * 31 + c * 13);
      }
    });
  });

  // Flanking side furrow rows directly left & right of Mang Cardo so crops surround him visibly!
  for (const [fx, fz] of [
    [-2.15, -2.0],
    [-1.45, -2.0],
    [1.65, -2.0],
    [2.35, -2.0],
  ]) {
    const sideMound = new THREE.Mesh(ridgeGeo, ridgeMat);
    sideMound.scale.set(0.62, 0.46, 0.9);
    sideMound.position.set(fx, 0.03, fz);
    sideMound.receiveShadow = true;
    group.add(sideMound);
    addSprout(fx, 0.085, fz, 8200 + Math.round((fx + 5) * 37));
  }

  // Freshly dug small dark soil mound right beside Mang Cardo's shovel blade (x=+0.66, z=-1.96)
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), darkClodMat);
  mound.scale.set(1.3, 0.36, 0.95);
  mound.position.set(0.68, 0.04, -1.96);
  mound.receiveShadow = true;
  group.add(mound);

  // Subtle scattered soil clods around the mound for tactile realism
  const clodGeo = new THREE.DodecahedronGeometry(0.055, 0);
  const scatterRand = mulberry32(9021);
  for (let i = 0; i < 14; i++) {
    const cl = new THREE.Mesh(clodGeo, i % 2 === 0 ? ridgeMat : darkClodMat);
    const a = scatterRand() * Math.PI * 2;
    const dist = 0.25 + scatterRand() * 0.65;
    cl.position.set(0.68 + Math.cos(a) * dist, 0.035, -1.96 + Math.sin(a) * dist * 0.7);
    cl.scale.setScalar(0.65 + scatterRand() * 0.85);
    cl.rotation.set(scatterRand() * 3, scatterRand() * 3, 0);
    group.add(cl);
  }

  // Animated 3D soil clumps lifted & dropped directly in sync with the cutout digging cycle
  const clods: Array<{ mesh: THREE.Mesh; vx: number; vz: number; height: number; delay: number }> = [];
  const animClodSpecs = [
    { vx: 0.28, vz: 0.06, height: 0.34, delay: 0.0 },
    { vx: 0.44, vz: -0.05, height: 0.42, delay: 0.07 },
    { vx: 0.16, vz: 0.1, height: 0.28, delay: 0.14 },
    { vx: 0.38, vz: 0.09, height: 0.31, delay: 0.2 },
    { vx: 0.12, vz: -0.09, height: 0.25, delay: 0.12 },
  ];
  for (const spec of animClodSpecs) {
    const mesh = new THREE.Mesh(clodGeo, darkClodMat);
    mesh.scale.setScalar(0.95);
    mesh.visible = false;
    group.add(mesh);
    clods.push({ mesh, ...spec });
  }

  group.visible = false;
  return { group, clods };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 192;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(38, 24, 10, 0.52)');
  grad.addColorStop(0.38, 'rgba(42, 27, 12, 0.34)');
  grad.addColorStop(0.7, 'rgba(42, 27, 12, 0.12)');
  grad.addColorStop(1.0, 'rgba(42, 27, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/**
 * Smooth, layered rounded mountain ridge built via displaced smooth sine mounds —
 * completely replacing flat triangular cones.
 */
function buildRoundedMountainRidge(
  width: number,
  depth: number,
  peaks: Array<{ cx: number; cz: number; rx: number; rz: number; h: number }>,
  material: THREE.MeshStandardMaterial
): THREE.Mesh {
  const segX = 64;
  const segZ = 18;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = 0;

    for (const p of peaks) {
      const dx = (x - p.cx) / p.rx;
      const dz = (z - p.cz) / p.rz;
      const d2 = dx * dx + dz * dz;
      // Smooth Gaussian dome shape = soft rounded cartoon mountain peak!
      y += p.h * Math.exp(-d2 * 1.65);
    }

    // Gentle organic undulation across shoulders
    y += (Math.sin(x * 0.14) * 0.5 + 0.5) * 1.15 * Math.min(1, y / 4);
    // Pin front and back edges smoothly down into the valley floor
    const zEdge = 1 - Math.pow(Math.abs(z) / (depth * 0.5), 2.4);
    y *= Math.max(0, zEdge);

    pos.setY(i, y - 0.6);
  }

  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  return mesh;
}

/**
 * Curved rice stalk cluster (3 fanned curved blades pivoted at y = 0)
 * so fields look genuinely dense, lush, and soft.
 */
function createRiceClumpGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const bladeConfigs = [
    { yaw: 0.0, lean: 0.28, w: 0.068, h: 1.12 },
    { yaw: 2.15, lean: 0.34, w: 0.062, h: 1.0 },
    { yaw: -2.05, lean: 0.3, w: 0.064, h: 1.05 },
  ];

  const segs = 3;
  let vOffset = 0;

  for (const b of bladeConfigs) {
    const cosY = Math.cos(b.yaw);
    const sinY = Math.sin(b.yaw);

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const y = t * b.h;
      const out = Math.pow(t, 2.0) * b.lean;
      const hw = (1 - t * 0.78) * b.w;

      // Local left/right points rotated by yaw
      const lx = -hw * cosY - out * sinY;
      const lz = -hw * sinY + out * cosY;
      const rx = hw * cosY - out * sinY;
      const rz = hw * sinY + out * cosY;

      positions.push(lx, y, lz, rx, y, rz);
      uvs.push(0, t, 1, t);

      if (i < segs) {
        const k = vOffset + i * 2;
        indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    vOffset += (segs + 1) * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createMangoFruitGeometry(): THREE.BufferGeometry {
  // Iconic plump golden Philippine Carabao mango: wide rounded shoulder, gentle kidney curve, tapered beak tip
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.058, 0.02),
    new THREE.Vector2(0.125, 0.075),
    new THREE.Vector2(0.168, 0.16),
    new THREE.Vector2(0.165, 0.255),
    new THREE.Vector2(0.12, 0.345),
    new THREE.Vector2(0.055, 0.415),
    new THREE.Vector2(0.012, 0.45),
    new THREE.Vector2(0.0, 0.46),
  ];
  const geo = new THREE.LatheGeometry(pts, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = y / 0.46; // 0 stem end -> 1 curved tip
    const bendX = Math.sin(t * Math.PI) * 0.058 + t * t * 0.042;
    const flattenZ = 0.76;
    pos.setXYZ(i, x * 1.12 + bendX, y, z * flattenZ);
  }
  geo.center();
  geo.computeVertexNormals();
  geo.rotateZ(Math.PI);
  return geo;
}

interface HeroVendorStallRig {
  group: THREE.Group;
  signMesh: THREE.Mesh;
  signCanvas: HTMLCanvasElement;
  signCtx: CanvasRenderingContext2D;
  signTex: THREE.CanvasTexture;
  currentSignLabel: string;
  items: Array<{
    mesh: THREE.Group;
    baseY: number;
    trayIndex: number;
    bodyMat: THREE.MeshStandardMaterial;
    mangoPart: THREE.Mesh;
    stemPart: THREE.Mesh;
    leafPart: THREE.Mesh;
    genericPart: THREE.Mesh;
  }>;
  genericGeos: Record<Exclude<SaleItemKind, 'mango'>, THREE.BufferGeometry>;
}

function paintVendorSign(
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  label: string,
  bgColor = '#b83c32'
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255, 248, 228, 0.78)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = '#fff8ea';
  ctx.font = '800 66px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), w / 2, h / 2 + 3);
  tex.needsUpdate = true;
}

function createSculptedFishGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.18, 0);
  shape.quadraticCurveTo(-0.08, 0.085, 0.09, 0.04);
  shape.lineTo(0.18, 0.09);
  shape.lineTo(0.15, 0);
  shape.lineTo(0.18, -0.09);
  shape.lineTo(0.09, -0.04);
  shape.quadraticCurveTo(-0.08, -0.085, -0.18, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Foreground hero market stall centered at (0, 0, 0):
 * - Vendor stands INSIDE behind the counter at (0, 0, -2.28), waist-up visible facing camera.
 * - Counter top at y = 0.98m (just below waist), front edge z = -1.35, back edge z = -1.97.
 * - Slim outer posts at x = -1.26 and +1.26 (wide clear opening — never hides face or emote!).
 * - High striped awning roof (front bottom y = 3.30m, valance >= 3.16m) well above head and emote.
 * - Three tilted bamboo display trays sit ON the counter holding whatever the script says is sold.
 */
function buildHeroVendorStall(sawaliTex: THREE.CanvasTexture, maxAnisotropy: number): HeroVendorStallRig {
  const group = new THREE.Group();
  const centerX = 0;

  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6838', roughness: 0.84 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: '#be884c', roughness: 0.72 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#633e1c', roughness: 0.88 });
  const sawaliMat = new THREE.MeshStandardMaterial({ map: sawaliTex, roughness: 0.9 });
  const basketMat = new THREE.MeshStandardMaterial({ color: '#cf9752', roughness: 0.84 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#8f5a2a', roughness: 0.8 });
  const insideMat = new THREE.MeshStandardMaterial({ color: '#452811', roughness: 0.96 });
  const awningMat = new THREE.MeshStandardMaterial({
    map: createAwningTexture('#d64545', '#fff5e2'),
    roughness: 0.76,
    side: THREE.DoubleSide,
  });
  const valanceRedMat = new THREE.MeshStandardMaterial({ color: '#c93434', roughness: 0.78 });
  const valanceCreamMat = new THREE.MeshStandardMaterial({ color: '#fff3da', roughness: 0.78 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#593618', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3f9128', roughness: 0.65 });

  // Warm sawali back half-wall behind vendor so he pops clearly inside his stall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.25, 0.1), sawaliMat);
  backWall.position.set(centerX, 1.125, -3.02);
  backWall.receiveShadow = true;
  group.add(backWall);

  const backRailTop = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.08, 0.14), darkWoodMat);
  backRailTop.position.set(centerX, 2.28, -3.02);
  group.add(backRailTop);

  // Wooden counter front/base
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.9, 0.56), woodMat);
  counterBase.position.set(centerX, 0.45, -1.66);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  group.add(counterBase);

  // Vertical front slat trim for rich wood plank craft
  for (let s = 0; s < 9; s++) {
    const sx = centerX - 1.08 + s * 0.27;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.8, 0.025), darkWoodMat);
    slat.position.set(sx, 0.48, -1.375);
    group.add(slat);
  }

  // Kickboard at base
  const kick = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.1, 0.6), darkWoodMat);
  kick.position.set(centerX, 0.05, -1.66);
  group.add(kick);

  // Beveled overhanging wooden countertop (top surface at EXACT y = 0.98m, right below vendor waist 1.02m!)
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.08, 0.68), counterTopMat);
  counterTop.position.set(centerX, 0.94, -1.66);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  group.add(counterTop);

  // Four slim outer bamboo corner posts (far wider than vendor body & emote!)
  const frontPostGeo = new THREE.CylinderGeometry(0.05, 0.056, 3.36, 10);
  const backPostGeo = new THREE.CylinderGeometry(0.05, 0.056, 3.74, 10);
  for (const px of [centerX - 1.26, centerX + 1.26]) {
    const fp = new THREE.Mesh(frontPostGeo, darkWoodMat);
    fp.position.set(px, 1.68, -1.4);
    fp.castShadow = true;
    group.add(fp);

    const bp = new THREE.Mesh(backPostGeo, darkWoodMat);
    bp.position.set(px, 1.87, -3.02);
    bp.castShadow = true;
    group.add(bp);
  }

  // High front crossbar well above head (2.82m) & emote (2.86m)
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.09, 0.09), darkWoodMat);
  frontBeam.position.set(centerX, 3.32, -1.4);
  group.add(frontBeam);

  // High pitched awning roof (front edge y = 3.34m rising to back y = 3.74m)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.09, 2.02), awningMat);
  roof.position.set(centerX, 3.55, -2.2);
  roof.rotation.x = -0.21;
  roof.castShadow = true;
  group.add(roof);

  // Cute high scalloped valance tabs along the front edge (bottom at y = 3.16m -> 0.30m above hat & emote!)
  const tabCount = 8;
  const tabW = 2.84 / tabCount;
  for (let i = 0; i < tabCount; i++) {
    const tab = new THREE.Mesh(
      new THREE.CylinderGeometry(tabW * 0.48, tabW * 0.48, 0.03, 10),
      i % 2 === 0 ? valanceRedMat : valanceCreamMat
    );
    tab.rotation.x = Math.PI / 2;
    tab.position.set(centerX - 1.42 + tabW * (i + 0.5), 3.24, -1.24);
    group.add(tab);
  }

  // Dynamic stall header signboard mounted clearly above awning edge
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 144;
  const signCtx = signCanvas.getContext('2d')!;
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAnisotropy;
  paintVendorSign(signCtx, signTex, 'TINDAHAN', '#b83c32');
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.42, 0.08),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.72 })
  );
  signMesh.position.set(centerX, 3.68, -1.34);
  group.add(signMesh);

  // Prepare reusable sculpted geometries for all supported sale items
  const genericGeos: Record<Exclude<SaleItemKind, 'mango'>, THREE.BufferGeometry> = {
    bread: new THREE.SphereGeometry(0.11, 10, 8),
    fish: createSculptedFishGeometry(),
    banana: new THREE.TorusGeometry(0.1, 0.036, 7, 12, Math.PI * 0.85),
    flower: new THREE.DodecahedronGeometry(0.09, 0),
    round_fruit: new THREE.SphereGeometry(0.1, 10, 10),
    parcel: new THREE.BoxGeometry(0.16, 0.14, 0.16),
    rice: new THREE.CylinderGeometry(0.09, 0.12, 0.2, 10),
    vegetable: new THREE.SphereGeometry(0.105, 8, 8),
  };
  genericGeos.bread.scale(1.4, 0.72, 0.9);
  genericGeos.vegetable.scale(1.18, 0.9, 1.05);

  const mangoGeo = createMangoFruitGeometry();
  mangoGeo.scale(0.62, 0.62, 0.62);
  const stemGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.06, 6);
  const leafGeo = new THREE.SphereGeometry(0.036, 7, 6);
  leafGeo.scale(1.45, 0.35, 0.72);

  const mangoShades = ['#ffd42b', '#ffc414', '#ffe14d'];
  const trayOffsets = [-0.72, 0.0, 0.72];
  const slotOffsets: Array<[number, number, number, number]> = [
    [-0.14, 0.08, 0.08, 0.32],
    [0.14, 0.08, 0.07, -0.35],
    [-0.1, 0.085, -0.1, 0.55],
    [0.1, 0.145, -0.02, -0.2],
  ];

  const items: HeroVendorStallRig['items'] = [];

  for (let tIdx = 0; tIdx < trayOffsets.length; tIdx++) {
    const tx = centerX + trayOffsets[tIdx];
    const trayGroup = new THREE.Group();
    trayGroup.position.set(tx, 0.985, -1.66);
    trayGroup.rotation.x = 0.16; // Gently tilt toward camera so goods & emptiness are unmistakable

    const trayBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.12, 14), basketMat);
    trayBase.position.y = 0.06;
    trayBase.castShadow = true;
    trayBase.receiveShadow = true;
    trayGroup.add(trayBase);

    const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 7, 16), rimMat);
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.y = 0.12;
    trayGroup.add(trayRim);

    const trayInside = new THREE.Mesh(new THREE.CircleGeometry(0.29, 14), insideMat);
    trayInside.rotation.x = -Math.PI / 2;
    trayInside.position.y = 0.105;
    trayGroup.add(trayInside);

    for (let sIdx = 0; sIdx < slotOffsets.length; sIdx++) {
      const [ox, oy, oz, rotY] = slotOffsets[sIdx];
      const itemWrap = new THREE.Group();
      itemWrap.position.set(ox, oy, oz);
      itemWrap.rotation.set(0.22, rotY, sIdx % 2 === 0 ? 0.92 : -0.88);

      const bodyMat = new THREE.MeshStandardMaterial({
        color: mangoShades[(tIdx + sIdx) % mangoShades.length],
        roughness: 0.34,
        metalness: 0.04,
      });

      const mangoPart = new THREE.Mesh(mangoGeo, bodyMat);
      mangoPart.castShadow = true;
      itemWrap.add(mangoPart);

      const stemPart = new THREE.Mesh(stemGeo, stemMat);
      stemPart.position.set(-0.02, 0.135, 0);
      stemPart.rotation.z = 0.35;
      itemWrap.add(stemPart);

      const leafPart = new THREE.Mesh(leafGeo, leafMat);
      leafPart.position.set(0.035, 0.14, 0.02);
      leafPart.rotation.set(0.2, 0.3, -0.4);
      itemWrap.add(leafPart);

      const genericPart = new THREE.Mesh(genericGeos.round_fruit, bodyMat);
      genericPart.castShadow = true;
      genericPart.visible = false;
      itemWrap.add(genericPart);

      trayGroup.add(itemWrap);
      items.push({
        mesh: itemWrap,
        baseY: oy,
        trayIndex: tIdx,
        bodyMat,
        mangoPart,
        stemPart,
        leafPart,
        genericPart,
      });
    }

    group.add(trayGroup);
  }

  group.visible = false;
  return {
    group,
    signMesh,
    signCanvas,
    signCtx,
    signTex,
    currentSignLabel: 'TINDAHAN',
    items,
    genericGeos,
  };
}

/**
 * Dedicated House Interior room: warm wood plank floor, cream/sawali walls,
 * framed window showing outdoor lighting, curtains, dining table, chairs, shelf, and sleeping mat.
 */
function buildHouseInsideEnvironment(sawaliTex: THREE.CanvasTexture): {
  group: THREE.Group;
  windowPaneMat: THREE.MeshBasicMaterial;
  lampLight: THREE.PointLight;
} {
  const group = new THREE.Group();

  const floorMat = new THREE.MeshStandardMaterial({ color: '#a87c50', roughness: 0.78 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#efe1c6', roughness: 0.92 });
  const lowerWallMat = new THREE.MeshStandardMaterial({ map: sawaliTex, color: '#d4b486', roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7a4e26', roughness: 0.82 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#513118', roughness: 0.88 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#d9765f', roughness: 0.86, side: THREE.DoubleSide });
  const matMat = new THREE.MeshStandardMaterial({ color: '#c7a454', roughness: 0.92 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.85 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: '#d8e4e8', roughness: 0.35 });
  const windowPaneMat = new THREE.MeshBasicMaterial({ color: '#9ed6ff' });

  // Plank floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(11, 0.2, 10), floorMat);
  floor.position.set(0, -0.08, -2.5);
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle plank strips for crisp interior perspective
  for (let i = -5; i <= 5; i++) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 10), darkWoodMat);
    seam.position.set(i * 0.95, 0.025, -2.5);
    group.add(seam);
  }

  // Back wall + lower wainscoting + side walls (front open toward camera)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 6.2, 0.24), wallMat);
  backWall.position.set(0, 3.1, -6.2);
  backWall.receiveShadow = true;
  group.add(backWall);

  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(11, 1.55, 0.28), lowerWallMat);
  wainscot.position.set(0, 0.78, -6.16);
  group.add(wainscot);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.2, 10), wallMat);
  leftWall.position.set(-5.3, 3.1, -2.5);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.2, 10), wallMat);
  rightWall.position.set(5.3, 3.1, -2.5);
  group.add(rightWall);

  // Ceiling beam & ceiling
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.2, 10.2), darkWoodMat);
  ceiling.position.set(0, 6.1, -2.5);
  group.add(ceiling);

  // Framed window showing sky tint + warm curtains
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.85), windowPaneMat);
  winPane.position.set(0, 3.35, -6.04);
  group.add(winPane);

  const frameBars: Array<[number, number, number, number]> = [
    [0, 4.3, 2.7, 0.14],
    [0, 2.4, 2.7, 0.14],
    [-1.28, 3.35, 0.14, 1.98],
    [1.28, 3.35, 0.14, 1.98],
    [0, 3.35, 0.08, 1.85],
    [0, 3.35, 2.5, 0.08],
  ];
  for (const [fx, fy, fw, fh] of frameBars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.12), darkWoodMat);
    bar.position.set(fx, fy, -6.02);
    group.add(bar);
  }
  for (const cx of [-1.42, 1.42]) {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.15, 0.06), curtainMat);
    curtain.position.set(cx, 3.32, -5.94);
    group.add(curtain);
  }

  // Hanging warm ceiling lamp
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), darkWoodMat);
  cord.position.set(0, 5.4, -2.8);
  group.add(cord);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.34, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f3d284', emissive: '#ffba49', emissiveIntensity: 0.7, side: THREE.DoubleSide })
  );
  shade.position.set(0, 4.65, -2.8);
  group.add(shade);
  const lampLight = new THREE.PointLight('#ffd28c', 8.5, 14, 1.5);
  lampLight.position.set(0, 4.3, -2.6);
  group.add(lampLight);

  // Dining table & simple chair on left-back
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 1.15), woodMat);
  tableTop.position.set(-1.95, 0.92, -4.55);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  group.add(tableTop);
  for (const [lx, lz] of [
    [-2.85, -4.95],
    [-1.05, -4.95],
    [-2.85, -4.15],
    [-1.05, -4.15],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), darkWoodMat);
    leg.position.set(lx, 0.45, lz);
    group.add(leg);
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.12, 10), ceramicMat);
  bowl.position.set(-1.95, 1.03, -4.55);
  group.add(bowl);

  // Woven sleeping banig mat & pillow on right side
  const banig = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.04, 1.35), matMat);
  banig.position.set(1.85, 0.04, -4.35);
  banig.receiveShadow = true;
  group.add(banig);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.42), pillowMat);
  pillow.position.set(2.25, 0.14, -4.35);
  group.add(pillow);

  // Small wooden shelf on right wall with books & pot
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.36), darkWoodMat);
  shelf.position.set(2.35, 3.2, -5.92);
  group.add(shelf);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.24, 9), new THREE.MeshStandardMaterial({ color: '#c46a47', roughness: 0.7 }));
  pot.position.set(2.0, 3.36, -5.92);
  group.add(pot);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.22), new THREE.MeshStandardMaterial({ color: '#3b6ea5', roughness: 0.75 }));
  book.position.set(2.55, 3.38, -5.92);
  group.add(book);

  group.visible = false;
  return { group, windowPaneMat, lampLight };
}

/**
 * Dedicated Town / Barangay Road environment:
 * asphalt/concrete road with dashed center lines, curbs, utility poles, wires, roadside houses & hedges.
 */
function buildRoadEnvironment(): THREE.Group {
  const group = new THREE.Group();

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#565960', roughness: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f2cb57', roughness: 0.75 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#c9c2b8', roughness: 0.92 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#7a756f', roughness: 0.9 });
  const wireMat = new THREE.LineBasicMaterial({ color: '#2b2d30' });
  const bushMat = new THREE.MeshStandardMaterial({ color: '#4c943d', roughness: 0.85 });
  const houseWalls = ['#e8d8bd', '#d4e2d4', '#ebd2c5', '#d9dfeb'];
  const roofColors = ['#8c4b3b', '#4d6f82', '#9c6838', '#66756f'];

  // Main paved road receding into horizon
  const roadSlab = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 72), asphaltMat);
  roadSlab.rotation.x = -Math.PI / 2;
  roadSlab.position.set(0, 0.018, -26);
  roadSlab.receiveShadow = true;
  group.add(roadSlab);

  // Dashed yellow center stripes
  for (let z = 6; z > -58; z -= 3.6) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 1.55), stripeMat);
    dash.position.set(0, 0.025, z);
    group.add(dash);
  }

  // Raised concrete sidewalks & curbs
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 72), sidewalkMat);
    curb.position.set(side * 3.5, 0.07, -26);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Utility poles & overhead wires
  const poleZ = [-6, -18, -30, -42];
  for (const pz of poleZ) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 6.4, 8), poleMat);
    pole.position.set(-3.9, 3.2, pz);
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.12), poleMat);
    arm.position.set(-3.6, 6.0, pz);
    group.add(arm);
  }
  const wirePts = [
    new THREE.Vector3(-3.2, 6.0, 4),
    new THREE.Vector3(-3.2, 5.7, -6),
    new THREE.Vector3(-3.2, 5.45, -18),
    new THREE.Vector3(-3.2, 5.45, -30),
    new THREE.Vector3(-3.2, 5.5, -42),
  ];
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), wireMat));

  // Simple roadside barangay houses & bushes set cleanly back from the road
  for (let i = 0; i < 6; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const hz = -9.5 - Math.floor(i / 2) * 12.5 - (side > 0 ? 3 : 0);
    const house = new THREE.Group();
    house.position.set(side * 7.6, 0, hz);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.8, 3.8),
      new THREE.MeshStandardMaterial({ color: houseWalls[i % houseWalls.length], roughness: 0.88 })
    );
    body.position.y = 1.4;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 1.4, 4),
      new THREE.MeshStandardMaterial({ color: roofColors[i % roofColors.length], roughness: 0.78 })
    );
    roof.position.y = 3.5;
    roof.rotation.y = Math.PI / 4;
    house.add(roof);

    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 7), bushMat);
    bush.position.set(side * -2.6, 0.45, 1.1);
    bush.scale.set(1.2, 0.85, 1);
    house.add(bush);

    group.add(house);
  }

  group.visible = false;
  return group;
}

/**
 * Dedicated School Campus environment (paaralan):
 * concrete courtyard, wide green-and-cream schoolhouse, painted "PAARALAN" signboard,
 * blue corrugated roof, louver windows, flagpole with tricolor flag, and perimeter shrubs.
 */
function buildSchoolEnvironment(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();

  const courtTex = createStonePavingTexture(maxAnisotropy);
  const courtyard = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 48),
    new THREE.MeshStandardMaterial({
      map: courtTex,
      color: '#ded8ce',
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.set(0, 0.014, -14);
  courtyard.receiveShadow = true;
  group.add(courtyard);

  const wallCreamMat = new THREE.MeshStandardMaterial({ color: '#f3ebd8', roughness: 0.88 });
  const wallGreenMat = new THREE.MeshStandardMaterial({ color: '#4c8a64', roughness: 0.86 });
  const roofBlueMat = new THREE.MeshStandardMaterial({ color: '#396894', roughness: 0.65, metalness: 0.15 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#e6dfd2', roughness: 0.84 });
  const winGlassMat = new THREE.MeshStandardMaterial({ color: '#7ea8c4', roughness: 0.3, metalness: 0.1 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#7a4d26', roughness: 0.8 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#46913a', roughness: 0.82 });

  // Main schoolhouse building centered behind the courtyard
  const building = new THREE.Group();
  building.position.set(0, 0, -13.2);

  const body = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.6, 4.4), wallCreamMat);
  body.position.y = 1.8;
  body.castShadow = true;
  body.receiveShadow = true;
  building.add(body);

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.05, 4.48), wallGreenMat);
  baseTrim.position.y = 0.525;
  building.add(baseTrim);

  // Covered front walkway columns
  for (const cx of [-4.8, -2.4, 0, 2.4, 4.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.28), pillarMat);
    col.position.set(cx, 1.65, 2.8);
    col.castShadow = true;
    building.add(col);
  }
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.22, 1.4), pillarMat);
  porchFloor.position.set(0, 0.11, 2.5);
  building.add(porchFloor);

  // Entrance door & classroom windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.25, 0.1), doorMat);
  door.position.set(0, 1.18, 2.21);
  building.add(door);

  for (const wx of [-3.6, -1.8, 1.8, 3.6]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.15, 0.1), winGlassMat);
    win.position.set(wx, 1.95, 2.22);
    building.add(win);
  }

  // Blue corrugated pitched roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.24, 6.2), roofBlueMat);
  roof.position.set(0, 3.95, 0.45);
  roof.rotation.x = 0.24;
  roof.castShadow = true;
  building.add(roof);

  // Bold "PAARALAN" signboard
  const signTex = createSignboardTexture('PAARALAN', '#2f6b4a', '#fff9ea', maxAnisotropy);
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.82, 0.12),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.72 })
  );
  sign.position.set(0, 3.35, 3.05);
  building.add(sign);

  group.add(building);

  // Flagpole in courtyard right side so the character stands unobstructed
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, 5.2, 8),
    new THREE.MeshStandardMaterial({ color: '#dde3e8', roughness: 0.4, metalness: 0.5 })
  );
  pole.position.set(2.35, 2.6, -7.8);
  pole.castShadow = true;
  group.add(pole);

  const flagBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.28, 8), pillarMat);
  flagBase.position.set(2.35, 0.14, -7.8);
  group.add(flagBase);

  // Clean colorful waving flag
  const flagTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.3, 0.04),
    new THREE.MeshStandardMaterial({ color: '#2b5ca8', roughness: 0.8 })
  );
  flagTop.position.set(2.94, 4.92, -7.8);
  group.add(flagTop);
  const flagBot = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.3, 0.04),
    new THREE.MeshStandardMaterial({ color: '#ce3b3b', roughness: 0.8 })
  );
  flagBot.position.set(2.94, 4.62, -7.8);
  group.add(flagBot);

  // Low shrubs flanking the school entrance
  for (const sx of [-4.6, -3.5, 3.5, 4.6]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 7), shrubMat);
    sh.position.set(sx, 0.38, -10.2);
    sh.scale.set(1.25, 0.85, 0.95);
    group.add(sh);
  }

  group.visible = false;
  return group;
}

/**
 * Dedicated Backyard Vegetable Garden (bakuran / yard) with raised wooden beds & leafy vegetables.
 */
function buildYardGardenRig(): THREE.Group {
  const group = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ color: '#8f5e32', roughness: 0.88 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#4d321c', roughness: 0.96 });
  const leafMatA = new THREE.MeshStandardMaterial({ color: '#4ea836', roughness: 0.78 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: '#6ac445', roughness: 0.75 });
  const tomatoMat = new THREE.MeshStandardMaterial({ color: '#dc4b38', roughness: 0.45 });

  const beds: Array<[number, number, number, number]> = [
    [-2.05, -3.8, 1.55, 2.2],
    [2.05, -3.8, 1.55, 2.2],
    [-2.05, -6.9, 1.55, 2.2],
    [2.05, -6.9, 1.55, 2.2],
  ];
  const leafGeo = new THREE.ConeGeometry(0.09, 0.36, 5);
  leafGeo.translate(0, 0.18, 0);

  beds.forEach(([bx, bz, bw, bd], bIdx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.24, bd), boardMat);
    frame.position.set(bx, 0.12, bz);
    frame.castShadow = true;
    frame.receiveShadow = true;
    group.add(frame);

    const dirt = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.16, 0.22, bd - 0.16), soilMat);
    dirt.position.set(bx, 0.16, bz);
    dirt.receiveShadow = true;
    group.add(dirt);

    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c += 2) {
        const tuft = new THREE.Group();
        tuft.position.set(bx + c * 0.34, 0.25, bz + r * 0.58);
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + bIdx * 0.4;
          const lf = new THREE.Mesh(leafGeo, (k + bIdx) % 2 === 0 ? leafMatA : leafMatB);
          lf.rotation.set(0.38, ang, 0.12);
          tuft.add(lf);
        }
        if ((bIdx + r + 3) % 3 === 0) {
          const tom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 7), tomatoMat);
          tom.position.set(0.08, 0.12, 0.08);
          tuft.add(tom);
        }
        group.add(tuft);
      }
    }
  });

  group.visible = false;
  return group;
}

/**
 * Rich, fuller Bahay Kubo positioned cleanly on the left showing walls,
 * window with awning shutter, bamboo doorway, porch, front stairs, stilts, and thick thatched roof.
 */
function buildBahayKubo(
  thatchTex: THREE.CanvasTexture,
  sawaliTex: THREE.CanvasTexture
): { group: THREE.Group; windowMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const bambooMat = new THREE.MeshStandardMaterial({ color: '#c99b52', roughness: 0.74 });
  const darkBambooMat = new THREE.MeshStandardMaterial({ color: '#7d5426', roughness: 0.86 });
  const sawaliMat = new THREE.MeshStandardMaterial({ map: sawaliTex, roughness: 0.88 });
  const thatchMat = new THREE.MeshStandardMaterial({
    map: thatchTex,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#634329',
    emissive: '#ffbc59',
    emissiveIntensity: 0.45,
    roughness: 0.52,
  });

  // 4 Bamboo stilts + diagonal brace poles resting flush on y = 0
  const stiltGeo = new THREE.CylinderGeometry(0.12, 0.14, 1.55, 10);
  for (const [sx, sz] of [
    [-1.45, -1.2],
    [1.45, -1.2],
    [-1.45, 1.2],
    [1.45, 1.2],
  ]) {
    const stilt = new THREE.Mesh(stiltGeo, darkBambooMat);
    stilt.position.set(sx, 0.77, sz);
    stilt.castShadow = true;
    stilt.receiveShadow = true;
    group.add(stilt);
  }
  // Cross slats under stilts
  const skirtFront = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 0.12), bambooMat);
  skirtFront.position.set(0, 0.7, 1.2);
  group.add(skirtFront);

  // Raised wooden platform deck & wide porch
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.22, 3.35), bambooMat);
  deck.position.set(0, 1.58, 0.28);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Woven sawali bamboo walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.05, 2.08, 2.55), sawaliMat);
  walls.position.set(0, 2.7, -0.04);
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Vertical bamboo corner framing poles for crisp bahay kubo craftsmanship
  const trimGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.18, 8);
  for (const [tx, tz] of [
    [-1.53, 1.24],
    [1.53, 1.24],
    [-1.53, -1.32],
    [1.53, -1.32],
  ]) {
    const trim = new THREE.Mesh(trimGeo, darkBambooMat);
    trim.position.set(tx, 2.7, tz);
    group.add(trim);
  }

  // Doorway facing path + dark frame
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.08), darkBambooMat);
  doorFrame.position.set(-0.62, 2.4, 1.24);
  group.add(doorFrame);
  const doorInner = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.36, 0.09), new THREE.MeshStandardMaterial({ color: '#452b18', roughness: 0.9 }));
  doorInner.position.set(-0.62, 2.36, 1.25);
  group.add(doorInner);

  // Prominent front window with bamboo mullions & propped awning shutter
  const winFrameFront = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.92, 0.08), darkBambooMat);
  winFrameFront.position.set(0.68, 2.74, 1.24);
  group.add(winFrameFront);
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.74, 0.09), windowMat);
  frontWin.position.set(0.68, 2.74, 1.25);
  group.add(frontWin);
  // Window sill bar & cross mullion
  const frontMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.11), darkBambooMat);
  frontMullionV.position.set(0.68, 2.74, 1.26);
  group.add(frontMullionV);
  const frontShutter = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.72), thatchMat);
  frontShutter.position.set(0.68, 3.16, 1.56);
  frontShutter.rotation.x = 0.34;
  frontShutter.castShadow = true;
  group.add(frontShutter);

  // Side window facing viewer/path
  const sideWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 1.02), darkBambooMat);
  sideWinFrame.position.set(1.53, 2.74, 0.0);
  group.add(sideWinFrame);
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.74, 0.84), windowMat);
  sideWin.position.set(1.54, 2.74, 0.0);
  group.add(sideWin);
  const sideShutter = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.98), thatchMat);
  sideShutter.position.set(1.86, 3.14, 0.0);
  sideShutter.rotation.z = -0.34;
  sideShutter.castShadow = true;
  group.add(sideShutter);

  // Thick overhanging thatched nipa gable roof
  const roofSlopeGeo = new THREE.BoxGeometry(4.75, 0.28, 3.25);
  const leftSlope = new THREE.Mesh(roofSlopeGeo, thatchMat);
  leftSlope.position.set(0, 4.5, -1.04);
  leftSlope.rotation.x = -0.68;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;
  group.add(leftSlope);

  const rightSlope = new THREE.Mesh(roofSlopeGeo, thatchMat);
  rightSlope.position.set(0, 4.5, 0.99);
  rightSlope.rotation.x = 0.68;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;
  group.add(rightSlope);

  // Gable sawali triangle wall filler
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.35, 0);
  gableShape.lineTo(1.35, 0);
  gableShape.lineTo(0, 1.78);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 3.04, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  const gable = new THREE.Mesh(gableGeo, sawaliMat);
  gable.position.set(-1.52, 3.72, 0.0);
  gable.castShadow = true;
  group.add(gable);

  // Bamboo ridge beam cap
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.9, 8), darkBambooMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 5.48, -0.02);
  ridge.castShadow = true;
  group.add(ridge);

  // Clear visible front wooden bamboo stairs + handrails
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.11, 0.28), darkBambooMat);
    step.position.set(-0.62, 0.3 + i * 0.38, 2.75 - i * 0.26);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }
  const railGeo = new THREE.CylinderGeometry(0.065, 0.065, 2.05, 8);
  for (const rx of [-1.1, -0.14]) {
    const rail = new THREE.Mesh(railGeo, bambooMat);
    rail.position.set(rx, 0.85, 2.38);
    rail.rotation.x = -0.58;
    rail.castShadow = true;
    group.add(rail);
  }

  // Porch railing along right half
  const pPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.86, 8);
  for (const px of [0.15, 0.9, 1.6]) {
    const post = new THREE.Mesh(pPostGeo, bambooMat);
    post.position.set(px, 2.06, 1.84);
    post.castShadow = true;
    group.add(post);
  }
  const porchTopRail = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.08), darkBambooMat);
  porchTopRail.position.set(0.88, 2.46, 1.84);
  group.add(porchTopRail);

  // Cute potted plant beside stairs
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.16, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: '#c4643f', roughness: 0.78 })
  );
  pot.position.set(0.85, 0.17, 2.42);
  pot.castShadow = true;
  group.add(pot);
  const bush = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.3, 2),
    new THREE.MeshStandardMaterial({ color: '#459e3c', roughness: 0.82 })
  );
  bush.position.set(0.85, 0.46, 2.42);
  bush.castShadow = true;
  group.add(bush);

  return { group, windowMat };
}

function buildMangoTree(seed: number, withMangoes: boolean): { group: THREE.Group; canopy: THREE.Group } {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const canopy = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#754e2e', roughness: 0.94 });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.2, 1.5, 0.08),
    new THREE.Vector3(-0.08, 3.0, -0.05),
    new THREE.Vector3(-0.18, 4.35, 0.04),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.4, 10, false), trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const rootBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 0.85, 10), trunkMat);
  rootBase.position.y = 0.42;
  rootBase.castShadow = true;
  rootBase.receiveShadow = true;
  group.add(rootBase);

  // Forked branches
  const branchEnds: Array<[number, number, number]> = [
    [-1.25, 4.9, 0.45],
    [1.15, 4.95, -0.35],
    [0.05, 5.4, 0.75],
    [-0.4, 5.05, -0.95],
  ];
  for (const end of branchEnds) {
    const bc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 3.4, 0),
      new THREE.Vector3(end[0] * 0.5, 4.25, end[2] * 0.5),
      new THREE.Vector3(end[0], end[1], end[2]),
    ]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bc, 6, 0.19, 7, false), trunkMat);
    branch.castShadow = true;
    group.add(branch);
  }

  // Fuller, rounder cartoon foliage canopy (softer natural mango greens)
  const leafColors = ['#3fa643', '#52ba45', '#348f3c', '#63c44d', '#3e9c40'];
  const lobeData: Array<[number, number, number, number]> = [
    [0, 5.55, 0, 1.85],
    [-1.25, 5.0, 0.42, 1.38],
    [1.18, 5.05, -0.22, 1.42],
    [-0.45, 5.15, 1.05, 1.32],
    [0.52, 5.2, 0.95, 1.24],
    [0, 6.42, 0.08, 1.35],
    [-0.95, 5.65, -0.82, 1.25],
    [0.9, 5.7, -0.85, 1.22],
    [-0.2, 5.95, 0.9, 1.1],
  ];
  const lobeGeo = new THREE.SphereGeometry(1, 14, 12);
  lobeData.forEach(([lx, ly, lz, s], idx) => {
    const lobe = new THREE.Mesh(
      lobeGeo,
      new THREE.MeshStandardMaterial({
        color: leafColors[idx % leafColors.length],
        roughness: 0.82,
      })
    );
    lobe.position.set(lx, ly, lz);
    lobe.scale.set(
      s * (0.98 + rand() * 0.14),
      s * (0.8 + rand() * 0.14),
      s * (0.98 + rand() * 0.14)
    );
    lobe.castShadow = true;
    lobe.receiveShadow = true;
    canopy.add(lobe);
  });

  if (withMangoes) {
    const mangoGeo = createMangoFruitGeometry();
    const mangoColors = ['#ffd42b', '#ffc91f', '#ffe04d'];
    const spots: Array<[number, number, number]> = [
      [-1.18, 4.18, 0.85],
      [-0.55, 4.28, 1.35],
      [0.18, 4.22, 1.42],
      [0.85, 4.25, 0.95],
      [-0.85, 4.82, 1.2],
      [0.58, 4.85, 1.15],
    ];
    spots.forEach(([mx, my, mz], idx) => {
      const m = new THREE.Mesh(
        mangoGeo,
        new THREE.MeshStandardMaterial({
          color: mangoColors[idx % mangoColors.length],
          roughness: 0.45,
        })
      );
      m.position.set(mx, my, mz);
      m.scale.setScalar(0.85 + rand() * 0.3);
      m.castShadow = true;
      canopy.add(m);
    });
  }

  group.add(canopy);
  return { group, canopy };
}

/**
 * Lush tropical banana plant clump with arched broad paddle leaves.
 */
function buildBananaPlant(seed: number): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();

  const stemMat = new THREE.MeshStandardMaterial({ color: '#588c32', roughness: 0.82 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: '#52b83e',
    roughness: 0.7,
    side: THREE.DoubleSide,
  });

  // Curved broad banana leaf geometry
  const leafGeo = new THREE.PlaneGeometry(0.68, 2.35, 3, 7);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const t = Math.max(0, Math.min(1, (lp.getY(i) + 1.175) / 2.35)); // 0..1 base to tip
    const x = lp.getX(i);
    const widthProfile = Math.sin(Math.pow(t, 0.7) * Math.PI);
    lp.setX(i, x * (0.25 + widthProfile * 0.95));
    // Arch gracefully outward and droop at tip
    lp.setY(i, t * 1.45 - Math.pow(t, 2.2) * 0.65);
    lp.setZ(i, t * 1.45 + Math.abs(x) * 0.14);
  }
  leafGeo.computeVertexNormals();

  // Main & secondary green pseudostems
  const stemConfigs: Array<[number, number, number]> = [
    [0, 0, 1.0],
    [0.42, -0.25, 0.72],
  ];
  for (const [ox, oz, sc] of stemConfigs) {
    const h = 1.65 * sc;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11 * sc, 0.17 * sc, h, 8),
      stemMat
    );
    stem.position.set(ox, h / 2, oz);
    stem.castShadow = true;
    group.add(stem);

    const leaves = sc > 0.85 ? 6 : 4;
    for (let i = 0; i < leaves; i++) {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(ox, h * 0.92, oz);
      leaf.rotation.y = (i / leaves) * Math.PI * 2 + rand() * 0.35;
      leaf.rotation.x = 0.08 + rand() * 0.22;
      leaf.scale.setScalar(sc * (0.85 + rand() * 0.25));
      leaf.castShadow = true;
      group.add(leaf);
    }
  }

  return group;
}

function buildCoconutPalm(seed: number): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#876542', roughness: 0.92 });
  const leanX = (rand() - 0.5) * 1.35;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.45, 2.7, 0.1),
    new THREE.Vector3(leanX, 6.1, (rand() - 0.5) * 0.4),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.21, 8, false), trunkMat);
  trunk.castShadow = true;
  group.add(trunk);

  const top = curve.getPoint(1);

  // Small cluster of coconuts under fronds
  const cocoGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const cocoMat = new THREE.MeshStandardMaterial({ color: '#6b4d23', roughness: 0.82 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(cocoGeo, cocoMat);
    coco.position.set(top.x + Math.cos(a) * 0.24, top.y - 0.22, top.z + Math.sin(a) * 0.24);
    group.add(coco);
  }

  const frondMat = new THREE.MeshStandardMaterial({
    color: '#3ca841',
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const frondGeo = new THREE.PlaneGeometry(0.66, 2.9, 2, 6);
  const fp = frondGeo.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const t = Math.max(0, Math.min(1, (fp.getY(i) + 1.45) / 2.9));
    const w = Math.sin(t * Math.PI);
    fp.setX(i, fp.getX(i) * (0.2 + w * 0.95));
    fp.setY(i, t * 0.95 - Math.pow(t, 2.1) * 1.15);
    fp.setZ(i, t * 2.45);
  }
  frondGeo.computeVertexNormals();

  for (let i = 0; i < 8; i++) {
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.position.copy(top);
    frond.rotation.y = (i / 8) * Math.PI * 2 + rand() * 0.2;
    frond.rotation.x = 0.05 + rand() * 0.16;
    frond.castShadow = true;
    group.add(frond);
  }

  return group;
}

/**
 * Cute 3D cartoon carabao (water buffalo) grazing peacefully far in the back paddy field.
 */
function buildCarabao(): { group: THREE.Group; head: THREE.Group; tail: THREE.Mesh } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#474c52', roughness: 0.88 });
  const snoutMat = new THREE.MeshStandardMaterial({ color: '#5c585a', roughness: 0.76 });
  const hornMat = new THREE.MeshStandardMaterial({ color: '#33302d', roughness: 0.55 });

  // Rounded barrel body
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.05, 8, 12), bodyMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.set(0, 1.02, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // 4 sturdy legs flush at y = 0
  const legGeo = new THREE.CylinderGeometry(0.14, 0.11, 0.92, 8);
  for (const [lx, lz] of [
    [-0.55, 0.3],
    [-0.55, -0.3],
    [0.52, 0.3],
    [0.52, -0.3],
  ]) {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(lx, 0.46, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  // Head pivot for gentle grazing bob
  const head = new THREE.Group();
  head.position.set(0.88, 1.2, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), bodyMat);
  skull.scale.set(1.2, 0.92, 0.88);
  skull.position.set(0.25, 0.05, 0);
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.4), snoutMat);
  snout.position.set(0.62, -0.05, 0);
  head.add(snout);

  // Iconic sweeping curved carabao horns!
  for (const side of [-1, 1]) {
    const hCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.24, side * 0.2),
      new THREE.Vector3(-0.22, 0.32, side * 0.56),
      new THREE.Vector3(-0.56, 0.52, side * 0.72),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 8, 0.065, 6, false), hornMat);
    head.add(horn);

    // Floppy ears
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bodyMat);
    ear.scale.set(0.9, 0.5, 1.4);
    ear.position.set(0.12, 0.08, side * 0.38);
    head.add(ear);
  }
  group.add(head);

  // Swishing tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.65, 6), bodyMat);
  tail.position.set(-0.98, 0.78, 0);
  tail.rotation.z = -0.35;
  group.add(tail);

  return { group, head, tail };
}

function buildBambooFenceSide(side: -1 | 1): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#c49652', roughness: 0.78 });
  const nodeMat = new THREE.MeshStandardMaterial({ color: '#7d5628', roughness: 0.9 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#d4a962', roughness: 0.76 });

  const postGeo = new THREE.CylinderGeometry(0.075, 0.09, 1.24, 8);
  const ringGeo = new THREE.TorusGeometry(0.082, 0.016, 6, 10);
  const zStart = 5;
  const zEnd = -42;
  const spacing = 3.4;
  const xBase = side * 2.45;

  for (let z = zStart; z >= zEnd; z -= spacing) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(xBase, 0.62, z);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    for (const ry of [0.46, 0.96]) {
      const ring = new THREE.Mesh(ringGeo, nodeMat);
      ring.position.set(xBase, ry, z);
      ring.rotation.x = Math.PI / 2;
      group.add(ring);
    }

    if (z - spacing >= zEnd) {
      const railGeo = new THREE.CylinderGeometry(0.044, 0.048, spacing + 0.12, 7);
      for (const ry of [0.46, 0.95]) {
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(xBase - side * 0.055, ry, z - spacing / 2);
        rail.castShadow = true;
        group.add(rail);
      }
    }
  }

  return group;
}

/**
 * Soft, fluffy, separate cartoon cloud with subtle warm underside tint.
 */
function buildSoftCloud(
  seed: number,
  topMat: THREE.MeshBasicMaterial,
  bottomMat: THREE.MeshBasicMaterial
): THREE.Group {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const sphereGeo = new THREE.SphereGeometry(1, 14, 12);

  // Soft wide warm-tinted underside puff bed
  const base = new THREE.Mesh(sphereGeo, bottomMat);
  base.scale.set(3.2, 0.65, 1.3);
  base.position.set(0, -0.18, 0);
  group.add(base);

  const puffOffsets: Array<[number, number, number]> = [
    [-1.7, 0.12, 1.2],
    [-0.4, 0.68, 1.55],
    [1.1, 0.32, 1.28],
    [2.1, -0.02, 0.92],
  ];
  for (const [px, py, s] of puffOffsets) {
    const puff = new THREE.Mesh(sphereGeo, topMat);
    puff.position.set(px + (rand() - 0.5) * 0.25, py + (rand() - 0.5) * 0.15, (rand() - 0.5) * 0.25);
    puff.scale.set(s * 1.15, s * 0.88, s * 0.85);
    group.add(puff);
  }
  return group;
}

/**
 * Simple charming V-wing bird mesh for soaring distant village birds.
 */
function buildBird(): { group: THREE.Group; leftWing: THREE.Group; rightWing: THREE.Group } {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#3b4d63', side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(0.68, 0.16);

  const leftWing = new THREE.Group();
  const lwMesh = new THREE.Mesh(wingGeo, mat);
  lwMesh.position.set(-0.34, 0, 0);
  lwMesh.rotation.x = -Math.PI / 2;
  leftWing.add(lwMesh);

  const rightWing = new THREE.Group();
  const rwMesh = new THREE.Mesh(wingGeo, mat);
  rwMesh.position.set(0.34, 0, 0);
  rwMesh.rotation.x = -Math.PI / 2;
  rightWing.add(rwMesh);

  group.add(leftWing);
  group.add(rightWing);
  return { group, leftWing, rightWing };
}

function createAwningTexture(stripeA: string, stripeB: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const stripes = 8;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * sw, 0, sw, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dedicated Filipino "palengke" (town market) 3D plaza environment:
 * - Stone/concrete paved ground & curb strips (replaces dirt farm path completely).
 * - Close muted flanking stalls with vegetables (GULAY), fresh fish (ISDA), fruit (PRUTAS), and rice sacks (BIGAS).
 * - Covered market pavilion roof ("PALENGKE") and warm pastel town houses/shophouses in the background.
 * - Crates, woven kaing baskets, rice sacks, painted wooden signboards, and multi-row hanging banderitas.
 * - Zero background characters (strictly keeps the no-invented-characters rule).
 */
function buildMarketEnvironment(
  maxAnisotropy: number,
  sawaliTex: THREE.CanvasTexture
): { group: THREE.Group; stallFruits: THREE.Mesh[] } {
  const group = new THREE.Group();
  const stallFruits: THREE.Mesh[] = [];

  // Shared muted materials so Mang Cardo's bright centered hero stall stays the focus
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c7852', roughness: 0.88 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#6b5035', roughness: 0.92 });
  const crateMat = new THREE.MeshStandardMaterial({ color: '#c29c68', roughness: 0.86 });
  const basketMat = new THREE.MeshStandardMaterial({ color: '#b98d54', roughness: 0.9 });
  const burlapMat = new THREE.MeshStandardMaterial({ color: '#c9b28a', roughness: 0.96 });
  const twineMat = new THREE.MeshStandardMaterial({ color: '#7a5c39', roughness: 0.95 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b8b1a6', roughness: 0.92 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#9f988c', roughness: 0.94 });
  const sawaliMat = new THREE.MeshStandardMaterial({ map: sawaliTex, color: '#d8ccb8', roughness: 0.92 });
  const roofMetalMat = new THREE.MeshStandardMaterial({ color: '#7c8a91', roughness: 0.72, metalness: 0.12 });
  const tileRoofMat = new THREE.MeshStandardMaterial({ color: '#a8654b', roughness: 0.85 });
  const slateRoofMat = new THREE.MeshStandardMaterial({ color: '#5f6f7a', roughness: 0.82 });
  const iceMat = new THREE.MeshStandardMaterial({ color: '#d9eff7', roughness: 0.25, metalness: 0.05 });

  // Soft muted awnings for secondary stalls so hero red-cream stall leads the eye
  const gulayAwning = new THREE.MeshStandardMaterial({
    map: createAwningTexture('#5e8f75', '#f2efe6'),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const isdaAwning = new THREE.MeshStandardMaterial({
    map: createAwningTexture('#587fa0', '#f0f4f7'),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const prutasAwning = new THREE.MeshStandardMaterial({
    map: createAwningTexture('#c28c44', '#f7f1e3'),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const bigasAwning = new THREE.MeshStandardMaterial({
    map: createAwningTexture('#9c6e55', '#f5eee4'),
    roughness: 0.82,
    side: THREE.DoubleSide,
  });

  // 1) Wide stone/concrete paved plaza floor covering the entire market view (hides farm ground cleanly)
  const stoneTex = createStonePavingTexture(maxAnisotropy);
  const plazaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({
      map: stoneTex,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.set(0, 0.012, -16);
  plazaFloor.receiveShadow = true;
  group.add(plazaFloor);

  // Subtle concrete walkway curb strips flanking the open stall plaza (outside buyer walk lane!)
  for (const cx of [-2.4, 2.4]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 15.5), curbMat);
    curb.position.set(cx, 0.03, -11.8);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // Reusable prop builders (crates, woven baskets, plump rice sacks)
  const addCrate = (parent: THREE.Object3D, x: number, y: number, z: number, w = 0.56, h = 0.36, d = 0.44, rotY = 0) => {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), crateMat);
    crate.position.set(x, y + h / 2, z);
    crate.rotation.y = rotY;
    crate.castShadow = true;
    crate.receiveShadow = true;
    parent.add(crate);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.05, d + 0.03), darkWoodMat);
    rim.position.set(x, y + h - 0.025, z);
    rim.rotation.y = rotY;
    parent.add(rim);
  };

  const addKaingBasket = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.2 * scale, 0.38 * scale, 10), basketMat);
    b.position.set(x, y + 0.19 * scale, z);
    b.castShadow = true;
    b.receiveShadow = true;
    parent.add(b);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28 * scale, 0.025 * scale, 6, 12), darkWoodMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, y + 0.38 * scale, z);
    parent.add(rim);
  };

  const sackGeo = new THREE.CapsuleGeometry(0.21, 0.34, 6, 10);
  sackGeo.scale(1.05, 1, 0.78);
  const addRiceSack = (parent: THREE.Object3D, x: number, y: number, z: number, tilt = 0, rotY = 0) => {
    const sackGroup = new THREE.Group();
    sackGroup.position.set(x, y, z);
    sackGroup.rotation.set(tilt * 0.35, rotY, tilt);
    const body = new THREE.Mesh(sackGeo, burlapMat);
    body.position.y = 0.34;
    body.castShadow = true;
    body.receiveShadow = true;
    sackGroup.add(body);
    const neck = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 6, 10), twineMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.y = 0.62;
    sackGroup.add(neck);
    const topFlare = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.13, 8), burlapMat);
    topFlare.position.y = 0.68;
    topFlare.rotation.x = Math.PI;
    sackGroup.add(topFlare);
    parent.add(sackGroup);
  };

  // Shared geometries for market goods
  const marketMangoGeo = createMangoFruitGeometry();
  marketMangoGeo.scale(0.62, 0.62, 0.62);
  const roundFruitGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const fishGeo = new THREE.ConeGeometry(0.075, 0.36, 7);
  fishGeo.scale(0.55, 1, 1);
  fishGeo.rotateZ(Math.PI / 2);
  const leafVeggieGeo = new THREE.SphereGeometry(0.11, 7, 7);
  leafVeggieGeo.scale(1.2, 0.85, 1.0);
  const eggplantGeo = new THREE.CapsuleGeometry(0.048, 0.16, 5, 7);
  const squashGeo = new THREE.SphereGeometry(0.125, 9, 8);
  squashGeo.scale(1.25, 0.78, 1.15);

  const buildSecondaryStall = (
    kind: 'vegetables' | 'fish' | 'fruit' | 'rice',
    awningMat: THREE.MeshStandardMaterial,
    signLabel: string,
    signBg: string,
    seed: number
  ) => {
    const rand = mulberry32(seed);
    const stall = new THREE.Group();

    // Simple back panel & wooden counter
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.75, 0.08), sawaliMat);
    backPanel.position.set(0, 0.875, -0.56);
    backPanel.receiveShadow = true;
    stall.add(backPanel);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.88, 0.92), woodMat);
    counter.position.set(0, 0.44, 0.0);
    counter.castShadow = true;
    counter.receiveShadow = true;
    stall.add(counter);

    const topSlab = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.07, 1.02), darkWoodMat);
    topSlab.position.set(0, 0.915, 0.0);
    topSlab.receiveShadow = true;
    stall.add(topSlab);

    // Corner posts
    const fPostGeo = new THREE.CylinderGeometry(0.048, 0.052, 2.38, 8);
    const bPostGeo = new THREE.CylinderGeometry(0.048, 0.052, 2.66, 8);
    for (const px of [-1.14, 1.14]) {
      const fp = new THREE.Mesh(fPostGeo, darkWoodMat);
      fp.position.set(px, 1.19, 0.46);
      fp.castShadow = true;
      stall.add(fp);
      const bp = new THREE.Mesh(bPostGeo, darkWoodMat);
      bp.position.set(px, 1.33, -0.54);
      stall.add(bp);
    }

    // Sloped striped awning roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.09, 1.56), awningMat);
    roof.position.set(0, 2.52, -0.02);
    roof.rotation.x = 0.22;
    roof.castShadow = true;
    stall.add(roof);

    // Painted wooden signboard mounted cleanly above the front beam
    const signTex = createSignboardTexture(signLabel, signBg, '#fff8ea', maxAnisotropy);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.36, 0.06),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.78 })
    );
    sign.position.set(0, 2.24, 0.56);
    stall.add(sign);

    if (kind === 'vegetables') {
      const greensMat = new THREE.MeshStandardMaterial({ color: '#4d963b', roughness: 0.78 });
      const tomatoMat = new THREE.MeshStandardMaterial({ color: '#d44835', roughness: 0.45 });
      const eggplantMat = new THREE.MeshStandardMaterial({ color: '#6b3b7d', roughness: 0.42 });
      const squashMat = new THREE.MeshStandardMaterial({ color: '#db9a2a', roughness: 0.65 });

      for (let i = 0; i < 3; i++) {
        const bx = -0.7 + i * 0.7;
        addCrate(stall, bx, 0.95, 0.08, 0.6, 0.14, 0.5);
        if (i === 0) {
          for (let j = 0; j < 4; j++) {
            const g = new THREE.Mesh(leafVeggieGeo, greensMat);
            g.position.set(bx + (j % 2 === 0 ? -0.11 : 0.11), 1.14, 0.08 + (j < 2 ? -0.08 : 0.1));
            stall.add(g);
          }
        } else if (i === 1) {
          for (let j = 0; j < 4; j++) {
            const e = new THREE.Mesh(eggplantGeo, eggplantMat);
            e.position.set(bx + (rand() - 0.5) * 0.28, 1.12, 0.08 + (rand() - 0.5) * 0.16);
            e.rotation.set(0.5, rand() * Math.PI, 1.35);
            stall.add(e);
          }
        } else {
          const sq = new THREE.Mesh(squashGeo, squashMat);
          sq.position.set(bx - 0.12, 1.14, 0.06);
          stall.add(sq);
          for (let j = 0; j < 3; j++) {
            const tm = new THREE.Mesh(roundFruitGeo, tomatoMat);
            tm.position.set(bx + 0.13 + (j - 1) * 0.07, 1.11 + (j === 1 ? 0.07 : 0), 0.12);
            tm.scale.setScalar(0.8);
            stall.add(tm);
          }
        }
      }
      addKaingBasket(stall, -0.72, 0, 0.74, 0.9);
      addCrate(stall, 0.68, 0, 0.76, 0.58, 0.36, 0.42, 0.18);
    } else if (kind === 'fish') {
      // Crushed-ice metal tray lined with silvery fish
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(1.98, 0.14, 0.72),
        new THREE.MeshStandardMaterial({ color: '#9aa4ab', roughness: 0.45, metalness: 0.35 })
      );
      tray.position.set(0, 1.02, 0.08);
      stall.add(tray);

      const iceBed = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.09, 0.64), iceMat);
      iceBed.position.set(0, 1.06, 0.08);
      stall.add(iceBed);

      const fishMatA = new THREE.MeshStandardMaterial({ color: '#b8ccd9', roughness: 0.28, metalness: 0.42 });
      const fishMatB = new THREE.MeshStandardMaterial({ color: '#8fa9bf', roughness: 0.3, metalness: 0.38 });
      for (let f = 0; f < 6; f++) {
        const fx = -0.68 + f * 0.27;
        const fish = new THREE.Mesh(fishGeo, f % 2 === 0 ? fishMatA : fishMatB);
        fish.position.set(fx, 1.14, 0.08 + (f % 2 === 0 ? -0.06 : 0.08));
        fish.rotation.y = Math.PI * 0.48 + (rand() - 0.5) * 0.22;
        stall.add(fish);
      }
      addCrate(stall, -0.66, 0, 0.78, 0.56, 0.34, 0.42, -0.14);
      addRiceSack(stall, 0.74, 0, 0.74, -0.08, 0.2);
    } else if (kind === 'fruit') {
      const colors = ['#ffd42b', '#f28b30', '#d9483b', '#ffc91f'];
      for (let i = 0; i < 3; i++) {
        const bx = -0.72 + i * 0.72;
        addKaingBasket(stall, bx, 0.94, 0.08, 0.88);
        const isMango = i === 0;
        for (let f = 0; f < 4; f++) {
          const mat = new THREE.MeshStandardMaterial({
            color: isMango ? '#ffd22b' : colors[(i + f) % colors.length],
            roughness: 0.38,
          });
          const fruit = new THREE.Mesh(isMango ? marketMangoGeo : roundFruitGeo, mat);
          fruit.position.set(
            bx + (rand() - 0.5) * 0.22,
            1.28 + (f === 3 ? 0.08 : 0),
            0.08 + (rand() - 0.5) * 0.16
          );
          if (isMango) {
            fruit.rotation.set(0.3, rand() * Math.PI * 2, 0.7);
          }
          stall.add(fruit);
          stallFruits.push(fruit);
        }
      }
      addKaingBasket(stall, 0.72, 0, 0.74, 0.85);
    } else {
      // Rice stall: plump tied burlap rice sacks on & beside the counter + grain baskets
      addRiceSack(stall, -0.68, 0.92, -0.04, 0.05, 0.12);
      addRiceSack(stall, -0.18, 0.92, -0.02, -0.04, -0.18);
      addKaingBasket(stall, 0.45, 0.94, 0.08, 0.86);
      // White rice mound inside basket
      const riceMound = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.92 })
      );
      riceMound.scale.set(1, 0.55, 1);
      riceMound.position.set(0.45, 1.24, 0.08);
      stall.add(riceMound);

      addRiceSack(stall, -0.78, 0, 0.74, 0.08, 0.24);
      addRiceSack(stall, -0.28, 0, 0.78, -0.06, -0.1);
      addCrate(stall, 0.62, 0, 0.72, 0.56, 0.34, 0.44, 0.1);
    }

    return stall;
  };

  // 2) Close flanking stalls framing Mang Cardo's centered stall (never blocking him or buyer lane)
  const leftGulay = buildSecondaryStall('vegetables', gulayAwning, 'GULAY', '#3f6e54', 910);
  leftGulay.position.set(-2.95, 0, -5.2);
  leftGulay.rotation.y = 0.36;
  group.add(leftGulay);

  const rightIsda = buildSecondaryStall('fish', isdaAwning, 'ISDA', '#3c5d78', 920);
  rightIsda.position.set(2.95, 0, -5.2);
  rightIsda.rotation.y = -0.36;
  group.add(rightIsda);

  // 3) Mid-back stall row visible clearly behind him
  const backLeftPrutas = buildSecondaryStall('fruit', prutasAwning, 'PRUTAS', '#9e6828', 930);
  backLeftPrutas.position.set(-2.35, 0, -9.2);
  backLeftPrutas.rotation.y = 0.18;
  group.add(backLeftPrutas);

  const backRightBigas = buildSecondaryStall('rice', bigasAwning, 'BIGAS', '#7d543c', 940);
  backRightBigas.position.set(2.35, 0, -9.2);
  backRightBigas.rotation.y = -0.18;
  group.add(backRightBigas);

  // Extra crates, baskets & sacks tucked neatly along the outer market edges
  addCrate(group, -2.55, 0, -2.55, 0.62, 0.4, 0.48, 0.25);
  addKaingBasket(group, -2.65, 0, -1.9, 0.92);
  addRiceSack(group, -3.1, 0, -2.2, 0.08, 0.4);
  addCrate(group, -1.65, 0, -6.9, 0.54, 0.36, 0.44, -0.15);
  addKaingBasket(group, 1.72, 0, -6.8, 0.9);
  addRiceSack(group, 2.05, 0, -7.2, -0.05, -0.2);

  // 4) Covered Filipino Public Market Pavilion ("PALENGKE") behind the stalls
  const pavilion = new THREE.Group();
  pavilion.position.set(0, 0, -16.2);

  const backShadowWall = new THREE.Mesh(
    new THREE.BoxGeometry(12.8, 3.6, 0.4),
    new THREE.MeshStandardMaterial({ color: '#8f8476', roughness: 0.96 })
  );
  backShadowWall.position.set(0, 1.8, -2.6);
  pavilion.add(backShadowWall);

  // Subtle dark open market archways along the back wall for depth
  const bayMat = new THREE.MeshStandardMaterial({ color: '#5c5247', roughness: 0.96 });
  for (const bx of [-3.6, -1.2, 1.2, 3.6]) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.35, 0.14), bayMat);
    bay.position.set(bx, 1.175, -2.35);
    pavilion.add(bay);
  }

  // Concrete pavilion columns
  const colGeo = new THREE.BoxGeometry(0.32, 3.7, 0.32);
  for (const cx of [-5.8, -3.0, 0, 3.0, 5.8]) {
    const col = new THREE.Mesh(colGeo, concreteMat);
    col.position.set(cx, 1.85, 2.75);
    col.castShadow = true;
    col.receiveShadow = true;
    pavilion.add(col);
  }

  // Front lintel beam & triangular gable fascia
  const beam = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.42, 0.46), concreteMat);
  beam.position.set(0, 3.72, 2.75);
  pavilion.add(beam);

  const gableWall = new THREE.Mesh(
    new THREE.BoxGeometry(12.8, 1.4, 0.3),
    new THREE.MeshStandardMaterial({ color: '#dfd3bf', roughness: 0.88 })
  );
  gableWall.position.set(0, 4.42, 2.58);
  pavilion.add(gableWall);

  // Pitched corrugated market roof slopes
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.16, 4.2), roofMetalMat);
  leftSlope.position.set(0, 5.02, 1.35);
  leftSlope.rotation.x = 0.24;
  leftSlope.castShadow = true;
  pavilion.add(leftSlope);

  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.16, 4.2), roofMetalMat);
  rightSlope.position.set(0, 5.02, -1.65);
  rightSlope.rotation.x = -0.24;
  pavilion.add(rightSlope);

  // Bold painted "PALENGKE" main signboard centered on the pavilion front gable
  const palengkeTex = createSignboardTexture('PALENGKE', '#b83c32', '#fff7e4', maxAnisotropy);
  const mainSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.92, 0.14),
    new THREE.MeshStandardMaterial({ map: palengkeTex, roughness: 0.72 })
  );
  mainSign.position.set(0, 4.48, 2.86);
  pavilion.add(mainSign);

  group.add(pavilion);

  // 5) Warm pastel Filipino town houses / shophouses flanking the market pavilion
  const townHouseSpecs: Array<[number, number, number, number, string, THREE.MeshStandardMaterial]> = [
    [-7.8, -14.8, 4.2, 5.6, '#e3c7a2', tileRoofMat],
    [7.8, -15.2, 4.2, 5.9, '#c7d3db', slateRoofMat],
    [-11.8, -16.8, 4.8, 5.0, '#d9bcae', tileRoofMat],
    [11.8, -17.0, 4.8, 5.2, '#d5dbc8', slateRoofMat],
  ];
  const windowFrameMat = new THREE.MeshStandardMaterial({ color: '#6b4d32', roughness: 0.88 });
  const shutterGlassMat = new THREE.MeshStandardMaterial({ color: '#e6d8b8', roughness: 0.65 });

  townHouseSpecs.forEach(([tx, tz, tw, th, wallHex, rMat]) => {
    const house = new THREE.Group();
    house.position.set(tx, 0, tz);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(tw, th, 4.2),
      new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.88 })
    );
    body.position.y = th / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    house.add(body);

    // Pitched hip roof overhang
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.82, 1.55, 4), rMat);
    hRoof.rotation.y = Math.PI / 4;
    hRoof.scale.set(1.15, 1, 1.0);
    hRoof.position.y = th + 0.72;
    house.add(hRoof);

    // Upper capiz-style shuttered windows
    for (const wx of [-tw * 0.25, tw * 0.25]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.12), windowFrameMat);
      frame.position.set(wx, th * 0.68, 2.12);
      house.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.92, 0.14), shutterGlassMat);
      pane.position.set(wx, th * 0.68, 2.13);
      house.add(pane);
    }

    // Simple ground-floor shopfront awning
    const shopAwning = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.86, 0.08, 0.95), prutasAwning);
    shopAwning.position.set(0, 2.38, 2.48);
    shopAwning.rotation.x = 0.28;
    house.add(shopAwning);

    group.add(house);
  });

  // 6) Multi-row festive hanging banderitas crisscrossing high overhead
  const flagColors = ['#e84a4a', '#f7c438', '#3aa1e8', '#5cc452', '#f28b30'];
  const stringSpecs: Array<[number, number, number]> = [
    [-4.6, 4.95, 4.18],
    [-8.0, 5.05, 4.3],
    [-11.2, 5.15, 4.42],
  ];
  stringSpecs.forEach(([sz, endY, midY], rowIdx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.4, endY, sz),
      new THREE.Vector3(0, midY, sz - 0.35),
      new THREE.Vector3(4.4, endY, sz),
    ]);
    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.022, 5, false),
      new THREE.MeshBasicMaterial({ color: '#4a3d32' })
    );
    group.add(cord);

    const flagCount = 11;
    for (let i = 1; i < flagCount; i++) {
      const pt = curve.getPoint(i / flagCount);
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.32, 3),
        new THREE.MeshBasicMaterial({
          color: flagColors[(i + rowIdx * 2) % flagColors.length],
          side: THREE.DoubleSide,
        })
      );
      flag.position.set(pt.x, pt.y - 0.16, pt.z);
      flag.rotation.z = Math.PI;
      group.add(flag);
    }
  });

  group.visible = false;
  return { group, stallFruits };
}

/**
 * Low-rise colorful cartoon street facades & lamps for city_street scenes.
 */
function buildCityEnvironment(): { group: THREE.Group; windowMats: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const wallPalette = ['#e8c9a1', '#c7d8e8', '#e6b8a8', '#d4dec7'];

  const specs: Array<[number, number, number, number, number]> = [
    [-6.2, -13, 3.6, 5.4, 0],
    [6.4, -14.5, 3.8, 6.2, 1],
    [-6.5, -22, 4.2, 6.8, 2],
    [6.6, -23.5, 4.0, 5.8, 3],
  ];

  specs.forEach(([x, z, w, h, cIdx]) => {
    const bldg = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 4.2),
      new THREE.MeshStandardMaterial({ color: wallPalette[cIdx], roughness: 0.85 })
    );
    body.position.set(0, h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    bldg.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.35, 0.32, 4.5),
      new THREE.MeshStandardMaterial({ color: '#6f7c8c', roughness: 0.8 })
    );
    roof.position.set(0, h + 0.16, 0);
    bldg.add(roof);

    const winMat = new THREE.MeshStandardMaterial({
      color: '#5a738c',
      emissive: '#ffcf73',
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    windowMats.push(winMat);
    for (let row = 0; row < 2; row++) {
      for (const wx of [-w * 0.25, w * 0.25]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.12), winMat);
        win.position.set(wx, 1.8 + row * 1.75, 2.12);
        bldg.add(win);
      }
    }

    bldg.position.set(x, 0, z);
    bldg.rotation.y = x < 0 ? 0.2 : -0.2;
    group.add(bldg);
  });

  // Warm streetlamps flanking path
  const poleMat = new THREE.MeshStandardMaterial({ color: '#434b54', roughness: 0.6 });
  for (const [lx, lz] of [
    [-2.75, -8.8],
    [2.75, -14.2],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 8), poleMat);
    pole.position.set(lx, 1.9, lz);
    pole.castShadow = true;
    group.add(pole);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fff3c4',
      emissive: '#ffcf6e',
      emissiveIntensity: 0.9,
    });
    windowMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bulbMat);
    bulb.position.set(lx, 3.9, lz);
    group.add(bulb);
  }

  group.visible = false;
  return { group, windowMats };
}

/**
 * Extra lush woodland trees for forest scenes.
 */
function buildForestEnvironment(): THREE.Group {
  const group = new THREE.Group();
  const spots: Array<[number, number, number]> = [
    [-4.8, -11.5, 1.15],
    [4.9, -12.2, 1.1],
    [-6.6, -18.0, 1.35],
    [6.5, -19.5, 1.28],
    [-4.6, -25.0, 1.25],
    [4.8, -26.5, 1.32],
    [-7.8, -32.0, 1.45],
    [8.2, -33.5, 1.4],
  ];
  spots.forEach(([x, z, sc], idx) => {
    const t = buildMangoTree(1700 + idx * 41, false);
    t.group.position.set(x, 0, z);
    t.group.scale.setScalar(sc);
    group.add(t.group);
  });
  group.visible = false;
  return group;
}

/**
 * Shimmering water plane + shoreline foam + wooden banca boat for coastal_beach / riverbank scenes.
 */
function buildWaterEnvironment(): {
  waterGroup: THREE.Group;
  waterMesh: THREE.Mesh;
  boatGroup: THREE.Group;
} {
  const waterGroup = new THREE.Group();
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#349ed4',
    roughness: 0.24,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(180, 120, 24, 16), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(22, 0.06, -42);
  waterMesh.receiveShadow = true;
  waterGroup.add(waterMesh);

  // Soft white shoreline foam ribbon
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 120),
    new THREE.MeshBasicMaterial({ color: '#ebf8ff', transparent: true, opacity: 0.65 })
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(3.8, 0.08, -42);
  waterGroup.add(foam);
  waterGroup.visible = false;

  // Classic wooden banca boat with bamboo outriggers
  const boatGroup = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: '#9c6334', roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.78 });
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 2.2, 6, 10), hullMat);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.0, 0.65, 1.0);
  hull.position.set(0, 0.26, 0);
  hull.castShadow = true;
  boatGroup.add(hull);
  for (const sx of [-0.95, 0.95]) {
    const outrigger = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), trimMat);
    outrigger.rotation.x = Math.PI / 2;
    outrigger.position.set(sx, 0.14, 0);
    boatGroup.add(outrigger);
  }
  for (const sz of [-0.65, 0.65]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.08), trimMat);
    beam.position.set(0, 0.26, sz);
    boatGroup.add(beam);
  }
  boatGroup.position.set(4.8, 0.04, -14.5);
  boatGroup.rotation.y = -0.35;
  boatGroup.visible = false;

  return { waterGroup, waterMesh, boatGroup };
}

function buildCampfireProp(): {
  group: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  light: THREE.PointLight;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#7c7870', roughness: 0.92 });
  const logMat = new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.95 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stoneMat);
    st.position.set(Math.cos(a) * 0.45, 0.09, Math.sin(a) * 0.45);
    group.add(st);
  }
  for (let i = 0; i < 3; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.82, 6), logMat);
    log.position.set(0, 0.14, 0);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = (i / 3) * Math.PI;
    group.add(log);
  }
  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.72, 8),
    new THREE.MeshBasicMaterial({ color: '#ff7b24' })
  );
  flameOuter.position.set(0, 0.48, 0);
  group.add(flameOuter);
  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.44, 7),
    new THREE.MeshBasicMaterial({ color: '#ffe56b' })
  );
  flameInner.position.set(0, 0.4, 0);
  group.add(flameInner);
  const light = new THREE.PointLight('#ff9a38', 0, 10, 1.5);
  light.position.set(0, 0.8, 0);
  group.add(light);
  group.position.set(2.55, 0, -6.4);
  group.visible = false;
  return { group, flameOuter, flameInner, light };
}

function buildWellProp(): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#9c968c', roughness: 0.9 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5d32', roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#cfa24a', roughness: 0.95 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.88, 0.88, 14), stoneMat);
  base.position.y = 0.44;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 12),
    new THREE.MeshStandardMaterial({ color: '#2b7ba8', roughness: 0.25 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.89;
  group.add(water);

  for (const px of [-0.72, 0.72]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8), woodMat);
    post.position.set(px, 1.52, 0);
    group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.7, 4), roofMat);
  roof.position.y = 2.4;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  group.position.set(3.2, 0, -9.2);
  group.visible = false;
  return group;
}

function buildGoodsBasketProp(): {
  group: THREE.Group;
  items: Array<{ mesh: THREE.Mesh; baseY: number }>;
  itemMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const basketMat = new THREE.MeshStandardMaterial({ color: '#c88d4b', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#9c6334', roughness: 0.82 });
  const insideMat = new THREE.MeshStandardMaterial({ color: '#4a2d14', roughness: 0.96 });
  const itemMat = new THREE.MeshStandardMaterial({
    color: '#ffd42b',
    roughness: 0.34,
    metalness: 0.04,
  });

  // Grounded woven bamboo basket (kaing) on a low wooden crate beside the market stall
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 0.72), rimMat);
  crate.position.set(0, 0.17, 0);
  crate.castShadow = true;
  crate.receiveShadow = true;
  group.add(crate);

  const basketBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.33, 0.56, 14), basketMat);
  basketBody.position.set(0, 0.62, 0);
  basketBody.castShadow = true;
  basketBody.receiveShadow = true;
  group.add(basketBody);

  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 18), rimMat);
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.set(0, 0.9, 0);
  basketRim.castShadow = true;
  group.add(basketRim);

  const darkBottom = new THREE.Mesh(new THREE.CircleGeometry(0.43, 14), insideMat);
  darkBottom.rotation.x = -Math.PI / 2;
  darkBottom.position.set(0, 0.87, 0);
  group.add(darkBottom);

  const itemPositions: Array<[number, number, number, number, number]> = [
    [-0.18, 0.95, 0.08, 0.25, 0.85],
    [0.18, 0.95, 0.06, -0.35, -0.78],
    [0.0, 0.95, -0.18, 0.15, 0.92],
    [-0.22, 0.99, -0.14, -0.2, 0.65],
    [0.2, 0.99, -0.12, 0.3, -0.68],
    [0.02, 0.99, 0.18, -0.1, 0.74],
    [-0.1, 1.11, -0.02, 0.4, 1.05],
    [0.12, 1.12, 0.02, -0.25, -0.95],
  ];
  const itemGeo = createMangoFruitGeometry();
  itemGeo.scale(1.02, 1.02, 1.02);

  const items: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
  for (const [ix, iy, iz, rotY, rotZ] of itemPositions) {
    const mesh = new THREE.Mesh(itemGeo, itemMat);
    mesh.position.set(ix, iy, iz);
    mesh.rotation.set(0.28, rotY, rotZ);
    mesh.castShadow = true;
    group.add(mesh);
    items.push({ mesh, baseY: iy });
  }

  group.position.set(1.55, 0, -4.05);
  group.rotation.y = -0.35;
  group.visible = false;
  return { group, items, itemMat };
}

function buildTreasureChestProp(): {
  group: THREE.Group;
  lidPivot: THREE.Group;
  coinsGroup: THREE.Group;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4c24', roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f2bd33',
    metalness: 0.45,
    roughness: 0.35,
    emissive: '#94670c',
    emissiveIntensity: 0.25,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.62), woodMat);
  body.position.y = 0.28;
  body.castShadow = true;
  group.add(body);

  // Rear-hinged lid pivot so chest opens smoothly
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -0.31);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.96, 10, 1, false, 0, Math.PI),
    woodMat
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.31);
  lid.castShadow = true;
  lidPivot.add(lid);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.08), goldMat);
  clasp.position.set(0, 0.02, 0.62);
  lidPivot.add(clasp);
  group.add(lidPivot);

  // Inside gold pile & spilled coins scaled by chestCoinsFill
  const coinsGroup = new THREE.Group();
  const goldPile = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.46), goldMat);
  goldPile.position.set(0, 0.52, 0);
  coinsGroup.add(goldPile);
  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 10), goldMat);
    coin.position.set(
      i < 4 ? 0.52 + (i % 2) * 0.16 : -0.2 + (i - 4) * 0.35,
      i < 4 ? 0.02 : 0.63,
      i < 4 ? -0.15 + Math.floor(i / 2) * 0.2 : 0
    );
    coinsGroup.add(coin);
  }
  group.add(coinsGroup);

  group.position.set(2.15, 0, -5.4);
  group.rotation.y = -0.5;
  group.visible = false;
  return { group, lidPivot, coinsGroup };
}

function buildFlowersProp(): THREE.Group {
  const group = new THREE.Group();
  const rand = mulberry32(4404);
  const colors = ['#f56b89', '#ffd447', '#ffffff', '#f79c3e'];
  const stemMat = new THREE.MeshStandardMaterial({ color: '#459e39', roughness: 0.85 });
  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (2.0 + rand() * 1.1);
    const z = -2.2 - rand() * 14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.34, 5), stemMat);
    stem.position.set(x, 0.17, z);
    group.add(stem);
    const petal = new THREE.Mesh(
      new THREE.SphereGeometry(0.1 + rand() * 0.05, 7, 7),
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length] })
    );
    petal.position.set(x, 0.35, z);
    group.add(petal);
  }
  group.visible = false;
  return group;
}

function buildLanternPostProp(): {
  group: THREE.Group;
  bulbMat: THREE.MeshBasicMaterial;
  light: THREE.PointLight;
} {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#8f6234', roughness: 0.86 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.35, 8), postMat);
  post.position.y = 1.17;
  group.add(post);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.07, 0.07), postMat);
  arm.position.set(0.28, 2.24, 0);
  group.add(arm);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe38a' });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), bulbMat);
  lantern.position.set(0.55, 1.98, 0);
  group.add(lantern);
  const light = new THREE.PointLight('#ffbe59', 0, 12, 1.4);
  light.position.set(0.55, 1.98, 0);
  group.add(light);
  group.position.set(-2.5, 0, -6.2);
  group.visible = false;
  return { group, bulbMat, light };
}

function deriveAtmosphere(
  bgId: BackgroundId,
  timeOfDay?: TimeOfDay,
  weatherCondition?: WeatherCondition,
  mood?: SceneMood
): MoodConfig {
  // Base mood from timeOfDay when analyzed, otherwise fallback to legacy backgroundId
  const baseKey: BackgroundId =
    timeOfDay === 'night' || timeOfDay === 'dusk'
      ? 'night_village'
      : timeOfDay === 'sunset' || timeOfDay === 'dawn'
        ? 'sunset_farm'
        : bgId;
  const cfg: MoodConfig = { ...(MOODS[baseKey] || MOODS.village_farm) };

  if (timeOfDay === 'dawn') {
    cfg.skyTop = '#4f74bf';
    cfg.skyMid = '#f4a47c';
    cfg.skyHorizon = '#ffe8b5';
    cfg.fogColor = '#f2d3b5';
    cfg.fogNear = 22;
    cfg.fogFar = 108;
    cfg.sunColor = '#ffd48f';
    cfg.sunIntensity = 2.15;
    cfg.sunPos = [18, 9.5, -14];
    cfg.hemiSky = '#ffdcb8';
    cfg.hemiGround = '#6e5235';
    cfg.hemiIntensity = 1.05;
    cfg.cloudTop = '#fff5e6';
    cfg.cloudBottom = '#ebb9a7';
    cfg.sunDiscColor = '#fff2b8';
    cfg.sunDiscOpacity = 0.92;
    cfg.hutGlow = 1.65;
  } else if (timeOfDay === 'noon') {
    cfg.skyTop = '#2a8ae8';
    cfg.skyMid = '#73c7fc';
    cfg.skyHorizon = '#eff6f9';
    cfg.sunIntensity = 2.3;
    cfg.sunPos = [6, 28, 12];
  } else if (timeOfDay === 'afternoon') {
    cfg.skyTop = '#3e8de0';
    cfg.skyMid = '#87c4f0';
    cfg.skyHorizon = '#ffebc2';
    cfg.sunColor = '#ffe4a8';
    cfg.sunIntensity = 2.05;
    cfg.sunPos = [-12, 16, 10];
  } else if (timeOfDay === 'dusk') {
    cfg.skyTop = '#253166';
    cfg.skyMid = '#78507d';
    cfg.skyHorizon = '#ed9d7b';
    cfg.fogColor = '#7d627d';
    cfg.sunColor = '#ffb385';
    cfg.sunIntensity = 1.25;
    cfg.hutGlow = 2.5;
    cfg.showStars = true;
  }

  // Layer weather condition softly over sky, lights, clouds & fog
  if (weatherCondition === 'cloudy') {
    cfg.skyTop = '#6c87a3';
    cfg.skyMid = '#9eb2c4';
    cfg.skyHorizon = '#dce3e8';
    cfg.fogColor = '#d2dae0';
    cfg.cloudTop = '#e8edf2';
    cfg.cloudBottom = '#a8b7c4';
    cfg.sunIntensity *= 0.68;
    cfg.sunDiscOpacity = 0.2;
  } else if (weatherCondition === 'rainy' || weatherCondition === 'stormy') {
    const storm = weatherCondition === 'stormy';
    cfg.skyTop = storm ? '#2e3b4a' : '#4a5f75';
    cfg.skyMid = storm ? '#4a5c6e' : '#73899e';
    cfg.skyHorizon = storm ? '#6e7e8c' : '#a8b8c7';
    cfg.fogColor = storm ? '#5c6b78' : '#96a7b5';
    cfg.fogNear = storm ? 12 : 15;
    cfg.fogFar = storm ? 68 : 82;
    cfg.cloudTop = storm ? '#8d9aa6' : '#c0cdd9';
    cfg.cloudBottom = storm ? '#495663' : '#758799';
    cfg.sunIntensity *= storm ? 0.4 : 0.52;
    cfg.hemiIntensity *= 0.78;
    cfg.sunDiscOpacity = 0;
  } else if (weatherCondition === 'foggy') {
    cfg.fogNear = 11;
    cfg.fogFar = 58;
    cfg.sunIntensity *= 0.76;
    cfg.sunDiscOpacity = 0.25;
  } else if (weatherCondition === 'starry') {
    cfg.showStars = true;
  }

  // Gentle mood grading while preserving clarity
  if (mood === 'mysterious' || mood === 'dramatic') {
    cfg.fogFar = Math.min(cfg.fogFar, 80);
  } else if (mood === 'magical') {
    cfg.hutGlow = Math.max(cfg.hutGlow, 1.5);
  }

  return cfg;
}

export class ThreeStoryWorld {
  public readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private lastFeetYRatio = 0.72;
  private _projVec = new THREE.Vector3();

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.Fog;
  private skyMat: THREE.ShaderMaterial;
  private sunDiscMat: THREE.MeshBasicMaterial;
  private sunDisc: THREE.Mesh;
  private cloudTopMat: THREE.MeshBasicMaterial;
  private cloudBottomMat: THREE.MeshBasicMaterial;
  private clouds: Array<{ group: THREE.Group; speed: number; baseX: number }> = [];
  private starPoints: THREE.Points;

  private mtnNearMat: THREE.MeshStandardMaterial;
  private mtnMidMat: THREE.MeshStandardMaterial;
  private mtnFarMat: THREE.MeshStandardMaterial;
  private hutWindowMat: THREE.MeshStandardMaterial;
  private hutLanternLight: THREE.PointLight;
  private charLanternLight: THREE.PointLight;

  private windUniforms = { uTime: { value: 0 } };
  private riceInstanced: THREE.InstancedMesh;
  private grassInstanced: THREE.InstancedMesh;
  private swayingCanopies: THREE.Group[] = [];
  private swayingPlants: THREE.Group[] = [];
  private carabaoRig: { group: THREE.Group; head: THREE.Group; tail: THREE.Mesh };
  private birds: Array<{
    group: THREE.Group;
    leftWing: THREE.Group;
    rightWing: THREE.Group;
    speed: number;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
  }> = [];

  // Flat 2D cutout characters standing INSIDE the 3D scene casting real shadows (supports multiple slots)
  private charSlots: Array<{
    mesh: THREE.Mesh;
    shadow: THREE.Mesh;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    texture: THREE.CanvasTexture;
  }> = [];
  private buyerSlot: {
    mesh: THREE.Mesh;
    shadow: THREE.Mesh;
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    texture: THREE.CanvasTexture;
    mat: THREE.MeshBasicMaterial;
    shadowMat: THREE.MeshBasicMaterial;
  };

  private leafMesh: THREE.InstancedMesh;
  private leafData: Array<{ x: number; z: number; speed: number; phase: number }> = [];
  private fireflyPoints: THREE.Points;
  private rainLines: THREE.LineSegments;

  private readonly _dummy = new THREE.Object3D();
  private readonly _lookTarget = new THREE.Vector3();
  private readonly _camPos = new THREE.Vector3();
  private readonly _prevCamPos = new THREE.Vector3();
  private readonly _prevLookTarget = new THREE.Vector3();
  private activeEnvKey = '';

  private groundMat: THREE.MeshStandardMaterial;
  private pathMat: THREE.MeshStandardMaterial;
  private dirtPathMesh: THREE.Mesh;
  private pebbleMesh: THREE.InstancedMesh;
  private tilledFieldRig: {
    group: THREE.Group;
    clods: Array<{ mesh: THREE.Mesh; vx: number; vz: number; height: number; delay: number }>;
  };
  private bundGroup: THREE.Group;
  private fenceGroup: THREE.Group;
  private hutGroup: THREE.Group;
  private tropicalTreesGroup: THREE.Group;
  private marketGroup: THREE.Group;
  private marketStallFruits: THREE.Mesh[];
  private heroStallRig: HeroVendorStallRig;
  private houseInsideRig: {
    group: THREE.Group;
    windowPaneMat: THREE.MeshBasicMaterial;
    lampLight: THREE.PointLight;
  };
  private roadGroup: THREE.Group;
  private schoolGroup: THREE.Group;
  private yardGardenGroup: THREE.Group;
  private cityGroup: THREE.Group;
  private cityWindowMats: THREE.MeshStandardMaterial[];
  private forestGroup: THREE.Group;
  private waterGroup: THREE.Group;
  private waterMesh: THREE.Mesh;
  private boatGroup: THREE.Group;
  private campfireRig: {
    group: THREE.Group;
    flameOuter: THREE.Mesh;
    flameInner: THREE.Mesh;
    light: THREE.PointLight;
  };
  private wellGroup: THREE.Group;
  private goodsBasketRig: {
    group: THREE.Group;
    items: Array<{ mesh: THREE.Mesh; baseY: number }>;
    itemMat: THREE.MeshStandardMaterial;
  };
  private treasureRig: {
    group: THREE.Group;
    lidPivot: THREE.Group;
    coinsGroup: THREE.Group;
  };
  private flowersGroup: THREE.Group;
  private lanternPostRig: {
    group: THREE.Group;
    bulbMat: THREE.MeshBasicMaterial;
    light: THREE.PointLight;
  };

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = THREE_WIDTH;
    this.canvas.height = THREE_HEIGHT;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !isSoftwareGl,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(THREE_WIDTH, THREE_HEIGHT, false);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    this.fog = new THREE.Fog('#e9f0ec', 20, 112);
    this.scene.fog = this.fog;

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;

    this.camera = new THREE.PerspectiveCamera(45, THREE_WIDTH / THREE_HEIGHT, 0.2, 280);
    this.camera.position.set(0, 2.25, 6.2);

    // 1. Warm gradient sky dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#358fe8') },
        uMid: { value: new THREE.Color('#7bc6fa') },
        uHorizon: { value: new THREE.Color('#fff1d6') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
          col = mix(col, uTop, smoothstep(0.20, 0.68, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), this.skyMat));

    this.sunDiscMat = new THREE.MeshBasicMaterial({
      color: '#fff7d4',
      transparent: true,
      opacity: 0.72,
      fog: false,
    });
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(6.8, 28), this.sunDiscMat);
    this.sunDisc.position.set(22, 32, -124);
    this.scene.add(this.sunDisc);

    // Stars for night mood
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    const sRand = mulberry32(999);
    for (let i = 0; i < starCount; i++) {
      const theta = (sRand() - 0.5) * Math.PI * 1.1;
      const phi = 0.2 + sRand() * 1.15;
      const r = 165;
      starPos[i * 3] = Math.sin(theta) * Math.cos(phi) * r;
      starPos[i * 3 + 1] = Math.sin(phi) * r + 8;
      starPos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: '#ffffff', size: 1.05, sizeAttenuation: true, fog: false })
    );
    this.starPoints.visible = false;
    this.scene.add(this.starPoints);

    // Soft, fluffy, separate clouds well-spaced across the sky
    this.cloudTopMat = new THREE.MeshBasicMaterial({
      color: '#fffdf7',
      transparent: true,
      opacity: 0.94,
      fog: false,
    });
    this.cloudBottomMat = new THREE.MeshBasicMaterial({
      color: '#dbe9f7',
      transparent: true,
      opacity: 0.88,
      fog: false,
    });
    const cloudLayout: Array<[number, number, number, number, number]> = [
      [-16, 25, -72, 1.4, 0.42],
      [15, 29, -82, 1.65, 0.34],
      [-2, 36, -95, 1.85, 0.28],
      [28, 22, -76, 1.35, 0.48],
      [-32, 30, -90, 1.55, 0.36],
    ];
    cloudLayout.forEach(([cx, cy, cz, scale, speed], idx) => {
      const cg = buildSoftCloud(500 + idx * 29, this.cloudTopMat, this.cloudBottomMat);
      cg.position.set(cx, cy, cz);
      cg.scale.setScalar(scale);
      this.scene.add(cg);
      this.clouds.push({ group: cg, speed, baseX: cx });
    });

    // 2. Warm sunlit key + soft sky fill matching the cartoon character
    this.hemiLight = new THREE.HemisphereLight('#c7e8ff', '#9a7e53', 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff0cc', 2.15);
    this.sunLight.position.set(14, 20, 14);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 86;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.sunLight.shadow.radius = 4;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
    this.sunLight.target.position.set(0, 0, -9);

    // 3. Layered rounded green and blue mountains fading softly into the distance
    this.mtnNearMat = new THREE.MeshStandardMaterial({ color: '#5da657', roughness: 0.96 });
    this.mtnMidMat = new THREE.MeshStandardMaterial({ color: '#4f9c92', roughness: 0.97 });
    this.mtnFarMat = new THREE.MeshStandardMaterial({ color: '#7faec9', roughness: 0.98 });

    // Near lush rounded rolling green hills
    const nearHills = buildRoundedMountainRidge(
      135,
      26,
      [
        { cx: -28, cz: 0, rx: 16, rz: 10, h: 11 },
        { cx: -9, cz: 2, rx: 13, rz: 9, h: 6.2 },
        { cx: 14, cz: 1, rx: 15, rz: 10, h: 8.5 },
        { cx: 34, cz: 0, rx: 16, rz: 11, h: 12.2 },
      ],
      this.mtnNearMat
    );
    nearHills.position.set(0, 0, -68);
    this.scene.add(nearHills);

    // Mid rounded teal-green mountain range
    const midRange = buildRoundedMountainRidge(
      175,
      32,
      [
        { cx: -42, cz: 0, rx: 24, rz: 12, h: 19 },
        { cx: -14, cz: -1, rx: 20, rz: 11, h: 15.5 },
        { cx: 12, cz: 1, rx: 22, rz: 12, h: 21.5 },
        { cx: 44, cz: -1, rx: 25, rz: 13, h: 18 },
      ],
      this.mtnMidMat
    );
    midRange.position.set(0, 0, -90);
    this.scene.add(midRange);

    // Far misty blue rounded mountain silhouettes
    const farRange = buildRoundedMountainRidge(
      210,
      36,
      [
        { cx: -50, cz: 0, rx: 30, rz: 14, h: 27 },
        { cx: -12, cz: 0, rx: 28, rz: 14, h: 29 },
        { cx: 24, cz: 0, rx: 28, rz: 14, h: 26 },
        { cx: 58, cz: 0, rx: 32, rz: 14, h: 30 },
      ],
      this.mtnFarMat
    );
    farRange.position.set(0, 0, -116);
    this.scene.add(farRange);

    // 4. Valley floor & natural winding dirt path with grass-blended borders
    const fieldTex = createFieldGroundTexture(maxAniso);
    this.groundMat = new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 0.96 });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 260),
      this.groundMat
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, -62);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Subtle mud paddy bunds (pilapil) separating green & golden paddy beds
    this.bundGroup = new THREE.Group();
    const bundMat = new THREE.MeshStandardMaterial({ color: '#8f7246', roughness: 0.95 });
    for (const [bx, bz, bw, bd] of [
      [-12, -22, 16, 0.55],
      [12, -20, 16, 0.55],
      [12, -34, 18, 0.6],
      [-12, -36, 18, 0.6],
    ]) {
      const bund = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.14, bd), bundMat);
      bund.position.set(bx, 0.04, bz);
      bund.receiveShadow = true;
      this.bundGroup.add(bund);
    }
    this.scene.add(this.bundGroup);

    const pathTex = createPathTexture(maxAniso);
    const pathGeo = new THREE.PlaneGeometry(5.2, 130, 6, 36);
    pathGeo.rotateX(-Math.PI / 2);
    const pPos = pathGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const pz = pPos.getZ(i);
      const px = pPos.getX(i);
      // Gentle natural meander into the distance
      const curveX = Math.sin(pz * 0.055 + 0.3) * Math.max(0, (-pz - 8) * 0.075);
      const narrow = pz < -8 ? Math.max(0.5, 1 - (-pz - 8) * 0.0046) : 1;
      pPos.setX(i, px * narrow + curveX);
    }
    pathGeo.computeVertexNormals();
    this.pathMat = new THREE.MeshStandardMaterial({
      map: pathTex,
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dirtPath = new THREE.Mesh(pathGeo, this.pathMat);
    dirtPath.position.set(0, 0.014, -48);
    dirtPath.receiveShadow = true;
    this.dirtPathMesh = dirtPath;
    this.scene.add(this.dirtPathMesh);

    // 4b. Dark tilled soil farm field with furrows & young crops (replaces dirt path for digging/tilling scenes)
    this.tilledFieldRig = buildTilledFarmField(maxAniso);
    this.scene.add(this.tilledFieldRig.group);

    // 5. Fewer, more natural varied pebbles (kept subtle so captions read cleanly)
    const pebbleCount = 62;
    const pebbleGeo = new THREE.IcosahedronGeometry(0.1, 1);
    const pebbleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
    const pebbleMesh = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
    pebbleMesh.castShadow = true;
    pebbleMesh.receiveShadow = true;
    const pRand = mulberry32(414);
    const pebblePalette = ['#9e9588', '#c9bca5', '#b5a790', '#877e73'];
    const pCol = new THREE.Color();
    for (let i = 0; i < pebbleCount; i++) {
      const z = 4.2 - Math.pow(pRand(), 0.78) * 44;
      const sideBias = pRand() > 0.5 ? 1 : -1;
      const x = sideBias * (0.65 + pRand() * 1.15); // Keep center strip cleaner for character & captions
      const s = 0.5 + pRand() * 0.95;
      this._dummy.position.set(x, 0.024 * s, z);
      this._dummy.rotation.set(0, pRand() * Math.PI * 2, 0);
      this._dummy.scale.set(s * (0.95 + pRand() * 0.45), s * 0.36, s * (0.9 + pRand() * 0.4));
      this._dummy.updateMatrix();
      pebbleMesh.setMatrixAt(i, this._dummy.matrix);
      pCol.set(pebblePalette[Math.floor(pRand() * pebblePalette.length)]);
      pebbleMesh.setColorAt(i, pCol);
    }
    pebbleMesh.instanceMatrix.needsUpdate = true;
    if (pebbleMesh.instanceColor) pebbleMesh.instanceColor.needsUpdate = true;
    pebbleMesh.computeBoundingSphere();
    this.pebbleMesh = pebbleMesh;
    this.scene.add(this.pebbleMesh);

    // 6. Dense green AND golden rice paddies (1,500 swaying 3D rice clumps via InstancedMesh!)
    const riceCount = 1500;
    const riceGeo = createRiceClumpGeometry();
    const riceMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.84,
      side: THREE.DoubleSide,
    });
    riceMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.windUniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform float uTime;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float tipFactor = clamp(position.y / 1.12, 0.0, 1.0);
          float worldX = 0.0;
          float worldZ = 0.0;
          #ifdef USE_INSTANCING
            worldX = instanceMatrix[3][0];
            worldZ = instanceMatrix[3][2];
          #endif
          float sway = sin(uTime * 1.9 + worldX * 0.42 + worldZ * 0.25) * 0.2;
          float gust = cos(uTime * 1.05 + worldZ * 0.16) * 0.08;
          transformed.x += (sway + gust) * tipFactor * tipFactor;
          transformed.z += sway * 0.4 * tipFactor * tipFactor;
          `
        );
    };

    this.riceInstanced = new THREE.InstancedMesh(riceGeo, riceMat, riceCount);
    this.riceInstanced.receiveShadow = true;
    this.riceInstanced.frustumCulled = false;

    const rRand = mulberry32(777);
    const goldPalette = ['#ecc73d', '#e4b82e', '#f2d558', '#d9b533'];
    const greenPalette = ['#68b33c', '#7bc244', '#589e34', '#8fcc4b'];
    const rCol = new THREE.Color();

    for (let i = 0; i < riceCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const dist = 2.65 + Math.pow(rRand(), 0.72) * 20;
      const z = 5 - rRand() * 62;
      let x = side * dist;

      // Clear neatly around the bahay kubo footprint & carabao spot
      if (side === -1 && x > -7.2 && x < -1.8 && z > -15.6 && z < -8.6) {
        x -= 6.2;
      }
      if (side === 1 && Math.abs(x - 5.2) < 2.1 && Math.abs(z + 23.5) < 2.1) {
        x += 3.2;
      }

      // Alternating rich green & golden rice paddy plots!
      const isGoldenPatch =
        (side === -1 && z > -22) || (side === 1 && z > -20) || (side === 1 && z < -34);
      const pal = isGoldenPatch ? goldPalette : greenPalette;

      const s = 0.72 + rRand() * 0.56;
      this._dummy.position.set(x, 0, z);
      this._dummy.rotation.set(0, rRand() * Math.PI * 2, 0);
      this._dummy.scale.set(s * 1.15, s, s * 1.15);
      this._dummy.updateMatrix();
      this.riceInstanced.setMatrixAt(i, this._dummy.matrix);
      rCol.set(pal[Math.floor(rRand() * pal.length)]);
      this.riceInstanced.setColorAt(i, rCol);
    }
    this.riceInstanced.instanceMatrix.needsUpdate = true;
    if (this.riceInstanced.instanceColor) this.riceInstanced.instanceColor.needsUpdate = true;
    this.riceInstanced.computeBoundingSphere();
    this.scene.add(this.riceInstanced);

    // Soft natural grass verge hugging both dirt path edges
    const grassCount = 220;
    const grassMat = riceMat.clone();
    grassMat.onBeforeCompile = riceMat.onBeforeCompile;
    this.grassInstanced = new THREE.InstancedMesh(riceGeo, grassMat, grassCount);
    this.grassInstanced.frustumCulled = false;
    const edgeColors = ['#4ea335', '#64b83b', '#3f8f2e', '#76c443'];
    for (let i = 0; i < grassCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (2.15 + rRand() * 0.65);
      const z = 5.0 - rRand() * 48;
      const s = 0.36 + rRand() * 0.34;
      this._dummy.position.set(x, 0, z);
      this._dummy.rotation.set(0, rRand() * Math.PI * 2, 0);
      this._dummy.scale.set(s * 1.4, s * 0.62, s);
      this._dummy.updateMatrix();
      this.grassInstanced.setMatrixAt(i, this._dummy.matrix);
      rCol.set(edgeColors[Math.floor(rRand() * edgeColors.length)]);
      this.grassInstanced.setColorAt(i, rCol);
    }
    this.grassInstanced.instanceMatrix.needsUpdate = true;
    if (this.grassInstanced.instanceColor) this.grassInstanced.instanceColor.needsUpdate = true;
    this.grassInstanced.computeBoundingSphere();
    this.scene.add(this.grassInstanced);

    // 7. Bamboo fences
    this.fenceGroup = new THREE.Group();
    this.fenceGroup.add(buildBambooFenceSide(-1));
    this.fenceGroup.add(buildBambooFenceSide(1));
    this.scene.add(this.fenceGroup);

    // 8. Bahay Kubo positioned prominently on the left so walls, window, stairs & roof read clearly
    const thatchTex = createThatchTexture(maxAniso);
    const sawaliTex = createSawaliWallTexture(maxAniso);
    const hut = buildBahayKubo(thatchTex, sawaliTex);
    this.hutGroup = hut.group;
    this.hutGroup.position.set(-4.35, 0, -12.6);
    this.hutGroup.rotation.y = 0.48;
    this.hutGroup.scale.setScalar(1.0);
    this.scene.add(this.hutGroup);
    this.hutWindowMat = hut.windowMat;

    this.hutLanternLight = new THREE.PointLight('#ffbb55', 0, 14, 1.5);
    this.hutLanternLight.position.set(-3.3, 2.7, -10.8);
    this.scene.add(this.hutLanternLight);

    // 9. Fuller Mango trees, Banana plants & Coconut palms — pulled back so leaves don't crowd the frame edges!
    this.tropicalTreesGroup = new THREE.Group();
    const mangoSpots: Array<[number, number, number, boolean]> = [
      [5.85, -14.2, 0.96, true],   // Hero mango tree framed neatly on right middle distance
      [-9.8, -26.5, 1.05, true],   // Distant left grove
      [9.4, -31.0, 1.15, true],    // Distant right grove
      [-8.5, -44.0, 1.0, false],
    ];
    mangoSpots.forEach(([tx, tz, sc, hasM], idx) => {
      const m = buildMangoTree(811 + idx * 37, hasM);
      m.group.position.set(tx, 0, tz);
      m.group.scale.setScalar(sc);
      this.tropicalTreesGroup.add(m.group);
      this.swayingCanopies.push(m.canopy);
    });

    // Lush banana plants tucked organically near the hut & fence
    const bananaSpots: Array<[number, number, number]> = [
      [-6.8, -10.2, 0.95],
      [4.55, -10.4, 0.88],
      [-3.8, -20.5, 0.92],
      [7.2, -21.0, 1.0],
    ];
    bananaSpots.forEach(([bx, bz, sc], idx) => {
      const bp = buildBananaPlant(1300 + idx * 23);
      bp.position.set(bx, 0, bz);
      bp.scale.setScalar(sc);
      this.tropicalTreesGroup.add(bp);
      this.swayingPlants.push(bp);
    });

    // Tall graceful coconut palms framing the valley behind the hut & distant hills
    const palmSpots: Array<[number, number, number]> = [
      [-7.6, -18.5, 1.08],
      [8.6, -24.5, 1.15],
      [-12.5, -36.5, 1.2],
      [11.8, -42.0, 1.25],
    ];
    palmSpots.forEach(([px, pz, sc], idx) => {
      const palm = buildCoconutPalm(1200 + idx * 19);
      palm.position.set(px, 0, pz);
      palm.scale.setScalar(sc);
      this.tropicalTreesGroup.add(palm);
      this.swayingPlants.push(palm);
    });
    this.scene.add(this.tropicalTreesGroup);

    // 9b. Additional dynamic location environments toggled by any pasted story's analysis
    const market = buildMarketEnvironment(maxAniso, sawaliTex);
    this.marketGroup = market.group;
    this.marketStallFruits = market.stallFruits;
    this.scene.add(this.marketGroup);

    this.heroStallRig = buildHeroVendorStall(sawaliTex, maxAniso);
    this.scene.add(this.heroStallRig.group);

    this.houseInsideRig = buildHouseInsideEnvironment(sawaliTex);
    this.scene.add(this.houseInsideRig.group);

    this.roadGroup = buildRoadEnvironment();
    this.scene.add(this.roadGroup);

    this.schoolGroup = buildSchoolEnvironment(maxAniso);
    this.scene.add(this.schoolGroup);

    this.yardGardenGroup = buildYardGardenRig();
    this.scene.add(this.yardGardenGroup);

    const city = buildCityEnvironment();
    this.cityGroup = city.group;
    this.cityWindowMats = city.windowMats;
    this.scene.add(this.cityGroup);

    this.forestGroup = buildForestEnvironment();
    this.scene.add(this.forestGroup);

    const waterEnv = buildWaterEnvironment();
    this.waterGroup = waterEnv.waterGroup;
    this.waterMesh = waterEnv.waterMesh;
    this.boatGroup = waterEnv.boatGroup;
    this.scene.add(this.waterGroup);
    this.scene.add(this.boatGroup);

    // 9c. Story-object props placed safely beside the path when mentioned in importantObjects
    this.campfireRig = buildCampfireProp();
    this.scene.add(this.campfireRig.group);
    this.wellGroup = buildWellProp();
    this.scene.add(this.wellGroup);
    this.goodsBasketRig = buildGoodsBasketProp();
    this.scene.add(this.goodsBasketRig.group);
    this.treasureRig = buildTreasureChestProp();
    this.scene.add(this.treasureRig.group);
    this.flowersGroup = buildFlowersProp();
    this.scene.add(this.flowersGroup);
    this.lanternPostRig = buildLanternPostProp();
    this.scene.add(this.lanternPostRig.group);

    // 10. Carabao peacefully grazing far in the green rice paddy
    this.carabaoRig = buildCarabao();
    this.carabaoRig.group.position.set(5.2, 0, -23.5);
    this.carabaoRig.group.rotation.y = -2.45;
    this.carabaoRig.group.scale.setScalar(1.05);
    this.scene.add(this.carabaoRig.group);

    // 11. Distant soaring birds across the sky
    const birdConfigs: Array<[number, number, number, number]> = [
      [-6, 17, -48, 1.9],
      [3, 21, -56, 1.5],
      [11, 18.5, -62, 1.75],
      [-14, 22.5, -66, 1.4],
    ];
    birdConfigs.forEach(([bx, by, bz, speed], idx) => {
      const b = buildBird();
      b.group.position.set(bx, by, bz);
      b.group.scale.setScalar(0.95 + (idx % 2) * 0.25);
      this.scene.add(b.group);
      this.birds.push({
        group: b.group,
        leftWing: b.leftWing,
        rightWing: b.rightWing,
        speed,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        phase: idx * 1.7,
      });
    });

    // 12. Flat 2D cutout characters (support up to 5 simultaneous characters)
    this.charSlots = [];
    for (let slotIdx = 0; slotIdx < 5; slotIdx++) {
      const charCanvas = document.createElement('canvas');
      charCanvas.width = CUTOUT_WIDTH;
      charCanvas.height = CUTOUT_HEIGHT;
      const charCtx = charCanvas.getContext('2d')!;

      const charTexture = new THREE.CanvasTexture(charCanvas);
      charTexture.colorSpace = THREE.SRGBColorSpace;
      charTexture.minFilter = THREE.LinearFilter;
      charTexture.magFilter = THREE.LinearFilter;

      const charH = 2.95;
      const charW = charH * (CUTOUT_WIDTH / CUTOUT_HEIGHT);
      const charGeo = new THREE.PlaneGeometry(charW, charH);
      const charMat = new THREE.MeshBasicMaterial({
        map: charTexture,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        toneMapped: false,
      });

      const charMesh = new THREE.Mesh(charGeo, charMat);
      charMesh.position.set(slotIdx === 0 ? 0 : 1.2, charH / 2, -2.0);
      charMesh.castShadow = true;
      charMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: charTexture,
        alphaTest: 0.45,
      });
      this.scene.add(charMesh);

      const csTex = createContactShadowTexture();
      const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 0.85),
        new THREE.MeshBasicMaterial({
          map: csTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.88,
        })
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.set(slotIdx === 0 ? 0 : 1.2, 0.036, -2.0);
      this.scene.add(contactShadow);

      this.charSlots.push({
        mesh: charMesh,
        shadow: contactShadow,
        canvas: charCanvas,
        ctx: charCtx,
        texture: charTexture,
      });
    }

    // Dedicated animated buyer extra slot (never collides with named story characters)
    {
      const bCanvas = document.createElement('canvas');
      bCanvas.width = CUTOUT_WIDTH;
      bCanvas.height = CUTOUT_HEIGHT;
      const bCtx = bCanvas.getContext('2d')!;
      const bTex = new THREE.CanvasTexture(bCanvas);
      bTex.colorSpace = THREE.SRGBColorSpace;
      bTex.minFilter = THREE.LinearFilter;
      bTex.magFilter = THREE.LinearFilter;
      const bH = 2.95;
      const bW = bH * (CUTOUT_WIDTH / CUTOUT_HEIGHT);
      const bMat = new THREE.MeshBasicMaterial({
        map: bTex,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        toneMapped: false,
        transparent: true,
        opacity: 1,
      });
      const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(bW, bH), bMat);
      bMesh.visible = false;
      bMesh.castShadow = true;
      bMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: bTex,
        alphaTest: 0.45,
      });
      this.scene.add(bMesh);

      const bsMat = new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      });
      const bShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), bsMat);
      bShadow.rotation.x = -Math.PI / 2;
      bShadow.visible = false;
      this.scene.add(bShadow);

      this.buyerSlot = {
        mesh: bMesh,
        shadow: bShadow,
        canvas: bCanvas,
        ctx: bCtx,
        texture: bTex,
        mat: bMat,
        shadowMat: bsMat,
      };
    }

    this.charLanternLight = new THREE.PointLight('#ffd27d', 0, 8, 1.5);
    this.charLanternLight.position.set(0, 1.6, -1.6);
    this.scene.add(this.charLanternLight);

    // 13. Floating gentle drifting leaves / fireflies / rain
    const leafGeo = new THREE.PlaneGeometry(0.16, 0.08);
    const leafMat = new THREE.MeshBasicMaterial({
      color: '#f2cf4e',
      side: THREE.DoubleSide,
    });
    const leafCount = 9;
    this.leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
    this.leafMesh.frustumCulled = false;
    const lRand = mulberry32(2026);
    for (let i = 0; i < leafCount; i++) {
      this.leafData.push({
        x: (lRand() - 0.5) * 6.0,
        z: 1.5 - lRand() * 14,
        speed: 0.3 + lRand() * 0.35,
        phase: lRand() * 10,
      });
    }
    this.scene.add(this.leafMesh);

    const ffCount = 26;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = (lRand() - 0.5) * 12;
      ffPos[i * 3 + 1] = 0.6 + lRand() * 4.5;
      ffPos[i * 3 + 2] = 0.5 - lRand() * 20;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflyPoints = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        color: '#ffe86b',
        size: 0.24,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    this.fireflyPoints.visible = false;
    this.scene.add(this.fireflyPoints);

    const rainCount = 85;
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (lRand() - 0.5) * 10;
      const ry = lRand() * 8;
      const rz = 3 - lRand() * 18;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx - 0.08;
      rainPos[i * 6 + 4] = ry - 0.48;
      rainPos[i * 6 + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainLines = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({ color: '#cce8ff', transparent: true, opacity: 0.52 })
    );
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    this.applySceneEnvironment({
      id: 'init',
      title: '',
      narration: '',
      caption: '',
      durationSec: 4,
      background: 'village_farm',
      locationType: 'farm_village',
      timeOfDay: 'morning',
      weatherCondition: 'sunny',
      mood: 'peaceful',
      importantObjects: ['bahay kubo', 'mango tree', 'carabao'],
      expression: 'happy',
      pose: 'idle',
      prop: 'none',
      camera: 'zoom_in',
      weather: 'leaves',
      sfx: 'none',
    });
  }

  private inferLocationType(sceneData: StoryScene): LocationType {
    if (sceneData.locationType) return sceneData.locationType;
    if (sceneData.background === 'town_market') return 'market_town';
    if (sceneData.background === 'hut_interior') return 'hut_home';
    return 'farm_village';
  }

  private applySceneEnvironment(sceneData: StoryScene) {
    const locType = this.inferLocationType(sceneData);
    const timeOfDay = sceneData.timeOfDay;
    const weatherCond = sceneData.weatherCondition;
    const mood = sceneData.mood;
    const objsKey = (sceneData.importantObjects || []).join('|').toLowerCase();
    const actsKey = (sceneData.visibleActions || []).join('|').toLowerCase();
    const envKey = `${sceneData.background}|${locType}|${timeOfDay || ''}|${weatherCond || ''}|${mood || ''}|${sceneData.pose}|${Boolean(sceneData.isSellingScene)}|${objsKey}|${actsKey}|${(sceneData.location || '').toLowerCase()}|${(sceneData.narration || '').toLowerCase()}`;
    if (this.activeEnvKey === envKey) return;
    this.activeEnvKey = envKey;

    const m = deriveAtmosphere(sceneData.background, timeOfDay, weatherCond, mood);

    this.skyMat.uniforms.uTop.value.set(m.skyTop);
    this.skyMat.uniforms.uMid.value.set(m.skyMid);
    this.skyMat.uniforms.uHorizon.value.set(m.skyHorizon);
    this.fog.color.set(m.fogColor);
    this.fog.near = m.fogNear;
    this.fog.far = m.fogFar;

    this.sunLight.color.set(m.sunColor);
    this.sunLight.intensity = m.sunIntensity;
    this.sunLight.position.set(m.sunPos[0], m.sunPos[1], m.sunPos[2]);

    this.hemiLight.color.set(m.hemiSky);
    this.hemiLight.groundColor.set(m.hemiGround);
    this.hemiLight.intensity = m.hemiIntensity;

    this.cloudTopMat.color.set(m.cloudTop);
    this.cloudBottomMat.color.set(m.cloudBottom);
    this.mtnNearMat.color.set(m.mtnNear);
    this.mtnMidMat.color.set(m.mtnMid);
    this.mtnFarMat.color.set(m.mtnFar);

    const isNightLike =
      sceneData.background === 'night_village' || timeOfDay === 'night' || timeOfDay === 'dusk';
    const isWarmLow =
      sceneData.background === 'sunset_farm' || timeOfDay === 'sunset' || timeOfDay === 'dawn';

    this.hutWindowMat.emissiveIntensity = m.hutGlow;
    this.hutLanternLight.intensity = isNightLike ? 11 : isWarmLow ? 5.5 : 0;
    this.starPoints.visible = m.showStars;

    this.sunDiscMat.color.set(m.sunDiscColor);
    this.sunDiscMat.opacity = m.sunDiscOpacity;
    if (timeOfDay === 'sunset' || (!timeOfDay && sceneData.background === 'sunset_farm')) {
      this.sunDisc.position.set(-14, 11, -122);
    } else if (timeOfDay === 'dawn') {
      this.sunDisc.position.set(11, 11.5, -120);
    } else if (isNightLike) {
      this.sunDisc.position.set(-16, 30, -124);
    } else {
      this.sunDisc.position.set(22, 32, -124);
    }

    // Match locations, objects, and actions strictly by meaning using shared planner
    const mentions = `${objsKey} ${actsKey} ${sceneData.location || ''} ${sceneData.narration || ''}`.toLowerCase();
    const has = (re: RegExp) => re.test(mentions);

    const semanticLoc = sceneData.locationType
      ? sceneData.locationType
      : resolveSemanticLocation(mentions, locType).locationType;
    const isSellingNow = Boolean(sceneData.isSellingScene) || sceneData.pose === 'selling';

    const isMarketScene = semanticLoc === 'market_town' || sceneData.background === 'town_market' || isSellingNow;
    const isHouseInside = !isMarketScene && semanticLoc === 'house_inside';
    const isSchoolScene = !isMarketScene && !isHouseInside && semanticLoc === 'school';
    const isRoadScene = !isMarketScene && !isHouseInside && !isSchoolScene && semanticLoc === 'road';
    const isCity = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && semanticLoc === 'city_street';
    const isRiverScene = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && !isCity && semanticLoc === 'riverbank';
    const isBeachScene = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && !isCity && semanticLoc === 'coastal_beach';
    const isWater = isRiverScene || isBeachScene;
    const isForest = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && !isCity && !isWater && semanticLoc === 'forest';
    const isMountain = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && !isCity && !isWater && !isForest && semanticLoc === 'mountain_trail';
    const isYard = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && !isCity && !isWater && !isForest && !isMountain && (semanticLoc === 'yard' || semanticLoc === 'meadow');
    const isHouseOutside = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && !isCity && !isWater && !isForest && !isMountain && !isYard && (semanticLoc === 'house_outside' || semanticLoc === 'hut_home');
    const isFarm = !isMarketScene && !isHouseInside && !isSchoolScene && !isRoadScene && !isCity && !isWater && !isForest && !isMountain && !isYard && !isHouseOutside;
    const isTilledFarmScene = isFarm && (sceneData.pose === 'digging' || sceneData.pose === 'planting' || has(/\b(magbungkal|nagbungkal|nagbubungkal|bungkal|tilled|furrow|digging|dig|nagtanim|planting)\b/));

    const isOutdoor = !isHouseInside;

    // Strict per-location environment separation (each location shows ONLY its own background!)
    this.houseInsideRig.group.visible = isHouseInside;
    this.houseInsideRig.windowPaneMat.color.set(m.skyMid);
    this.houseInsideRig.lampLight.intensity = isHouseInside ? (isNightLike ? 13 : 6.5) : 0;

    this.schoolGroup.visible = isSchoolScene;
    this.roadGroup.visible = isRoadScene;
    this.yardGardenGroup.visible = isYard;
    this.tilledFieldRig.group.visible = isTilledFarmScene;

    this.dirtPathMesh.visible = isOutdoor && !isMarketScene && !isCity && !isSchoolScene && !isRoadScene && !isTilledFarmScene && !isYard && !isBeachScene;
    this.pebbleMesh.visible = isOutdoor && !isMarketScene && !isCity && !isSchoolScene && !isRoadScene && !isTilledFarmScene && !isYard;

    this.riceInstanced.visible = isFarm && !isTilledFarmScene;
    this.bundGroup.visible = isFarm && !isTilledFarmScene;
    this.grassInstanced.visible = isOutdoor && !isMarketScene && !isCity && !isSchoolScene && !isTilledFarmScene && !isBeachScene;
    this.fenceGroup.visible = isFarm || isHouseOutside || isYard;

    this.hutGroup.visible =
      isOutdoor &&
      !isMarketScene &&
      !isCity &&
      !isSchoolScene &&
      !isRoadScene &&
      !isForest &&
      !isMountain &&
      !isBeachScene &&
      (isFarm || isHouseOutside || isYard);
    if (isTilledFarmScene) {
      this.hutGroup.position.set(-2.35, 0, -10.6);
      this.hutGroup.rotation.y = 0.52;
      this.hutGroup.scale.setScalar(0.88);
      this.hutLanternLight.position.set(-1.7, 2.5, -9.2);
    } else if (isHouseOutside) {
      this.hutGroup.position.set(-1.65, 0, -9.6);
      this.hutGroup.rotation.y = 0.38;
      this.hutGroup.scale.setScalar(1.0);
      this.hutLanternLight.position.set(-1.0, 2.6, -8.2);
    } else if (isYard) {
      this.hutGroup.position.set(-2.65, 0, -11.4);
      this.hutGroup.rotation.y = 0.48;
      this.hutGroup.scale.setScalar(0.92);
      this.hutLanternLight.position.set(-1.9, 2.5, -9.8);
    } else {
      this.hutGroup.position.set(-3.4, 0, -11.8);
      this.hutGroup.rotation.y = 0.48;
      this.hutGroup.scale.setScalar(0.95);
      this.hutLanternLight.position.set(-2.6, 2.6, -10.2);
    }

    this.tropicalTreesGroup.visible = isOutdoor && !isMarketScene && !isCity && !isSchoolScene && !isRoadScene;
    this.marketGroup.visible = isMarketScene;
    this.cityGroup.visible = isCity;
    this.cityWindowMats.forEach((wm) => {
      wm.emissiveIntensity = isNightLike ? 1.55 : isWarmLow ? 0.9 : 0.25;
    });
    this.forestGroup.visible = isForest || isMountain;
    this.waterGroup.visible = isWater;
    this.boatGroup.visible = isWater && (isBeachScene || has(/\b(boat|bangka|canoe|ship|sail|sagwan|nangingisda)\b/));
    this.carabaoRig.group.visible = isFarm && !isYard && !isHouseOutside;

    this.campfireRig.group.visible =
      isOutdoor && !isMarketScene && !isCity && !isSchoolScene && has(/\b(campfire|fire|apoy|siga|bonfire|luto|cook|ihaw)\b/);
    this.campfireRig.light.intensity = this.campfireRig.group.visible
      ? isNightLike
        ? 12
        : 5
      : 0;
    this.wellGroup.visible = isOutdoor && !isMarketScene && !isCity && !isSchoolScene && has(/\b(well|balon|spring|igib|tubig)\b/);
    this.treasureRig.group.visible =
      isOutdoor && !isMarketScene && !isCity && !isSchoolScene &&
      has(/\b(treasure|chest|gold|coin|ginto|kayamanan|barya|box|brass|perlas|pearl|baul)\b/);

    // Show hero vendor stall whenever a selling scene is active in the market
    this.heroStallRig.group.visible = isMarketScene && isSellingNow;
    const cleanedMentions = mentions.replace(/mango\s+trees?|puno\s+ng\s+mangga/g, '');
    const hasProduceMention =
      /basket|kaing|crate|bayong|fruit|prutas|paninda|goods|bread|tinapay|fish|isda|vegetable|gulay|harvest|ani|mango|mangga/.test(
        cleanedMentions
      );
    this.goodsBasketRig.group.visible =
      isMarketScene && !isSellingNow && hasProduceMention;
    this.flowersGroup.visible =
      isOutdoor && !isMarketScene && !isCity && !isSchoolScene && !isRoadScene && (isYard || has(/\b(flower|bulaklak|garden|hardin|blossom|halaman)\b/));
    this.lanternPostRig.group.visible =
      isOutdoor && !isMarketScene && !isCity && !isSchoolScene &&
      (isNightLike || isWarmLow || has(/\b(lantern|lamp|parol|lampara|ilaw|gasera)\b/));
    this.lanternPostRig.light.intensity = this.lanternPostRig.group.visible && isNightLike ? 9 : 0;

    // Ground & path tinting so each location feels unmistakably distinct
    if (isHouseInside) {
      this.groundMat.color.set('#6e4f34');
      this.pathMat.color.set('#6e4f34');
    } else if (isMarketScene) {
      this.groundMat.color.set('#9a948a');
      this.pathMat.color.set('#b8b0a3');
    } else if (isSchoolScene) {
      this.groundMat.color.set('#c4beb3');
      this.pathMat.color.set('#c4beb3');
    } else if (isRoadScene) {
      this.groundMat.color.set('#7fa864');
      this.pathMat.color.set('#565960');
    } else if (isTilledFarmScene) {
      this.groundMat.color.set('#7a6c52');
      this.pathMat.color.set('#5c4129');
    } else if (isBeachScene) {
      this.groundMat.color.set('#f0d8a8');
      this.pathMat.color.set('#f5e5c4');
    } else if (isRiverScene) {
      this.groundMat.color.set('#89ad74');
      this.pathMat.color.set('#cbb492');
    } else if (isYard) {
      this.groundMat.color.set('#8ec468');
      this.pathMat.color.set('#c4b498');
    } else if (isCity) {
      this.groundMat.color.set('#c9bfae');
      this.pathMat.color.set('#d4ccc1');
    } else if (isForest) {
      this.groundMat.color.set('#7aa368');
      this.pathMat.color.set('#bda886');
    } else if (isMountain) {
      this.groundMat.color.set('#89a87d');
      this.pathMat.color.set('#c4b49c');
    } else {
      this.groundMat.color.set('#ffffff');
      this.pathMat.color.set('#ffffff');
    }
  }

  public getLastFeetYRatio(): number {
    return this.lastFeetYRatio;
  }

  public render(
    sceneData: StoryScene,
    style: CharacterStyle,
    globalTime: number,
    sceneProgress: number,
    audioLevel: number,
    animState?: WorldAnimState,
    characters?: CharacterDefinition[]
  ): HTMLCanvasElement {
    this.applySceneEnvironment(sceneData);
    this.windUniforms.uTime.value = globalTime;
    // Keep hero vendor stall synced with animState as well so both preview and export always match
    if (this.marketGroup.visible && (animState?.isSellingScene || animState?.activeBuyer)) {
      this.heroStallRig.group.visible = true;
      this.goodsBasketRig.group.visible = false;
    }

    const basketFill = Math.max(0, Math.min(1, animState?.basketFill ?? 1));
    const lanternLevel = Math.max(0, Math.min(1, animState?.lanternLevel ?? 1));
    const campfireLevel = Math.max(0, Math.min(1, animState?.campfireLevel ?? 1));
    const chestOpen = Math.max(0, Math.min(1, animState?.chestOpen ?? 0));
    const chestCoinsFill = Math.max(0, Math.min(1, animState?.chestCoinsFill ?? 1));
    const flowerBloom = Math.max(0, Math.min(1, animState?.flowerBloom ?? 1));

    // 1. Update flat 2D cutout character slot textures
    const appearances =
      sceneData.characterAppearances && sceneData.characterAppearances.length > 0
        ? sceneData.characterAppearances
        : [
            {
              characterId: characters?.[0]?.id || 'char-1',
              x: sceneData.characterX ?? 0,
              scale: sceneData.characterScale ?? 1,
              pose: sceneData.pose,
              expression: sceneData.expression,
              prop: sceneData.prop,
              isSpeaking: true,
            },
          ];

    const reactingSlotIdx = Math.max(
      0,
      appearances.findIndex((a) => a.isSpeaking)
    );

    for (let i = 0; i < this.charSlots.length; i++) {
      const slot = this.charSlots[i];
      const app = appearances[i];
      if (!app) {
        slot.mesh.visible = false;
        slot.shadow.visible = false;
        continue;
      }
      slot.mesh.visible = true;
      slot.shadow.visible = true;

      const charDef =
        characters?.find((c) => c.id === app.characterId) ||
        characters?.[i] || {
          id: 'char-1',
          name: style.name || 'Character 1',
          gender: 'male',
          age: 'adult',
          skinTone: style.skinTone,
          hairStyle: 'short',
          hairColor: '#3a2618',
          clothes: 'shirt',
          shirtColor: style.shirtColor,
          shortsColor: style.shortsColor,
          accessories: [],
          hasGlasses: style.hasGlasses,
          hasFreckles: style.hasFreckles,
          hat: style.hat,
        };

      const charStyle: CharacterStyle = {
        name: charDef.name,
        skinTone: charDef.skinTone,
        shirtColor: charDef.shirtColor,
        shortsColor: charDef.shortsColor,
        hat: charDef.hat,
        hasGlasses: charDef.hasGlasses,
        hasFreckles: charDef.hasFreckles,
      };

      const slotEmote: CharacterEmote =
        i === reactingSlotIdx ? animState?.emote || 'none' : 'none';

      drawCharacterCutout(
        slot.ctx,
        sceneData,
        charStyle,
        globalTime,
        app.isSpeaking ? audioLevel : 0.02,
        {
          basketFill,
          basketItemColor: animState?.basketItemColor,
          basketItemKind: animState?.basketItemKind,
          lanternGlow: lanternLevel,
          emote: slotEmote,
          emoteProgress: animState?.emoteProgress ?? 1,
        },
        charDef,
        app
      );
      slot.texture.needsUpdate = true;

      const isVendorBehindCounter =
        this.heroStallRig.group.visible && i === reactingSlotIdx;
      const charX = isVendorBehindCounter ? 0 : app.x * 3.0;
      const charScale = app.scale * (sceneData.characterScale ?? 1.0);
      const charH = 2.95 * charScale;
      const charZ = isVendorBehindCounter ? -2.28 : -2.0 - i * 0.06;
      slot.mesh.position.set(charX, charH / 2, charZ);
      slot.mesh.scale.setScalar(charScale);
      slot.shadow.position.set(charX, 0.036, charZ);
      slot.shadow.scale.setScalar(charScale);
    }

    const lanternApp = appearances.find((a) => a.prop === 'lantern');
    if (lanternApp) {
      this.charLanternLight.position.set(lanternApp.x * 3.0 - 0.35, 1.5, -1.65);
      this.charLanternLight.intensity = 6.0 * lanternLevel;
    } else {
      this.charLanternLight.position.set((appearances[0]?.x ?? 0) * 3.0 - 0.35, 1.5, -1.65);
      this.charLanternLight.intensity = sceneData.prop === 'lantern' ? 6.0 * lanternLevel : 0;
    }

    // 1a. Animate sequential buyer extra walking cleanly offscreen right -> open space in front-right of stall -> offscreen right
    //     NO opacity popping/fading, and NEVER blocks the centered vendor inside the stall!
    const activeBuyer = animState?.activeBuyer;
    let buyerWorldX = 0.96;
    let buyerWorldZ = -0.92;
    let buyerStandX = 0.96;
    let buyerScale = 0.96;
    if (activeBuyer && this.marketGroup.visible) {
      const buyerDef = BUYER_EXTRAS[activeBuyer.buyerIndex % BUYER_EXTRAS.length];
      buyerScale = buyerDef.age === 'child' ? 0.92 : 0.96;

      buyerStandX = 0.96;
      const offscreenX = 3.45;
      const walkZ = -0.92;
      const easeOut = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 2.2);
      const easeIn = (t: number) => Math.pow(Math.max(0, Math.min(1, t)), 1.9);

      let bPose: CharacterPose = 'idle';
      let bExpr: CharacterExpression = 'happy';
      let bProp: CharacterProp = 'none';
      let bFacing: 1 | -1 = -1;
      let receivedItemKind: SaleItemKind | undefined;
      let receivedItemColor: string | undefined;

      if (activeBuyer.phase === 'walk_in') {
        const p = easeOut(activeBuyer.phaseProgress);
        buyerWorldX = offscreenX + (buyerStandX - offscreenX) * p;
        buyerWorldZ = walkZ;
        bPose = 'walking';
        bExpr = 'happy';
        bFacing = -1;
      } else if (activeBuyer.phase === 'pay') {
        buyerWorldX = buyerStandX;
        buyerWorldZ = walkZ;
        bPose = 'pointing';
        bExpr = 'talking';
        bProp = 'coin';
        bFacing = -1;
      } else if (activeBuyer.phase === 'receive') {
        buyerWorldX = buyerStandX;
        buyerWorldZ = walkZ;
        bPose = 'carrying';
        bExpr = 'happy';
        bProp = 'none';
        bFacing = -1;
        receivedItemKind = activeBuyer.itemKind;
        receivedItemColor = activeBuyer.itemColor;
      } else {
        const p = easeIn(activeBuyer.phaseProgress);
        buyerWorldX = buyerStandX + (offscreenX - buyerStandX) * p;
        buyerWorldZ = walkZ;
        bPose = 'walking';
        bExpr = 'happy';
        bFacing = 1;
        receivedItemKind = activeBuyer.itemKind;
        receivedItemColor = activeBuyer.itemColor;
      }

      this.buyerSlot.mesh.visible = true;
      this.buyerSlot.shadow.visible = true;
      this.buyerSlot.mat.opacity = 1;
      this.buyerSlot.shadowMat.opacity = 0.85;

      const buyerStyle: CharacterStyle = {
        name: buyerDef.name,
        skinTone: buyerDef.skinTone,
        shirtColor: buyerDef.shirtColor,
        shortsColor: buyerDef.shortsColor,
        hat: buyerDef.hat,
        hasGlasses: buyerDef.hasGlasses,
        hasFreckles: buyerDef.hasFreckles,
      };
      drawCharacterCutout(
        this.buyerSlot.ctx,
        sceneData,
        buyerStyle,
        globalTime + activeBuyer.buyerIndex * 1.17,
        activeBuyer.phase === 'pay' ? 0.18 : 0.01,
        {
          facing: bFacing,
          receivedItemKind,
          receivedItemColor,
          emote: 'none',
        },
        buyerDef,
        {
          characterId: buyerDef.id,
          x: buyerWorldX / 3.0,
          scale: buyerScale,
          pose: bPose,
          expression: bExpr,
          prop: bProp,
          isSpeaking: activeBuyer.phase === 'pay',
        }
      );
      this.buyerSlot.texture.needsUpdate = true;
      const bH = 2.95 * buyerScale;
      this.buyerSlot.mesh.position.set(buyerWorldX, bH / 2, buyerWorldZ);
      this.buyerSlot.mesh.scale.setScalar(buyerScale);
      this.buyerSlot.shadow.position.set(buyerWorldX, 0.036, buyerWorldZ);
      this.buyerSlot.shadow.scale.setScalar(buyerScale);
    } else {
      this.buyerSlot.mesh.visible = false;
      this.buyerSlot.shadow.visible = false;
    }

    // 1b. Update hero vendor stall counter display items AND dynamic signboard to match the script's sold item!
    if (this.heroStallRig.group.visible) {
      const displayKind: SaleItemKind = animState?.basketItemKind || 'parcel';
      const displayColor = animState?.basketItemColor || '#d9a86c';
      const isMangoDisplay = displayKind === 'mango';
      const signMeta: Record<SaleItemKind, { label: string; bg: string }> = {
        fish: { label: 'ISDA', bg: '#2c648a' },
        vegetable: { label: 'GULAY', bg: '#3b7343' },
        bread: { label: 'TINAPAY', bg: '#9c622b' },
        rice: { label: 'BIGAS', bg: '#7d5b34' },
        banana: { label: 'SAGING', bg: '#a6821c' },
        flower: { label: 'BULAKLAK', bg: '#a84267' },
        round_fruit: { label: 'PRUTAS', bg: '#a83c32' },
        mango: { label: 'MANGGA', bg: '#b8821c' },
        parcel: { label: 'TINDAHAN', bg: '#b83c32' },
      };
      const nextSign = signMeta[displayKind];
      if (this.heroStallRig.currentSignLabel !== nextSign.label) {
        this.heroStallRig.currentSignLabel = nextSign.label;
        paintVendorSign(
          this.heroStallRig.signCtx,
          this.heroStallRig.signTex,
          nextSign.label,
          nextSign.bg
        );
      }

      const mangoShades = ['#ffd42b', '#ffc414', '#ffe14d'];
      const totalCounterItems = this.heroStallRig.items.length;
      for (let i = 0; i < totalCounterItems; i++) {
        const it = this.heroStallRig.items[i];
        // Right tray empties first, then middle, then left — hitting 0 completely before sold-out line!
        const idxFromEnd = totalCounterItems - 1 - i;
        const segStart = idxFromEnd / totalCounterItems;
        const segEnd = (idxFromEnd + 1) / totalCounterItems;
        const t = Math.max(0, Math.min(1, (basketFill - segStart) / (segEnd - segStart)));
        it.mesh.visible = t > 0.03;
        if (it.mesh.visible) {
          it.mesh.scale.setScalar(Math.max(0.001, t));
          it.mesh.position.y = it.baseY - (1 - t) * 0.04;
          it.mangoPart.visible = isMangoDisplay;
          it.stemPart.visible = isMangoDisplay;
          it.leafPart.visible = isMangoDisplay;
          it.genericPart.visible = !isMangoDisplay;
          if (isMangoDisplay) {
            it.bodyMat.color.set(mangoShades[i % mangoShades.length]);
          } else {
            it.genericPart.geometry = this.heroStallRig.genericGeos[displayKind];
            it.bodyMat.color.set(displayColor);
          }
        }
      }
    }

    // 1c. Apply animated story object transitions (fill/empty, open/close, dim/bright, appear/disappear)
    //     Side mango barrel is strictly shown only in non-selling market scenes!
    const isMarketNow = this.marketGroup.visible;
    const showBasket =
      isMarketNow && !this.heroStallRig.group.visible && Boolean(animState?.showGoodsBasket);
    const basketScale = Math.max(0.001, animState?.basketAppear ?? 1);
    this.goodsBasketRig.group.visible = showBasket && basketScale > 0.02;
    if (this.goodsBasketRig.group.visible) {
      this.goodsBasketRig.group.scale.setScalar(basketScale);
      if (animState?.basketItemColor) {
        this.goodsBasketRig.itemMat.color.set(animState.basketItemColor);
      }
      const totalItems = this.goodsBasketRig.items.length;
      for (let i = 0; i < totalItems; i++) {
        const it = this.goodsBasketRig.items[i];
        const idxFromTop = totalItems - 1 - i;
        const segStart = idxFromTop / totalItems;
        const segEnd = (idxFromTop + 1) / totalItems;
        const t = Math.max(0, Math.min(1, (basketFill - segStart) / (segEnd - segStart)));
        it.mesh.visible = t > 0.03;
        it.mesh.scale.setScalar(Math.max(0.001, t));
        it.mesh.position.y = it.baseY - (1 - t) * 0.14;
      }
    }

    if (this.marketGroup.visible && this.marketStallFruits.length > 0) {
      const mTotal = this.marketStallFruits.length;
      for (let i = 0; i < mTotal; i++) {
        const f = this.marketStallFruits[i];
        const phase = (i % 4) / 4;
        const t = Math.max(0, Math.min(1, (basketFill - phase * 0.72) / 0.28));
        f.visible = t > 0.04;
        f.scale.setScalar(Math.max(0.001, t));
      }
    }

    const treasureScale = Math.max(0.001, animState?.treasureAppear ?? 1);
    if (this.treasureRig.group.visible || (animState && animState.treasureAppear > 0.02 && chestOpen > 0.01)) {
      this.treasureRig.group.scale.setScalar(treasureScale);
      this.treasureRig.lidPivot.rotation.x = -chestOpen * Math.PI * 0.62;
      this.treasureRig.coinsGroup.visible = chestCoinsFill > 0.04;
      this.treasureRig.coinsGroup.scale.set(1, Math.max(0.05, chestCoinsFill), 1);
    }

    if (this.wellGroup.visible && animState) {
      this.wellGroup.scale.setScalar(Math.max(0.001, animState.wellAppear));
    }
    if (this.boatGroup.visible && animState) {
      this.boatGroup.scale.setScalar(Math.max(0.001, animState.boatAppear));
    }
    if (this.flowersGroup.visible) {
      const fScale = Math.max(0.05, flowerBloom * (animState?.flowersAppear ?? 1));
      this.flowersGroup.scale.set(1, fScale, 1);
    }
    if (this.lanternPostRig.group.visible) {
      const isNightLikeNow =
        sceneData.background === 'night_village' ||
        sceneData.timeOfDay === 'night' ||
        sceneData.timeOfDay === 'dusk';
      this.lanternPostRig.group.scale.setScalar(Math.max(0.001, animState?.lanternPostAppear ?? 1));
      this.lanternPostRig.light.intensity =
        (isNightLikeNow ? 9 : 4.5) * lanternLevel;
      this.lanternPostRig.bulbMat.color.set(
        lanternLevel > 0.35 ? '#ffe38a' : '#6f6a5c'
      );
    }

    // 2. Cinematic camera shot framing (wide, medium, close_up, over_the_shoulder, object_close_up)
    //    with smooth deterministic transitions and obstacle non-clipping safety
    const ease = 0.5 - 0.5 * Math.cos(sceneProgress * Math.PI);
    const activeShot: CameraShot = animState?.activeShot || sceneData.cameraShot || 'wide';
    const prevShot: CameraShot = animState?.prevShot || activeShot;
    const shotBlend = Math.max(0, Math.min(1, animState?.shotBlend ?? 1));
    // Quintic smootherstep for silky zero-jerk camera transitions
    const smoothBlend =
      shotBlend * shotBlend * shotBlend * (shotBlend * (shotBlend * 6 - 15) + 10);

    const speakerIdx = Math.max(
      0,
      appearances.findIndex((a) => a.isSpeaking)
    );
    const speakerApp = appearances[speakerIdx] || appearances[0];
    const speakerX = (speakerApp?.x ?? 0) * 3.0;
    const speakerScale = (speakerApp?.scale ?? 1) * (sceneData.characterScale ?? 1.0);
    const speakerZ = -2.0 - speakerIdx * 0.06;

    const listenerIdx = appearances.findIndex((_, idx) => idx !== speakerIdx);
    const listenerApp = listenerIdx >= 0 ? appearances[listenerIdx] : null;
    const listenerX = listenerApp ? listenerApp.x * 3.0 : speakerX;
    const listenerZ = listenerIdx >= 0 ? -2.0 - listenerIdx * 0.06 : speakerZ;

    // Gentle camera motion offset layered on top of each shot type
    let driftX = 0;
    let driftZ = 0;
    switch (sceneData.camera) {
      case 'zoom_in':
        driftZ = -ease * 0.45;
        break;
      case 'zoom_out':
        driftZ = ease * 0.45;
        break;
      case 'pan_left':
        driftX = 0.22 - ease * 0.44;
        break;
      case 'pan_right':
        driftX = -0.22 + ease * 0.44;
        break;
      case 'static':
      default:
        driftZ = -ease * 0.14;
        break;
    }

    const computeShotPose = (
      shot: CameraShot,
      outPos: THREE.Vector3,
      outLook: THREE.Vector3
    ) => {
      const focusRaw = `${animState?.focusObject || sceneData.focusObject || ''} ${(sceneData.importantObjects || []).join(' ')}`
        .toLowerCase()
        .replace(/mango\s+trees?|puno\s+ng\s+mangga/g, '');

      // Selling scene: rock-steady centered MEDIUM shot framing vendor inside stall, counter goods, awning headroom, and buyer!
      if (this.heroStallRig.group.visible) {
        outPos.set(0.08 + driftX * 0.08, 1.5, 7.85 + driftZ * 0.16);
        outLook.set(0.08, 1.38, -1.85);
        return;
      }

      if (shot === 'wide') {
        if (this.tilledFieldRig.group.visible) {
          // Frame Mang Cardo fully on the tilled soil with his bahay kubo visible right beside him & sunrise sky above
          outPos.set(speakerX * 0.15 + driftX * 0.55, 2.02, 7.65 + driftZ * 0.65);
          outLook.set(-0.22 + driftX * 0.15, 1.32, -4.6);
          return;
        }
        outPos.set(speakerX * 0.25 + driftX * 0.85, 2.15, 7.25 + driftZ * 0.9);
        outLook.set(speakerX * 0.25 + driftX * 0.2, 1.24, -4.0);
        return;
      }

      if (shot === 'medium') {
        outPos.set(speakerX * 0.82 + driftX * 0.55, 1.78, 5.45 + driftZ * 0.55);
        outLook.set(speakerX * 0.82, 1.12, speakerZ);
        return;
      }

      if (shot === 'close_up') {
        // Tight hero framing centered on speaking/reacting character (head + emote + feet all cleanly inside)
        outPos.set(speakerX + driftX * 0.25, 1.66 * speakerScale, speakerZ + 5.75 + driftZ * 0.3);
        outLook.set(speakerX, 1.08 * speakerScale, speakerZ);
        return;
      }

      if (shot === 'over_the_shoulder') {
        if (listenerApp) {
          const side = listenerX <= speakerX ? -1 : 1;
          outPos.set(
            speakerX - side * 0.65 + driftX * 0.22,
            1.78 * speakerScale,
            Math.max(3.65, speakerZ + 5.85 + driftZ * 0.3)
          );
          outLook.set(speakerX * 0.88, 1.12 * speakerScale, speakerZ);
        } else {
          const side = speakerX <= 0 ? -1 : 1;
          outPos.set(
            speakerX + side * 0.88 + driftX * 0.25,
            1.82,
            speakerZ + 5.75 + driftZ * 0.35
          );
          outLook.set(speakerX * 0.85, 1.12 * speakerScale, speakerZ);
        }
        return;
      }

      // object_close_up: ALWAYS frame the speaking/reacting character together with the focused story prop!
      let propPos: THREE.Vector3 | null = null;
      if (/basket|mango|fruit|produce|goods|bread|fish|apple/.test(focusRaw) && this.goodsBasketRig.group.visible) {
        propPos = this.goodsBasketRig.group.position;
      } else if (/chest|treasure|box|gold|coin/.test(focusRaw) && this.treasureRig.group.visible) {
        propPos = this.treasureRig.group.position;
      } else if (/campfire|fire|flame|bonfire/.test(focusRaw) && this.campfireRig.group.visible) {
        propPos = this.campfireRig.group.position;
      } else if (/well|balon|water/.test(focusRaw) && this.wellGroup.visible) {
        propPos = this.wellGroup.position;
      } else if (/lantern|lamp|light|parol/.test(focusRaw) && this.lanternPostRig.group.visible) {
        propPos = this.lanternPostRig.group.position;
      } else if (/boat|bangka|ship/.test(focusRaw) && this.boatGroup.visible) {
        propPos = this.boatGroup.position;
      }

      if (propPos) {
        const distToSpeaker = Math.hypot(propPos.x - speakerX, propPos.z - speakerZ);
        if (distToSpeaker <= 4.2) {
          // Two-subject framing: speaker stays primary (65% weight) with prop cleanly visible beside them
          const midX = speakerX * 0.68 + propPos.x * 0.32;
          const midZ = speakerZ * 0.72 + propPos.z * 0.28;
          const pullZ = Math.max(5.85, 5.1 + distToSpeaker * 0.55);
          outPos.set(midX + driftX * 0.16, 1.66 * speakerScale, midZ + pullZ + driftZ * 0.2);
          outLook.set(midX, 1.06 * speakerScale, midZ);
          return;
        }
      }

      // Fallback (and when character is holding the prop, e.g. mango basket): hero shot directly on speaker + prop
      outPos.set(speakerX + driftX * 0.18, 1.66 * speakerScale, speakerZ + 5.55 + driftZ * 0.22);
      outLook.set(speakerX, 1.08 * speakerScale, speakerZ);
    };

    computeShotPose(activeShot, this._camPos, this._lookTarget);
    if (prevShot !== activeShot && smoothBlend < 0.999) {
      computeShotPose(prevShot, this._prevCamPos, this._prevLookTarget);
      this._camPos.lerpVectors(this._prevCamPos, this._camPos, smoothBlend);
      this._lookTarget.lerpVectors(this._prevLookTarget, this._lookTarget, smoothBlend);
    }

    // Universal non-clipping safety resolver: keep camera clear of ground, fences, props, buildings, and characters
    const pushOutOfSphere = (ox: number, oy: number, oz: number, radius: number) => {
      const dx = this._camPos.x - ox;
      const dy = this._camPos.y - oy;
      const dz = this._camPos.z - oz;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist < 0.001) {
          this._camPos.z = oz + radius;
          this._camPos.y = Math.max(this._camPos.y, oy + 0.5);
        } else {
          const push = (radius - dist);
          this._camPos.x += (dx / dist) * push;
          this._camPos.y += Math.max(0, (dy / dist) * push);
          // Bias toward +Z (open viewer side) so camera never slips behind objects
          this._camPos.z += Math.max((dz / dist) * push, push * 0.35);
        }
      }
    };

    // 1) Avoid all visible character cutout planes
    for (let i = 0; i < this.charSlots.length; i++) {
      const slot = this.charSlots[i];
      if (!slot.mesh.visible) continue;
      const sp = slot.mesh.position;
      const sc = slot.mesh.scale.x || 1;
      if (Math.abs(this._camPos.x - sp.x) < 1.15 * sc && this._camPos.z < sp.z + 1.45 && this._camPos.z > sp.z - 1.2) {
        this._camPos.z = sp.z + 1.45;
      }
      pushOutOfSphere(sp.x, sp.y, sp.z, 1.1 * sc);
    }

    // 2) Avoid visible story props
    if (this.goodsBasketRig.group.visible) {
      const p = this.goodsBasketRig.group.position;
      pushOutOfSphere(p.x, 0.55, p.z, 1.35);
    }
    if (this.treasureRig.group.visible) {
      const p = this.treasureRig.group.position;
      pushOutOfSphere(p.x, 0.45, p.z, 1.35);
    }
    if (this.campfireRig.group.visible) {
      const p = this.campfireRig.group.position;
      pushOutOfSphere(p.x, 0.55, p.z, 1.45);
    }
    if (this.wellGroup.visible) {
      const p = this.wellGroup.position;
      pushOutOfSphere(p.x, 1.0, p.z, 1.85);
    }
    if (this.lanternPostRig.group.visible) {
      const p = this.lanternPostRig.group.position;
      pushOutOfSphere(p.x, 1.2, p.z, 1.15);
    }
    if (this.boatGroup.visible) {
      const p = this.boatGroup.position;
      pushOutOfSphere(p.x, 0.7, p.z, 2.3);
    }
    if (this.hutGroup.visible) {
      const p = this.hutGroup.position;
      pushOutOfSphere(p.x, 2.2, p.z, 3.6);
    }
    if (this.marketGroup.visible && !this.heroStallRig.group.visible) {
      pushOutOfSphere(-2.95, 1.4, -5.2, 2.1);
      pushOutOfSphere(2.95, 1.4, -5.2, 2.1);
      pushOutOfSphere(-2.35, 1.4, -9.2, 2.2);
      pushOutOfSphere(2.35, 1.4, -9.2, 2.2);
    }
    if (this.carabaoRig.group.visible) {
      const p = this.carabaoRig.group.position;
      pushOutOfSphere(p.x, 1.0, p.z, 2.2);
    }

    // 3) Enforce open-path corridor clearance so camera never clips into bamboo fences or ground
    if (this.fenceGroup.visible && this._camPos.z > -9.5 && this._camPos.z < 7.8) {
      this._camPos.x = Math.max(-2.35, Math.min(2.35, this._camPos.x));
    } else {
      this._camPos.x = Math.max(-3.6, Math.min(3.6, this._camPos.x));
    }
    this._camPos.y = Math.max(0.75, Math.min(4.8, this._camPos.y));
    this._camPos.z = Math.max(-3.2, Math.min(8.2, this._camPos.z));

    // 4) Guaranteed speaker-in-frame safety pass (feet well above captions, head & sides inside frame)
    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._lookTarget);
    this.camera.updateMatrixWorld();

    const projectYRatio = (x: number, y: number, z: number): number => {
      this._projVec.set(x, y, z).project(this.camera);
      return (1 - this._projVec.y) * 0.5;
    };
    const projectXRatio = (x: number, y: number, z: number): number => {
      this._projVec.set(x, y, z).project(this.camera);
      return (this._projVec.x + 1) * 0.5;
    };

    // Skip aggressive pullback during hero stall scenes so the stall stays cleanly locked in a steady medium shot
    if (!this.heroStallRig.group.visible) {
      for (let iter = 0; iter < 6; iter++) {
        const spLeft = projectXRatio(speakerX - 0.62 * speakerScale, 1.2 * speakerScale, speakerZ);
        const spRight = projectXRatio(speakerX + 0.62 * speakerScale, 1.2 * speakerScale, speakerZ);
        const spFeetY = projectYRatio(speakerX, 0, speakerZ);
        const spHeadY = projectYRatio(speakerX, 2.8 * speakerScale, speakerZ);

        let minLeft = spLeft;
        let maxRight = spRight;
        let maxFeetY = spFeetY;
        let minHeadY = spHeadY;

        let adjusted = false;
        if (minLeft < 0.045 || maxRight > 0.955) {
          this._lookTarget.x += (speakerX - this._lookTarget.x) * 0.55;
          this._camPos.x += (speakerX - this._camPos.x) * 0.35;
          this._camPos.z = Math.min(10.5, this._camPos.z + 0.65);
          adjusted = true;
        }
        if (maxFeetY > 0.775) {
          // Pull back slightly and lower look target so feet stay comfortably above the caption zone
          this._camPos.z = Math.min(10.8, this._camPos.z + 0.6);
          this._lookTarget.y = Math.max(0.75, this._lookTarget.y - 0.16);
          adjusted = true;
        }
        if (minHeadY < 0.115) {
          this._camPos.z = Math.min(10.8, this._camPos.z + 0.45);
          this._lookTarget.y = Math.min(1.65, this._lookTarget.y + 0.14);
          adjusted = true;
        }
        if (!adjusted) break;
        this.camera.position.copy(this._camPos);
        this.camera.lookAt(this._lookTarget);
        this.camera.updateMatrixWorld();
      }
    }

    // 5) Side characters must be FULLY in frame or FULLY out; buyers walk smoothly in/out past the right edge
    let lowestFeetY = this.heroStallRig.group.visible
      ? Math.max(projectYRatio(0, 0, -1.35), projectYRatio(speakerX, 0, speakerZ))
      : projectYRatio(speakerX, 0, speakerZ);
    if (activeBuyer && this.buyerSlot.mesh.visible) {
      const bFeetY = projectYRatio(buyerWorldX, 0, buyerWorldZ);
      lowestFeetY = Math.max(lowestFeetY, bFeetY);
      this.buyerSlot.mesh.lookAt(this.camera.position.x, this.buyerSlot.mesh.position.y, this.camera.position.z);
    }

    for (let i = 0; i < this.charSlots.length; i++) {
      const slot = this.charSlots[i];
      if (!slot.mesh.visible) continue;
      if (i === speakerIdx) {
        slot.mesh.lookAt(this.camera.position.x, slot.mesh.position.y, this.camera.position.z);
        continue;
      }
      const sp = slot.mesh.position;
      const sc = slot.mesh.scale.x || 1;
      const halfBodyW = 0.68 * sc;
      const bodyTopY = 2.75 * sc;
      const leftX = projectXRatio(sp.x - halfBodyW, 1.2 * sc, sp.z);
      const rightX = projectXRatio(sp.x + halfBodyW, 1.2 * sc, sp.z);
      const feetY = projectYRatio(sp.x, 0, sp.z);
      const topY = projectYRatio(sp.x, bodyTopY, sp.z);

      const fullyInFrame =
        leftX >= 0.02 && rightX <= 0.98 && topY >= 0.06 && feetY <= 0.80;
      if (!fullyInFrame) {
        slot.mesh.visible = false;
        slot.shadow.visible = false;
      } else {
        lowestFeetY = Math.max(lowestFeetY, feetY);
        slot.mesh.lookAt(this.camera.position.x, slot.mesh.position.y, this.camera.position.z);
      }
    }

    this.lastFeetYRatio = Math.max(0.55, Math.min(0.84, lowestFeetY));

    // 3. Drifting clouds
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i];
      c.group.position.x = ((c.baseX + globalTime * c.speed + 46) % 92) - 46;
    }

    // 4. Gently swaying mango tree canopies, banana plants & coconut palms
    for (let i = 0; i < this.swayingCanopies.length; i++) {
      this.swayingCanopies[i].rotation.z = Math.sin(globalTime * 1.25 + i * 1.1) * 0.025;
      this.swayingCanopies[i].rotation.x = Math.cos(globalTime * 0.9 + i * 0.7) * 0.015;
    }
    for (let i = 0; i < this.swayingPlants.length; i++) {
      this.swayingPlants[i].rotation.z = Math.sin(globalTime * 1.45 + i * 0.85) * 0.028;
    }

    // 5. Peaceful carabao gentle head bob & tail swish
    this.carabaoRig.head.rotation.z = -0.18 + Math.sin(globalTime * 0.85) * 0.14;
    this.carabaoRig.tail.rotation.x = Math.sin(globalTime * 2.8) * 0.22;

    // 5b. Sync 3D dark soil clumps tossing off the shovel blade during real digging scenes
    if (this.tilledFieldRig.group.visible) {
      const anyDigging = appearances.some((a) => a.pose === 'digging') || sceneData.pose === 'digging';
      const digCycleT = (globalTime * 0.72) % 1;
      for (let i = 0; i < this.tilledFieldRig.clods.length; i++) {
        const cl = this.tilledFieldRig.clods[i];
        if (!anyDigging || digCycleT < 0.74) {
          cl.mesh.visible = false;
          continue;
        }
        const raw = (digCycleT - 0.74) / 0.26;
        const lt = (raw - cl.delay) / (1 - cl.delay);
        if (lt <= 0 || lt >= 1) {
          cl.mesh.visible = false;
          continue;
        }
        cl.mesh.visible = true;
        cl.mesh.position.set(
          0.66 + cl.vx * lt,
          Math.max(0.04, 0.26 + Math.sin(lt * Math.PI) * cl.height - lt * lt * 0.26),
          -1.96 + cl.vz * lt
        );
        cl.mesh.rotation.set(lt * 5, lt * 3, lt * 4);
      }
    }

    // 6. Distant soaring birds flapping up and down gracefully (hide in night/rain/storm)
    const hideBirds =
      sceneData.timeOfDay === 'night' ||
      sceneData.background === 'night_village' ||
      sceneData.weatherCondition === 'rainy' ||
      sceneData.weatherCondition === 'stormy';
    for (let i = 0; i < this.birds.length; i++) {
      const b = this.birds[i];
      b.group.visible = !hideBirds;
      if (hideBirds) continue;
      const wrappedX = ((b.baseX + globalTime * b.speed + 36) % 72) - 36;
      const flap = Math.sin(globalTime * 7.2 + b.phase) * 0.55;
      b.group.position.set(
        wrappedX,
        b.baseY + Math.sin(globalTime * 1.1 + b.phase) * 0.7,
        b.baseZ
      );
      b.leftWing.rotation.z = -flap;
      b.rightWing.rotation.z = flap;
    }

    // 6b. Animate dynamic water shimmer & campfire flicker
    if (this.waterGroup.visible) {
      this.waterMesh.position.y = 0.06 + Math.sin(globalTime * 1.6) * 0.03;
    }
    if (this.campfireRig.group.visible) {
      const cfScale = Math.max(0.001, animState?.campfireAppear ?? 1);
      this.campfireRig.group.scale.setScalar(cfScale);
      const lvl = Math.max(0.05, campfireLevel);
      const flicker = (0.92 + Math.sin(globalTime * 14) * 0.14) * lvl;
      this.campfireRig.flameOuter.visible = campfireLevel > 0.04;
      this.campfireRig.flameInner.visible = campfireLevel > 0.04;
      this.campfireRig.flameOuter.scale.set(0.5 + 0.5 * lvl, flicker, 0.5 + 0.5 * lvl);
      this.campfireRig.flameInner.scale.set(
        0.5 + 0.5 * lvl,
        (0.9 + Math.cos(globalTime * 18) * 0.16) * lvl,
        0.5 + 0.5 * lvl
      );
      const isNightFire =
        sceneData.background === 'night_village' ||
        sceneData.timeOfDay === 'night' ||
        sceneData.timeOfDay === 'dusk';
      this.campfireRig.light.intensity = (isNightFire ? 12 : 5) * campfireLevel;
    }

    // 7. Gentle floating leaves, fireflies, rain
    const showLeaves =
      sceneData.weather === 'leaves' ||
      sceneData.weather === 'sunbeams' ||
      sceneData.weatherCondition === 'breezy';
    this.leafMesh.visible = showLeaves;
    if (showLeaves) {
      for (let i = 0; i < this.leafData.length; i++) {
        const l = this.leafData[i];
        const cycle = (globalTime * l.speed * 0.22 + l.phase) % 1;
        const ly = 5.8 - cycle * 6.0;
        const lx = l.x + Math.sin(globalTime * 1.8 + l.phase) * 0.58;
        this._dummy.position.set(lx, ly, l.z);
        this._dummy.rotation.set(
          globalTime * 1.8 + l.phase,
          globalTime * 1.4,
          Math.sin(globalTime * 2.6 + l.phase) * 0.75
        );
        this._dummy.scale.setScalar(1);
        this._dummy.updateMatrix();
        this.leafMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.leafMesh.instanceMatrix.needsUpdate = true;
    }

    this.fireflyPoints.visible =
      sceneData.weather === 'fireflies' ||
      sceneData.weather === 'sparkles' ||
      sceneData.background === 'night_village' ||
      sceneData.timeOfDay === 'night' ||
      sceneData.timeOfDay === 'dusk' ||
      sceneData.mood === 'magical';
    if (this.fireflyPoints.visible) {
      this.fireflyPoints.position.y = Math.sin(globalTime * 1.4) * 0.26;
      (this.fireflyPoints.material as THREE.PointsMaterial).opacity =
        0.55 + Math.abs(Math.sin(globalTime * 2.4)) * 0.45;
    }

    this.rainLines.visible =
      sceneData.weather === 'rain' ||
      sceneData.weatherCondition === 'rainy' ||
      sceneData.weatherCondition === 'stormy';
    if (this.rainLines.visible) {
      this.rainLines.position.y = -((globalTime * 11) % 3.5);
    }

    this.renderer.render(this.scene, this.camera);
    return this.canvas;
  }

  public dispose() {
    for (const slot of this.charSlots) {
      slot.texture.dispose();
    }
    this.buyerSlot.texture.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
  }
}
