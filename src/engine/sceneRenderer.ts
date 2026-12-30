import {
  ActiveBuyerState,
  BackgroundId,
  BuyerSalePhase,
  CAMERA_TRANSITION_SEC,
  CameraShot,
  CaptionChunk,
  CharacterEmote,
  CharacterStyle,
  detectSaleItemFromScene,
  getEffectiveBuyerCount,
  LocationType,
  MIN_SHOT_HOLD_SEC,
  ObjectTransition,
  SaleItemKind,
  SCENE_CROSSFADE_SEC,
  shouldShowBuyers,
  StoryProject,
  StoryScene,
  TimeOfDay,
  WeatherCondition,
} from '../types/story';
import { ThreeStoryWorld, WorldAnimState } from './threeWorld';
import {
  resolveSemanticLocation,
  resolveSemanticTime,
} from './scenePlanner';

export const CANVAS_WIDTH = 720;
export const CANVAS_HEIGHT = 1280;

export interface ActiveSceneInfo {
  scene: StoryScene;
  sceneIndex: number;
  localTime: number;
  sceneProgress: number;
  activeCaption: string;
  activeChunk: CaptionChunk | null;
  activeChunkIndex: number;
  chunkProgress: number;
  captionPopProgress: number;
  prevScene: StoryScene | null;
}

let worldInstance: ThreeStoryWorld | null = null;
let crossfadeCanvas: HTMLCanvasElement | null = null;
let crossfadeCtx: CanvasRenderingContext2D | null = null;

function getThreeWorld(): ThreeStoryWorld {
  if (!worldInstance) {
    worldInstance = new ThreeStoryWorld();
  }
  return worldInstance;
}

function getCrossfadeBuffer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  if (!crossfadeCanvas) {
    crossfadeCanvas = document.createElement('canvas');
    crossfadeCanvas.width = CANVAS_WIDTH;
    crossfadeCanvas.height = CANVAS_HEIGHT;
    crossfadeCtx = crossfadeCanvas.getContext('2d');
  }
  if (!crossfadeCtx) return null;
  return { canvas: crossfadeCanvas, ctx: crossfadeCtx };
}

export function disposeThreeWorld(): void {
  if (worldInstance) {
    worldInstance.dispose();
    worldInstance = null;
  }
}

export const END_CARD_DURATION_SEC = 3.0;

export function getStoryDuration(project: StoryProject): number {
  return project.scenes.reduce((acc, s) => acc + Math.max(0.5, s.durationSec), 0);
}

export function getTotalDuration(project: StoryProject): number {
  return getStoryDuration(project) + (project.isFinalPart ? 0 : END_CARD_DURATION_SEC);
}

export function getNextPartNumber(partLabel: string): number {
  const match = String(partLabel || '').match(/\d+/);
  const current = match ? parseInt(match[0], 10) : 1;
  return (Number.isFinite(current) && current > 0 ? current : 1) + 1;
}

export function getActiveSceneAtTime(project: StoryProject, timeSec: number): ActiveSceneInfo {
  const scenes = project.scenes;
  if (scenes.length === 0) {
    throw new Error('Project has no scenes');
  }

  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const dur = Math.max(0.5, scene.durationSec);
    if (timeSec < cursor + dur || i === scenes.length - 1) {
      const localTime = Math.max(0, Math.min(dur, timeSec - cursor));
      const sceneProgress = localTime / dur;

      let activeCaption = scene.caption;
      let activeChunk: CaptionChunk | null = null;
      let activeChunkIndex = -1;
      let chunkProgress = sceneProgress;
      let captionPopProgress = 1;

      if (scene.captionChunks && scene.captionChunks.length > 0) {
        let chosenIdx = scene.captionChunks.findIndex(
          (c) => localTime >= c.startSec && localTime <= c.endSec
        );
        if (chosenIdx < 0) {
          chosenIdx =
            localTime >= scene.captionChunks[scene.captionChunks.length - 1].endSec
              ? scene.captionChunks.length - 1
              : 0;
        }
        const chosen = scene.captionChunks[chosenIdx];
        activeCaption = chosen.text;
        activeChunk = chosen;
        activeChunkIndex = chosenIdx;
        const cDur = Math.max(0.1, chosen.endSec - chosen.startSec);
        chunkProgress = Math.max(0, Math.min(1, (localTime - chosen.startSec) / cDur));
        const sinceStart = Math.max(0, localTime - chosen.startSec);
        captionPopProgress = Math.min(1, sinceStart / 0.16);
      } else {
        captionPopProgress = Math.min(1, localTime / 0.18);
      }

      return {
        scene,
        sceneIndex: i,
        localTime,
        sceneProgress,
        activeCaption,
        activeChunk,
        activeChunkIndex,
        chunkProgress,
        captionPopProgress,
        prevScene: i > 0 ? scenes[i - 1] : null,
      };
    }
    cursor += dur;
  }

  const last = scenes[scenes.length - 1];
  const lastChunkIdx =
    last.captionChunks && last.captionChunks.length > 0 ? last.captionChunks.length - 1 : -1;
  const lastChunk = lastChunkIdx >= 0 ? last.captionChunks![lastChunkIdx] : null;
  return {
    scene: last,
    sceneIndex: scenes.length - 1,
    localTime: last.durationSec,
    sceneProgress: 1,
    activeCaption: last.caption,
    activeChunk: lastChunk,
    activeChunkIndex: lastChunkIdx,
    chunkProgress: 1,
    captionPopProgress: 1,
    prevScene: scenes.length > 1 ? scenes[scenes.length - 2] : null,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawPartBadge(ctx: CanvasRenderingContext2D, label: string) {
  const text = label.trim().toUpperCase();
  if (!text) return;

  ctx.save();
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  const metrics = ctx.measureText(text);
  const padX = 28;
  const badgeW = Math.max(150, metrics.width + padX * 2);
  const badgeH = 54;
  const x = (CANVAS_WIDTH - badgeW) / 2;
  const y = 112;

  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;

  const grad = ctx.createLinearGradient(x, y, x, y + badgeH);
  grad.addColorStop(0, '#dc2b38');
  grad.addColorStop(1, '#b71926');
  ctx.fillStyle = grad;
  drawRoundedRect(ctx, x, y, badgeW, badgeH, badgeH / 2);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_WIDTH / 2, y + badgeH / 2 + 1.5);
  ctx.restore();
}

function wrapCaptionLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  popProgress: number,
  feetYRatio = 0.74
) {
  const clean = text.trim();
  if (!clean) return;

  ctx.save();
  const scale = 0.88 + 0.12 * (1 - Math.pow(1 - popProgress, 3));

  ctx.font = '800 48px "Plus Jakarta Sans", "Fredoka", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  const lines = wrapCaptionLines(ctx, clean, CANVAS_WIDTH - 92);
  const lineHeight = 56;
  const totalTextHeight = lines.length * lineHeight;
  const strokePad = 10;
  const halfBlock = totalTextHeight * 0.5 + strokePad;

  // Always place caption cleanly BELOW the lowest visible character's feet & market counter
  const feetY = Math.max(CANVAS_HEIGHT * 0.55, Math.min(CANVAS_HEIGHT * 0.84, feetYRatio * CANVAS_HEIGHT));
  const minCenterBelowFeet = feetY + halfBlock + 26;
  const maxCenterInFrame = CANVAS_HEIGHT - halfBlock - 22;
  const yCenter = Math.max(
    CANVAS_HEIGHT * 0.82,
    Math.min(maxCenterInFrame, minCenterBelowFeet)
  );

  ctx.translate(CANVAS_WIDTH / 2, yCenter);
  ctx.scale(scale, scale);

  const startY = -((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * lineHeight;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.strokeStyle = '#0d0d0d';
    ctx.lineWidth = 14;
    ctx.strokeText(line, 0, y);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(line, 0, y);
  });

  ctx.restore();
}

function applySepiaFlashback(ctx: CanvasRenderingContext2D, strength: number) {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.005) return;

  ctx.save();
  // Step 1: Desaturate into warm sepia tone reliably across live & offline WebGL-to-2D compositing
  ctx.globalAlpha = 0.85 * s;
  ctx.globalCompositeOperation = 'color';
  ctx.fillStyle = '#8b6331';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Step 2: Soft nostalgic amber multiply tint
  ctx.globalAlpha = 0.34 * s;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#d4a66a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Step 3: Gentle warm film fade highlight
  ctx.globalAlpha = 0.09 * s;
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = '#f5dfb8';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Step 4: Soft vintage brown edge vignette (stays behind badge and captions)
  ctx.globalAlpha = 0.58 * s;
  ctx.globalCompositeOperation = 'source-over';
  const rad = ctx.createRadialGradient(
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT * 0.45,
    CANVAS_WIDTH * 0.28,
    CANVAS_WIDTH / 2,
    CANVAS_HEIGHT * 0.48,
    CANVAS_HEIGHT * 0.62
  );
  rad.addColorStop(0, 'rgba(62, 38, 16, 0)');
  rad.addColorStop(1, 'rgba(54, 30, 10, 0.82)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.restore();
}

function drawEndCard(
  ctx: CanvasRenderingContext2D,
  partLabel: string,
  fadeProgress: number
) {
  const f = Math.max(0, Math.min(1, fadeProgress));
  const eased = 1 - Math.pow(1 - f, 3);
  const nextPart = getNextPartNumber(partLabel);

  ctx.save();
  // Warm dark cinematic dim over the final frame
  ctx.fillStyle = `rgba(10, 10, 14, ${0.76 * eased})`;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle decorative golden line above & below
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT * 0.48;
  const scale = 0.92 + 0.08 * eased;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.globalAlpha = eased;

  const lineW = 180 * eased;
  ctx.strokeStyle = 'rgba(245, 184, 46, 0.75)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-lineW / 2, -96);
  ctx.lineTo(lineW / 2, -96);
  ctx.moveTo(-lineW / 2, 108);
  ctx.lineTo(lineW / 2, 108);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Main "ITUTULOY..." headline
  ctx.font = '900 74px "Plus Jakarta Sans", "Fredoka", system-ui, sans-serif';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 14;
  ctx.strokeText('ITUTULOY...', 0, -24);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#f5b82e';
  ctx.fillText('ITUTULOY...', 0, -24);

  // Subtitle: "Abangan ang PART N"
  ctx.font = '800 42px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 10;
  ctx.strokeText(`Abangan ang PART ${nextPart}`, 0, 52);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Abangan ang PART ${nextPart}`, 0, 52);

  ctx.restore();
}

function pickProduceColor(text: string): string {
  const lower = text.toLowerCase();
  if (/bread|tinapay|loaf|loaves|pan\b|bun/.test(lower)) return '#d99242';
  if (/fish|isda|bangus|tilapia/.test(lower)) return '#7cb2d1';
  if (/apple|mansanas|tomato|kamatis|berry|berries|strawberry/.test(lower)) return '#e04c3d';
  if (/banana|saging|corn|mais|lemon/.test(lower)) return '#f2cf43';
  if (/flower|bulaklak|rose|petal/.test(lower)) return '#f56b89';
  if (/rice|palay|bigas|grain/.test(lower)) return '#edd48c';
  if (/coin|gold|ginto|barya|treasure/.test(lower)) return '#ffd43b';
  if (/vegetable|gulay|leaf|leaves|dahon|herb/.test(lower)) return '#66b849';
  return '#ffd42b';
}

function easeInOutSmooth(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function applyTransitionToState(
  state: WorldAnimState,
  tr: ObjectTransition,
  progress: number
): void {
  if (!tr || tr.type === 'none' || !tr.target) return;
  const target = tr.target.toLowerCase().replace(/mango\s+trees?|puno\s+ng\s+mangga/g, '');
  const p = easeInOutSmooth(progress);

  const isChest = /chest|box|baul|treasure|kayamanan|crate\s*of\s*gold|coffer/.test(target);
  const isFire = /fire|campfire|apoy|siga|flame|bonfire|stove|kalan/.test(target);
  const isLantern = /lantern|lamp|parol|lampara|ilaw|gasera|candle|kandila|torch/.test(target);
  const isFlower = /flower|bulaklak|garden|hardin|blossom|plant|halaman/.test(target);
  const isWell = /\bwell\b|balon/.test(target);
  const isBoat = /boat|bangka|canoe|ship/.test(target);
  const isBasketOrGoods =
    /basket|kaing|bayong|mango|mangga|fruit|prutas|paninda|goods|bread|tinapay|fish|isda|harvest|ani|sack|sako|bag|crate|food|pagkain/.test(
      target
    ) ||
    ((tr.type === 'fill_to_empty' || tr.type === 'empty_to_fill') &&
      !isChest &&
      !isFire &&
      !isLantern &&
      !isFlower &&
      !isWell &&
      !isBoat);

  if (isBasketOrGoods && (tr.type === 'fill_to_empty' || tr.type === 'empty_to_fill')) {
    state.showGoodsBasket = true;
    state.basketItemColor = pickProduceColor(target);
    state.basketFill = tr.type === 'fill_to_empty' ? 1 - p : p;
  } else if (isBasketOrGoods && (tr.type === 'appear' || tr.type === 'disappear')) {
    state.showGoodsBasket = true;
    state.basketItemColor = pickProduceColor(target);
    state.basketAppear = tr.type === 'appear' ? p : 1 - p;
  } else if (isChest) {
    if (tr.type === 'closed_to_open') state.chestOpen = p;
    else if (tr.type === 'open_to_closed') state.chestOpen = 1 - p;
    else if (tr.type === 'fill_to_empty') state.chestCoinsFill = 1 - p;
    else if (tr.type === 'empty_to_fill') state.chestCoinsFill = p;
    else if (tr.type === 'appear') state.treasureAppear = p;
    else if (tr.type === 'disappear') state.treasureAppear = 1 - p;
  } else if (isFire) {
    if (tr.type === 'dim_to_bright') state.campfireLevel = p;
    else if (tr.type === 'bright_to_dim') state.campfireLevel = 1 - p;
    else if (tr.type === 'appear') state.campfireAppear = p;
    else if (tr.type === 'disappear') state.campfireAppear = 1 - p;
  } else if (isLantern) {
    if (tr.type === 'dim_to_bright') state.lanternLevel = p;
    else if (tr.type === 'bright_to_dim') state.lanternLevel = 1 - p;
    else if (tr.type === 'appear') state.lanternPostAppear = p;
    else if (tr.type === 'disappear') state.lanternPostAppear = 1 - p;
  } else if (isFlower) {
    if (tr.type === 'empty_to_fill' || tr.type === 'appear') state.flowerBloom = p;
    else if (tr.type === 'fill_to_empty' || tr.type === 'disappear') state.flowerBloom = 1 - p;
  } else if (isWell) {
    if (tr.type === 'appear') state.wellAppear = p;
    else if (tr.type === 'disappear') state.wellAppear = 1 - p;
  } else if (isBoat) {
    if (tr.type === 'appear') state.boatAppear = p;
    else if (tr.type === 'disappear') state.boatAppear = 1 - p;
  }
}

function resolveTimelineState(
  project: StoryProject,
  sceneIndex: number,
  activeChunkIndex: number,
  chunkProgress: number
): {
  resolvedLocation?: string;
  resolvedLocationType?: LocationType;
  resolvedTimeOfDay?: TimeOfDay;
  resolvedWeatherCondition?: WeatherCondition;
  animState: WorldAnimState;
} {
  const animState: WorldAnimState = {
    basketFill: 1,
    basketItemColor: '#ffd42b',
    showGoodsBasket: false,
    chestOpen: 0,
    chestCoinsFill: 1,
    campfireLevel: 1,
    lanternLevel: 1,
    flowerBloom: 1,
    basketAppear: 1,
    treasureAppear: 1,
    campfireAppear: 1,
    lanternPostAppear: 1,
    flowersAppear: 1,
    wellAppear: 1,
    boatAppear: 1,
  };

  let resolvedLocation: string | undefined;
  let resolvedLocationType: LocationType | undefined;
  let resolvedTimeOfDay: TimeOfDay | undefined;
  let resolvedWeatherCondition: WeatherCondition | undefined;

  for (let sIdx = 0; sIdx <= sceneIndex; sIdx++) {
    const sc = project.scenes[sIdx];
    const chunks = sc.captionChunks || [];
    const maxC = sIdx === sceneIndex ? activeChunkIndex : chunks.length - 1;
    if (chunks.length === 0) {
      if (resolvedLocation === undefined) resolvedLocation = sc.location;
      if (resolvedLocationType === undefined) resolvedLocationType = sc.locationType;
      if (resolvedTimeOfDay === undefined) resolvedTimeOfDay = sc.timeOfDay;
      if (resolvedWeatherCondition === undefined) resolvedWeatherCondition = sc.weatherCondition;
      continue;
    }

    for (let cIdx = 0; cIdx <= maxC; cIdx++) {
      const ch = chunks[cIdx];
      const cue = ch?.visualCue;
      const isCurrent = sIdx === sceneIndex && cIdx === activeChunkIndex;
      const isFirstGlobal = sIdx === 0 && cIdx === 0;

      if (cue) {
        if (isFirstGlobal || cue.mentionsLocation !== false || resolvedLocation === undefined) {
          resolvedLocation = cue.location || sc.location;
          resolvedLocationType = cue.locationType || sc.locationType;
        }
        if (isFirstGlobal || cue.mentionsTime !== false || resolvedTimeOfDay === undefined) {
          resolvedTimeOfDay = cue.timeOfDay || sc.timeOfDay;
        }
        if (isFirstGlobal || cue.mentionsWeather !== false || resolvedWeatherCondition === undefined) {
          resolvedWeatherCondition = cue.weatherCondition || sc.weatherCondition;
        }

        if (cue.importantObjects && cue.importantObjects.length > 0 && animState.basketItemColor === '#ffd42b') {
          animState.basketItemColor = pickProduceColor(cue.importantObjects.join(' '));
        }

        if (cue.objectTransition && cue.objectTransition.type !== 'none') {
          applyTransitionToState(animState, cue.objectTransition, isCurrent ? chunkProgress : 1);
        }
      } else {
        if (isFirstGlobal || resolvedLocation === undefined) {
          resolvedLocation = sc.location;
          resolvedLocationType = sc.locationType;
        }
        if (isFirstGlobal || resolvedTimeOfDay === undefined) {
          resolvedTimeOfDay = sc.timeOfDay;
        }
        if (isFirstGlobal || resolvedWeatherCondition === undefined) {
          resolvedWeatherCondition = sc.weatherCondition;
        }
      }
    }
  }

  return {
    resolvedLocation,
    resolvedLocationType,
    resolvedTimeOfDay,
    resolvedWeatherCondition,
    animState,
  };
}

const SOLD_OUT_LINE_RE = /\b(naubos|ubos|laking\s+gulat|ran\s+out|sold\s+out|all\s+gone|empty|no\s+more)\b/i;

function resolveBuyerSaleTimeline(
  project: StoryProject,
  sceneIndex: number,
  clampedTimeSec: number
): {
  isSellingRun: boolean;
  activeBuyer: ActiveBuyerState | null;
  saleBasketFill: number | null;
  saleItem: { kind: SaleItemKind; color: string; label: string } | null;
} {
  const scenes = project.scenes;
  const currentScene = scenes[sceneIndex];
  if (!currentScene || !shouldShowBuyers(currentScene)) {
    return { isSellingRun: false, activeBuyer: null, saleBasketFill: null, saleItem: null };
  }

  const totalBuyers = getEffectiveBuyerCount(currentScene);
  if (totalBuyers <= 0) {
    return { isSellingRun: false, activeBuyer: null, saleBasketFill: null, saleItem: null };
  }

  // Build global scene start times
  const sceneStarts: number[] = [];
  let cursor = 0;
  for (let i = 0; i < scenes.length; i++) {
    sceneStarts.push(cursor);
    cursor += Math.max(0.5, scenes[i].durationSec);
  }

  // Group contiguous selling scenes so buyers flow naturally across e.g. "brought to market" -> "sold out"
  let runStart = sceneIndex;
  let runEnd = sceneIndex;
  while (runStart > 0 && shouldShowBuyers(scenes[runStart - 1])) runStart--;
  while (runEnd < scenes.length - 1 && shouldShowBuyers(scenes[runEnd + 1])) runEnd++;

  const runStartSec = sceneStarts[runStart];
  const runEndSec = sceneStarts[runEnd] + Math.max(0.5, scenes[runEnd].durationSec);

  // Detect item being sold (works for mangoes, bread, fish, flowers, fruit, rice, veggies, or generic goods)
  let saleItem = detectSaleItemFromScene(currentScene);
  if (saleItem.kind === 'parcel') {
    for (let s = runStart; s <= runEnd; s++) {
      const candidate = detectSaleItemFromScene(scenes[s]);
      if (candidate.kind !== 'parcel') {
        saleItem = candidate;
        break;
      }
    }
  }

  // Find earliest "naubos" / sold-out / fill_to_empty line inside the selling run
  let salesEndSec = runEndSec;
  outer: for (let s = runStart; s <= runEnd; s++) {
    const sc = scenes[s];
    const chunks = sc.captionChunks || [];
    for (let c = 0; c < chunks.length; c++) {
      const ch = chunks[c];
      const isSoldOutLine =
        ch.visualCue?.objectTransition?.type === 'fill_to_empty' ||
        SOLD_OUT_LINE_RE.test(ch.text || '');
      if (isSoldOutLine) {
        const lineStartGlobal = sceneStarts[s] + Math.max(0, ch.startSec || 0);
        // Finish all sales and leave basket completely empty slightly BEFORE this line begins
        salesEndSec = Math.max(runStartSec + 0.9, lineStartGlobal - 0.08);
        break outer;
      }
    }
  }

  // If the current line is at or past the sold-out deadline, basket is empty & buyers have left
  if (clampedTimeSec >= salesEndSec) {
    return {
      isSellingRun: true,
      activeBuyer: null,
      saleBasketFill: 0,
      saleItem,
    };
  }

  const windowDur = Math.max(0.9, salesEndSec - runStartSec);
  const elapsed = Math.max(0, clampedTimeSec - runStartSec);
  const slotDur = windowDur / totalBuyers;
  const buyerIndex = Math.min(totalBuyers - 1, Math.floor(elapsed / slotDur));
  const localProgress = Math.max(0, Math.min(1, (elapsed - buyerIndex * slotDur) / slotDur));

  let phase: BuyerSalePhase;
  let phaseProgress: number;
  if (localProgress < 0.30) {
    phase = 'walk_in';
    phaseProgress = localProgress / 0.30;
  } else if (localProgress < 0.50) {
    phase = 'pay';
    phaseProgress = (localProgress - 0.30) / 0.20;
  } else if (localProgress < 0.72) {
    phase = 'receive';
    phaseProgress = (localProgress - 0.50) / 0.22;
  } else {
    phase = 'leave';
    phaseProgress = (localProgress - 0.72) / 0.28;
  }

  // Basket empties step-by-step right as each buyer receives their item (hits 0 before "naubos"!)
  const beforeFill = Math.max(0, 1 - buyerIndex / totalBuyers);
  const afterFill = Math.max(0, 1 - (buyerIndex + 1) / totalBuyers);
  let saleBasketFill = beforeFill;
  if (localProgress >= 0.66) {
    saleBasketFill = afterFill;
  } else if (localProgress >= 0.52) {
    const t = easeInOutSmooth((localProgress - 0.52) / 0.14);
    saleBasketFill = beforeFill + (afterFill - beforeFill) * t;
  }

  return {
    isSellingRun: true,
    activeBuyer: {
      buyerIndex,
      totalBuyers,
      phase,
      phaseProgress: Math.max(0, Math.min(1, phaseProgress)),
      localProgress,
      itemKind: saleItem.kind,
      itemColor: saleItem.color,
    },
    saleBasketFill,
    saleItem,
  };
}

function resolveCameraShotTimeline(
  project: StoryProject,
  globalTimeSec: number
): {
  activeShot: CameraShot;
  prevShot: CameraShot;
  shotElapsed: number;
  activeFocusObject?: string;
} {
  let activeShot: CameraShot = project.scenes[0]?.cameraShot || 'wide';
  let prevShot: CameraShot = activeShot;
  let lastChangeTime = 0;
  let activeFocusObject: string | undefined =
    project.scenes[0]?.focusObject || undefined;
  let initialized = false;
  let cursor = 0;

  for (let sIdx = 0; sIdx < project.scenes.length; sIdx++) {
    const sc = project.scenes[sIdx];
    const dur = Math.max(0.5, sc.durationSec);
    const chunks = sc.captionChunks && sc.captionChunks.length > 0 ? sc.captionChunks : [];

    if (chunks.length > 0) {
      for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
        const ch = chunks[cIdx];
        const segStart = cursor + Math.max(0, Math.min(dur, ch.startSec));
        if (segStart > globalTimeSec + 1e-4) {
          return {
            activeShot,
            prevShot,
            shotElapsed: Math.max(0, globalTimeSec - lastChangeTime),
            activeFocusObject,
          };
        }
        const rawShot: CameraShot =
          ch.visualCue?.cameraShot || sc.cameraShot || (sIdx === 0 ? 'wide' : 'medium');
        const focus =
          ch.visualCue?.focusObject || sc.focusObject || ch.visualCue?.objectTransition?.target || undefined;

        if (!initialized) {
          activeShot = rawShot;
          prevShot = rawShot;
          lastChangeTime = segStart;
          activeFocusObject = focus;
          initialized = true;
        } else if (rawShot !== activeShot && segStart - lastChangeTime >= MIN_SHOT_HOLD_SEC - 0.01) {
          // Enforce at least 3.0s hold before transitioning smoothly to a new shot
          prevShot = activeShot;
          activeShot = rawShot;
          lastChangeTime = segStart;
          activeFocusObject = focus;
        } else if (focus) {
          activeFocusObject = focus;
        }
      }
    } else {
      if (cursor > globalTimeSec + 1e-4) {
        return {
          activeShot,
          prevShot,
          shotElapsed: Math.max(0, globalTimeSec - lastChangeTime),
          activeFocusObject,
        };
      }
      const rawShot: CameraShot = sc.cameraShot || (sIdx === 0 ? 'wide' : 'medium');
      const focus = sc.focusObject || undefined;
      if (!initialized) {
        activeShot = rawShot;
        prevShot = rawShot;
        lastChangeTime = cursor;
        activeFocusObject = focus;
        initialized = true;
      } else if (rawShot !== activeShot && cursor - lastChangeTime >= MIN_SHOT_HOLD_SEC - 0.01) {
        prevShot = activeShot;
        activeShot = rawShot;
        lastChangeTime = cursor;
        activeFocusObject = focus;
      } else if (focus) {
        activeFocusObject = focus;
      }
    }
    cursor += dur;
  }

  return {
    activeShot,
    prevShot,
    shotElapsed: Math.max(0, globalTimeSec - lastChangeTime),
    activeFocusObject,
  };
}

function getSceneStartSec(project: StoryProject, sceneIndex: number): number {
  let cursor = 0;
  for (let i = 0; i < sceneIndex && i < project.scenes.length; i++) {
    cursor += Math.max(0.5, project.scenes[i].durationSec);
  }
  return cursor;
}

function renderSingleSceneLayer(
  targetCtx: CanvasRenderingContext2D,
  project: StoryProject,
  clampedTimeSec: number,
  audioLevel: number,
  isEndCard: boolean
): { info: ActiveSceneInfo; feetYRatio: number } {
  const info = getActiveSceneAtTime(project, clampedTimeSec);
  const {
    scene,
    sceneIndex,
    sceneProgress,
    activeChunk,
    activeChunkIndex,
    chunkProgress,
  } = info;

  const {
    resolvedLocation,
    resolvedLocationType,
    resolvedTimeOfDay,
    resolvedWeatherCondition,
    animState,
  } = resolveTimelineState(project, sceneIndex, activeChunkIndex, chunkProgress);

  // Apply the active narration/caption line's visual cue while enforcing cross-line continuity
  const cue = activeChunk?.visualCue;
  const activeText = activeChunk?.text || '';
  const hasExplicitLocInLine = /\b(palengke|pamilihan|talipapa|tiangge|tindahan|nagtitinda|nagbenta|magbenta|market|stall|paaralan|eskwelahan|school|bakuran|hardin|gulayan|yard|garden|loob\s+ng\s+bahay|sala|kusina|kwarto|room|indoors|inside|kalsada|daan|road|pauwi|ilog|river|dagat|beach|bundok|mountain|gubat|forest|lungsod|city|bukid|farm|taniman|magbungkal|nagtanim|bahay)\b/i.test(activeText);

  let effLocType: LocationType =
    resolvedLocationType || cue?.locationType || scene.locationType || 'farm_village';
  if (scene.isSellingScene && (effLocType === 'farm_village' || !effLocType)) {
    effLocType = 'market_town';
  } else if (hasExplicitLocInLine) {
    effLocType = resolveSemanticLocation(activeText, effLocType).locationType;
  } else if (!resolvedLocationType && !cue?.locationType && !scene.locationType) {
    effLocType = resolveSemanticLocation(`${scene.location || ''} ${scene.narration || ''}`, 'farm_village').locationType;
  }

  let effTime = resolvedTimeOfDay || cue?.timeOfDay || scene.timeOfDay;
  if (!effTime || effTime === 'morning') {
    const inferredTime = resolveSemanticTime(`${activeText} ${scene.narration || ''}`, effTime || 'morning');
    if (inferredTime === 'dawn' || !effTime) effTime = inferredTime;
  }
  const effWeatherCond = resolvedWeatherCondition || cue?.weatherCondition || scene.weatherCondition;
  const effLocation = resolvedLocation || cue?.location || scene.location;

  const derivedBg: BackgroundId = effTime === 'night' || effTime === 'dusk'
    ? 'night_village'
    : effTime === 'sunset' || effTime === 'dawn'
      ? 'sunset_farm'
      : effLocType === 'market_town' || effLocType === 'city_street'
        ? 'town_market'
        : effLocType === 'house_inside' || effLocType === 'house_outside' || effLocType === 'hut_home'
          ? 'hut_interior'
          : scene.background;

  const effWeatherFx =
    (effWeatherCond === 'rainy' || effWeatherCond === 'stormy')
      ? 'rain'
      : cue?.weather || scene.weather;

  // Resolve sequential buyer extras animation for selling scenes (any item, editable in Scene Editor)
  const saleInfo = resolveBuyerSaleTimeline(project, sceneIndex, clampedTimeSec);
  if (saleInfo.isSellingRun && saleInfo.saleItem) {
    animState.isSellingScene = true;
    animState.basketItemKind = saleInfo.saleItem.kind;
    animState.basketItemColor = saleInfo.saleItem.color;
    if (saleInfo.saleBasketFill !== null) {
      animState.basketFill = saleInfo.saleBasketFill;
    }
    // Display goods live ON the stall counter, never on a duplicate barrel
    animState.showGoodsBasket = false;
    if (saleInfo.activeBuyer && !isEndCard) {
      animState.activeBuyer = saleInfo.activeBuyer;
    }
  } else {
    animState.isSellingScene = false;
  }

  // Enforce deterministic timeline-wide 3.0s minimum shot hold & 0.85s smooth camera transitions
  const shotInfo = resolveCameraShotTimeline(project, clampedTimeSec);
  let activeShot = shotInfo.activeShot;
  let prevShot = shotInfo.prevShot;
  if (saleInfo.isSellingRun) {
    // Always frame selling scenes with a steady MEDIUM shot showing vendor, counter goods, and buyer!
    activeShot = 'medium';
    prevShot = 'medium';
  }
  const activeFocusObject =
    shotInfo.activeFocusObject || cue?.focusObject || scene.focusObject || cue?.objectTransition?.target || undefined;

  const shotBlend =
    prevShot !== activeShot
      ? Math.max(0, Math.min(1, shotInfo.shotElapsed / CAMERA_TRANSITION_SEC))
      : 1;
  animState.activeShot = activeShot;
  animState.prevShot = prevShot;
  animState.shotBlend = shotBlend;
  if (activeFocusObject) {
    animState.focusObject = activeFocusObject;
  }

  // Resolve single reacting emote timed to the active line (with 0.28s pop-in animation)
  let elapsedOnLine = info.localTime;
  if (scene.captionChunks && scene.captionChunks.length > 0 && activeChunkIndex >= 0) {
    elapsedOnLine = Math.max(0, info.localTime - scene.captionChunks[activeChunkIndex].startSec);
  }
  const activeEmote: CharacterEmote =
    cue?.emote !== undefined ? cue.emote : scene.emote || 'none';
  animState.emote = isEndCard ? 'none' : activeEmote;
  animState.emoteProgress =
    activeEmote !== 'none' ? Math.max(0, Math.min(1, elapsedOnLine / 0.28)) : 1;

  // Resolve sepia flashback flag (line-level cue overrides scene-level toggle)
  const isFlashback =
    typeof cue?.isFlashback === 'boolean' ? cue.isFlashback : Boolean(scene.isFlashback);
  let prevWasFlashback = false;
  if (scene.captionChunks && scene.captionChunks.length > 0 && activeChunkIndex > 0) {
    const pChunk = scene.captionChunks[activeChunkIndex - 1];
    prevWasFlashback =
      typeof pChunk.visualCue?.isFlashback === 'boolean'
        ? pChunk.visualCue.isFlashback
        : Boolean(scene.isFlashback);
  } else if (info.prevScene) {
    const pChunks = info.prevScene.captionChunks || [];
    const lastPrevChunk = pChunks.length > 0 ? pChunks[pChunks.length - 1] : null;
    prevWasFlashback =
      typeof lastPrevChunk?.visualCue?.isFlashback === 'boolean'
        ? lastPrevChunk.visualCue.isFlashback
        : Boolean(info.prevScene.isFlashback);
  }
  const flashbackFade = isFlashback
    ? prevWasFlashback
      ? 1
      : Math.max(0, Math.min(1, elapsedOnLine / 0.35))
    : 0;

  const effectiveScene: StoryScene = {
    ...scene,
    background: cue ? derivedBg : scene.background,
    location: effLocation,
    locationType: effLocType,
    timeOfDay: effTime,
    weatherCondition: effWeatherCond,
    mood: cue?.mood || scene.mood,
    importantObjects:
      cue?.importantObjects && cue.importantObjects.length > 0
        ? cue.importantObjects
        : scene.importantObjects,
    visibleActions:
      cue?.visibleActions && cue.visibleActions.length > 0
        ? cue.visibleActions
        : scene.visibleActions,
    expression: cue?.expression || scene.expression,
    pose: cue?.pose || scene.pose,
    prop: cue?.prop || scene.prop,
    emote: activeEmote,
    isFlashback,
    cameraShot: activeShot,
    ...(activeFocusObject ? { focusObject: activeFocusObject } : {}),
    weather: effWeatherFx,
    sweatDrops: typeof cue?.sweatDrops === 'boolean' ? cue.sweatDrops : scene.sweatDrops,
  };

  const primaryChar = project.characters[0];
  const effectiveChar: CharacterStyle = {
    name: primaryChar?.name || 'Character 1',
    skinTone: primaryChar?.skinTone || '#9e6844',
    shirtColor: primaryChar?.shirtColor || '#4c7ea8',
    shortsColor: primaryChar?.shortsColor || '#5c554c',
    hat: primaryChar?.hat || 'none',
    hasGlasses: Boolean(primaryChar?.hasGlasses),
    hasFreckles: Boolean(primaryChar?.hasFreckles),
    ...(scene.characterOverride || {}),
  };

  // Apply line-level visual cues (pose/expression/prop) to the speaking character only
  if (effectiveScene.characterAppearances && effectiveScene.characterAppearances.length > 0) {
    const speakerIdx = Math.max(
      0,
      effectiveScene.characterAppearances.findIndex((a) => a.isSpeaking)
    );
    effectiveScene.characterAppearances = effectiveScene.characterAppearances.map((app, idx) => {
      if (idx !== speakerIdx) return app;
      const adjustedX =
        saleInfo.isSellingRun ? 0 : app.x;
      const rawProp = cue?.prop || app.prop;
      // Goods are displayed ON the counter during selling scenes — never in the vendor's arms!
      const saleProp =
        saleInfo.isSellingRun && rawProp === 'basket'
          ? 'none'
          : rawProp;
      return {
        ...app,
        x: adjustedX,
        ...(cue
          ? {
              pose: cue.pose || app.pose,
              expression: cue.expression || app.expression,
            }
          : {}),
        prop: saleProp,
      };
    });
  }

  // Render real 3D Three.js scene + flat 2D cutout characters (casting shadows)
  const world = getThreeWorld();
  const webglCanvas = world.render(
    effectiveScene,
    effectiveChar,
    clampedTimeSec,
    sceneProgress,
    isEndCard ? 0 : audioLevel,
    animState,
    project.characters
  );

  targetCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  targetCtx.drawImage(webglCanvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Apply sepia flashback grading ONLY to the 3D scene so badge and captions stay crisp and clear
  if (flashbackFade > 0.005) {
    applySepiaFlashback(targetCtx, flashbackFade);
  }

  return { info, feetYRatio: world.getLastFeetYRatio() };
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  project: StoryProject,
  timeSec: number,
  audioLevel: number
): ActiveSceneInfo {
  const storyDuration = getStoryDuration(project);
  const isEndCard = !project.isFinalPart && timeSec >= storyDuration;
  const endCardElapsed = isEndCard ? Math.max(0, timeSec - storyDuration) : 0;
  const endCardFade = isEndCard ? Math.min(1, endCardElapsed / 0.45) : 0;
  const clampedTimeSec = isEndCard ? Math.max(0, storyDuration - 0.001) : timeSec;

  const peekInfo = getActiveSceneAtTime(project, clampedTimeSec);
  const canCrossfade =
    !isEndCard &&
    peekInfo.sceneIndex > 0 &&
    peekInfo.localTime < SCENE_CROSSFADE_SEC;

  let crossfadeBuffer: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null;
  let crossfadeAlpha = 0;

  // Render outgoing scene first into offscreen buffer so incoming scene stays active on worldInstance
  if (canCrossfade) {
    crossfadeBuffer = getCrossfadeBuffer();
    if (crossfadeBuffer) {
      const prevEndSec = Math.max(0, getSceneStartSec(project, peekInfo.sceneIndex) - 0.001);
      renderSingleSceneLayer(crossfadeBuffer.ctx, project, prevEndSec, 0, false);
      crossfadeAlpha = 1 - easeInOutSmooth(peekInfo.localTime / SCENE_CROSSFADE_SEC);
    }
  }

  const { info, feetYRatio } = renderSingleSceneLayer(
    ctx,
    project,
    clampedTimeSec,
    audioLevel,
    isEndCard
  );

  if (crossfadeBuffer && crossfadeAlpha > 0.005) {
    ctx.save();
    ctx.globalAlpha = crossfadeAlpha;
    ctx.drawImage(crossfadeBuffer.canvas, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }

  // Subtle bottom contrast gradient so outlined captions stay crisp against bright dirt path
  const vig = ctx.createLinearGradient(0, CANVAS_HEIGHT * 0.64, 0, CANVAS_HEIGHT);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, CANVAS_HEIGHT * 0.64, CANVAS_WIDTH, CANVAS_HEIGHT * 0.36);

  if (isEndCard) {
    drawEndCard(ctx, project.partLabel, endCardFade);
  } else {
    // Red PART badge centered at top (untouched by sepia & crossfade)
    drawPartBadge(ctx, project.partLabel);

    // Bold outlined viral captions strictly below character feet (untouched by sepia & crossfade)
    drawCaption(ctx, info.activeCaption, info.captionPopProgress, feetYRatio);
  }

  return info;
}
