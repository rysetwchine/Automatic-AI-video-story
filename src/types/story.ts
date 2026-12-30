export type LocationType =
  | 'farm_village'
  | 'yard'
  | 'market_town'
  | 'house_inside'
  | 'house_outside'
  | 'hut_home'
  | 'road'
  | 'riverbank'
  | 'school'
  | 'mountain_trail'
  | 'forest'
  | 'coastal_beach'
  | 'meadow'
  | 'city_street';

export const LOCATION_TYPE_LABELS: Record<LocationType, string> = {
  farm_village: 'Farm / Field',
  yard: 'Yard / Garden',
  market_town: 'Market (Palengke)',
  house_inside: 'House (Inside)',
  house_outside: 'House (Outside)',
  hut_home: 'House (Outside)',
  road: 'Road',
  riverbank: 'Riverbank',
  school: 'School',
  mountain_trail: 'Mountain',
  forest: 'Forest',
  coastal_beach: 'Beach',
  meadow: 'Meadow / Yard',
  city_street: 'City Street',
};

export const LOCATION_TYPE_LIST: LocationType[] = [
  'farm_village',
  'yard',
  'market_town',
  'house_inside',
  'house_outside',
  'road',
  'riverbank',
  'school',
  'mountain_trail',
  'forest',
  'coastal_beach',
  'city_street',
];

export type TimeOfDay =
  | 'dawn'
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'sunset'
  | 'dusk'
  | 'night';

export type WeatherCondition =
  | 'sunny'
  | 'clear'
  | 'breezy'
  | 'cloudy'
  | 'foggy'
  | 'rainy'
  | 'stormy'
  | 'starry';

export type SceneMood =
  | 'cheerful'
  | 'peaceful'
  | 'hopeful'
  | 'warm'
  | 'tired'
  | 'sad'
  | 'dramatic'
  | 'mysterious'
  | 'exciting'
  | 'magical';

export type BackgroundId =
  | 'village_farm'
  | 'sunset_farm'
  | 'hut_interior'
  | 'town_market'
  | 'night_village';

export type CharacterExpression =
  | 'tired'
  | 'happy'
  | 'talking'
  | 'surprised'
  | 'sad'
  | 'determined'
  | 'sleeping';

export type CharacterPose =
  | 'digging'
  | 'planting'
  | 'harvesting'
  | 'selling'
  | 'buying'
  | 'walking'
  | 'running'
  | 'carrying'
  | 'sitting'
  | 'eating'
  | 'sleeping'
  | 'crying'
  | 'talking'
  | 'waving'
  | 'idle'
  | 'thinking'
  | 'celebrating'
  | 'pointing';

export const CHARACTER_ACTION_LIST: CharacterPose[] = [
  'digging',
  'planting',
  'harvesting',
  'selling',
  'buying',
  'walking',
  'running',
  'carrying',
  'sitting',
  'eating',
  'sleeping',
  'crying',
  'talking',
  'waving',
  'idle',
  'thinking',
  'celebrating',
  'pointing',
];

export type CharacterProp =
  | 'shovel'
  | 'basket'
  | 'bag'
  | 'backpack'
  | 'book'
  | 'lantern'
  | 'broom'
  | 'coin'
  | 'seedling'
  | 'food'
  | 'water_can'
  | 'none';

export const CHARACTER_PROP_LIST: CharacterProp[] = [
  'shovel',
  'basket',
  'bag',
  'backpack',
  'book',
  'lantern',
  'broom',
  'coin',
  'seedling',
  'food',
  'water_can',
  'none',
];

export type CharacterHat = 'straw' | 'cap' | 'none';

export type CameraMotion =
  | 'zoom_in'
  | 'zoom_out'
  | 'pan_left'
  | 'pan_right'
  | 'static';

export type CameraShot =
  | 'wide'
  | 'medium'
  | 'close_up'
  | 'over_the_shoulder'
  | 'object_close_up';

export const CAMERA_SHOT_LABELS: Record<CameraShot, string> = {
  wide: 'Wide Shot',
  medium: 'Medium Shot',
  close_up: 'Close-Up',
  over_the_shoulder: 'Over-the-Shoulder',
  object_close_up: 'Object Close-Up',
};

export const CAMERA_SHOT_LIST: CameraShot[] = [
  'wide',
  'medium',
  'close_up',
  'over_the_shoulder',
  'object_close_up',
];

export type WeatherEffect =
  | 'leaves'
  | 'fireflies'
  | 'sparkles'
  | 'rain'
  | 'sunbeams'
  | 'none';

export type SfxId =
  | 'none'
  | 'birds'
  | 'shovel_dig'
  | 'footsteps'
  | 'chime'
  | 'pop'
  | 'sigh'
  | 'gasp'
  | 'rooster'
  | 'coin'
  | 'applause'
  | 'night_crickets';

export type MusicPresetId =
  | 'none'
  | 'morning_acoustic'
  | 'playful_folk'
  | 'emotional_piano'
  | 'village_breeze'
  | 'night_lullaby';

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type ObjectTransitionType =
  | 'none'
  | 'fill_to_empty'
  | 'empty_to_fill'
  | 'closed_to_open'
  | 'open_to_closed'
  | 'dim_to_bright'
  | 'bright_to_dim'
  | 'appear'
  | 'disappear';

export interface ObjectTransition {
  target: string;
  type: ObjectTransitionType;
  fromState?: string;
  toState?: string;
  description?: string;
}

export type CharacterEmote =
  | 'question'
  | 'exclamation'
  | 'heart'
  | 'lightbulb'
  | 'sweat'
  | 'none';

export const CHARACTER_EMOTE_LABELS: Record<CharacterEmote, string> = {
  none: 'None',
  question: 'Question (?)',
  exclamation: 'Exclamation (!)',
  heart: 'Heart',
  lightbulb: 'Lightbulb',
  sweat: 'Sweat',
};

export const CHARACTER_EMOTE_LIST: CharacterEmote[] = [
  'none',
  'question',
  'exclamation',
  'heart',
  'lightbulb',
  'sweat',
];

export interface LineVisualCue {
  location: string;
  locationType: LocationType;
  timeOfDay: TimeOfDay;
  weatherCondition: WeatherCondition;
  mood: SceneMood;
  importantObjects: string[];
  visibleActions: string[];
  mentionsLocation?: boolean;
  mentionsTime?: boolean;
  mentionsWeather?: boolean;
  objectTransition?: ObjectTransition;
  expression?: CharacterExpression;
  pose?: CharacterPose;
  prop?: CharacterProp;
  emote?: CharacterEmote;
  isFlashback?: boolean;
  weather?: WeatherEffect;
  sweatDrops?: boolean;
  cameraShot?: CameraShot;
  focusObject?: string;
}

export interface CaptionChunk {
  text: string;
  startSec: number;
  endSec: number;
  visualCue?: LineVisualCue;
}

export type CharacterGender = 'male' | 'female';
export type CharacterAge = 'adult' | 'child';
export type CharacterHairStyle =
  | 'short'
  | 'long'
  | 'ponytail'
  | 'buns'
  | 'pigtails'
  | 'bob'
  | 'curly'
  | 'spiky';
export type CharacterClothesStyle =
  | 'shirt'
  | 'tunic'
  | 'dress'
  | 'blouse_skirt'
  | 'overalls'
  | 'vest';

export interface CharacterDefinition {
  id: string;
  name: string;
  gender: CharacterGender;
  age: CharacterAge;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  clothes: string;
  shirtColor: string;
  shortsColor: string;
  accessories: string[];
  hasGlasses: boolean;
  hasFreckles: boolean;
  hat: CharacterHat;
}

export interface CharacterAppearance {
  characterId: string;
  x: number; // -0.35 to 0.35 horizontal offset
  scale: number; // 0.65 to 1.15
  pose: CharacterPose;
  expression: CharacterExpression;
  prop: CharacterProp;
  isSpeaking: boolean;
}

/** @deprecated Legacy single-character format kept only for migrating old saved projects */
export interface CharacterStyle {
  skinTone: string;
  shirtColor: string;
  shortsColor: string;
  hat: CharacterHat;
  hasGlasses: boolean;
  hasFreckles: boolean;
  name: string;
}

export interface StorySettingAnalysis {
  worldSummary: string;
  regionStyle: string;
  overallMood: string;
  primaryLocations: string[];
  storyContextNotes?: string;
}

export interface StoryScene {
  id: string;
  title: string;
  narration: string;
  caption: string;
  captionChunks?: CaptionChunk[];
  durationSec: number;
  background: BackgroundId;
  location?: string;
  locationType?: LocationType;
  timeOfDay?: TimeOfDay;
  weatherCondition?: WeatherCondition;
  mood?: SceneMood;
  importantObjects?: string[];
  visibleActions?: string[];
  settingNotes?: string;
  expression: CharacterExpression;
  pose: CharacterPose;
  prop: CharacterProp;
  camera: CameraMotion;
  cameraShot?: CameraShot;
  focusObject?: string;
  emote?: CharacterEmote;
  isFlashback?: boolean;
  weather: WeatherEffect;
  sfx: SfxId;
  sfxDelaySec?: number;
  sweatDrops?: boolean;
  characterX?: number;
  characterScale?: number;
  characterOverride?: Partial<CharacterStyle>;
  characterAppearances?: CharacterAppearance[];
  isSellingScene?: boolean;
  buyersEnabled?: boolean;
  buyerCount?: number;
  saleItem?: string;
}

export type SaleItemKind =
  | 'mango'
  | 'bread'
  | 'fish'
  | 'round_fruit'
  | 'banana'
  | 'flower'
  | 'rice'
  | 'vegetable'
  | 'parcel';

export type BuyerSalePhase = 'walk_in' | 'pay' | 'receive' | 'leave';

export interface ActiveBuyerState {
  buyerIndex: number; // 0, 1, 2
  totalBuyers: number;
  phase: BuyerSalePhase;
  phaseProgress: number; // 0..1 within current phase
  localProgress: number; // 0..1 within entire buyer visit
  itemKind: SaleItemKind;
  itemColor: string;
}

export function isSellingSceneText(scene: StoryScene): boolean {
  const chunksText = (scene.captionChunks || []).map((c) => c.text).join(' ');
  const combined = `${scene.title || ''} ${scene.narration || ''} ${(scene.visibleActions || []).join(' ')} ${chunksText}`.toLowerCase();
  const isMarket = scene.locationType === 'market_town' || scene.background === 'town_market';
  const hasSellingVerb =
    /\b(sell|selling|sold|buy|buying|buyer|buyers|customer|customers|shopkeeper|vendor|vend|bake\s+.*for\s+the\s+whole\s+town|tinda|tindahan|nagtitinda|magtinda|paninda|benta|ibinenta|bili|bumili|bimili|naubos|ubos)\b/i.test(
      combined
    );
  return (
    hasSellingVerb ||
    (isMarket &&
      /\b(paninda|stall|mangga|mango|bread|tinapay|fish|isda|flower|bulaklak|vegetable|gulay|basket|kaing)\b/i.test(
        combined
      ))
  );
}

export function shouldShowBuyers(scene: StoryScene): boolean {
  if (scene.buyersEnabled === false) return false;
  if (typeof scene.buyerCount === 'number' && scene.buyerCount <= 0) return false;
  if (scene.buyersEnabled === true) return true;
  return Boolean(scene.isSellingScene) || isSellingSceneText(scene);
}

export function getEffectiveBuyerCount(scene: StoryScene): number {
  if (!shouldShowBuyers(scene)) return 0;
  const raw = typeof scene.buyerCount === 'number' && Number.isFinite(scene.buyerCount)
    ? Math.round(scene.buyerCount)
    : 3;
  return Math.max(0, Math.min(3, raw));
}

export function detectSaleItemFromScene(scene: StoryScene): { kind: SaleItemKind; color: string; label: string } {
  const rawText = `${scene.saleItem || ''} ${(scene.importantObjects || []).join(' ')} ${(scene.visibleActions || []).join(' ')} ${scene.narration || ''}`
    .toLowerCase()
    .replace(/mango\s+trees?|puno\s+ng\s+mangga/g, '');

  if (/bread|tinapay|loaf|loaves|pan\b|bun/.test(rawText)) {
    return { kind: 'bread', color: '#d99242', label: 'bread' };
  }
  if (/fish|isda|bangus|tilapia/.test(rawText)) {
    return { kind: 'fish', color: '#6eaed1', label: 'fish' };
  }
  if (/apple|mansanas|tomato|kamatis|berry|berries|strawberry|orange|dalanghita/.test(rawText)) {
    return { kind: 'round_fruit', color: '#e04c3d', label: 'fruit' };
  }
  if (/banana|saging|corn|mais|lemon|calamansi/.test(rawText)) {
    return { kind: 'banana', color: '#f2cf43', label: 'bananas' };
  }
  if (/flower|bulaklak|rose|petal|sampaguita/.test(rawText)) {
    return { kind: 'flower', color: '#f56b89', label: 'flowers' };
  }
  if (/rice|palay|bigas|grain/.test(rawText)) {
    return { kind: 'rice', color: '#edd48c', label: 'rice' };
  }
  if (/vegetable|gulay|leaf|leaves|dahon|herb|cabbage|pechay/.test(rawText)) {
    return { kind: 'vegetable', color: '#66b849', label: 'vegetables' };
  }
  if (/mango|mangga/.test(rawText)) {
    return { kind: 'mango', color: '#ffd42b', label: 'mangoes' };
  }
  return { kind: 'parcel', color: '#d9a86c', label: scene.saleItem?.trim() || 'goods' };
}

export interface StoryProject {
  title: string;
  partLabel: string;
  language: string;
  fullText: string;
  settingAnalysis?: StorySettingAnalysis;
  characters: CharacterDefinition[];
  scenes: StoryScene[];
  isFinalPart?: boolean;
  isVoiceSynced?: boolean;
  hasIntro?: boolean;
  introDurationSec?: number;
  skipIntro?: boolean;
}

export const MIN_CAPTION_SEC = 2.0;
export const SEC_PER_WORD = 0.45;
export const MIN_SHOT_HOLD_SEC = 3.0;
export const SCENE_CROSSFADE_SEC = 0.5;
export const CAMERA_TRANSITION_SEC = 0.85;

export function countSpokenWords(text: string): number {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

export function getMinCaptionDuration(text: string): number {
  const words = countSpokenWords(text);
  return Number(Math.max(MIN_CAPTION_SEC, words * SEC_PER_WORD).toFixed(2));
}

function splitIntoReadableChunks(text: string): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  if (words.length <= 5) return [words.join(' ')];
  const groups: string[] = [];
  const size = words.length <= 8 ? Math.ceil(words.length / 2) : 4;
  for (let i = 0; i < words.length; i += size) {
    groups.push(words.slice(i, i + size).join(' '));
  }
  return groups;
}

export function applyShotHoldToScenes(scenes: StoryScene[], minHoldSec = MIN_SHOT_HOLD_SEC): StoryScene[] {
  let activeShot: CameraShot | null = null;
  let heldFor = 0;

  return scenes.map((scene, sIdx) => {
    const chunks = scene.captionChunks || [];
    if (chunks.length === 0) {
      const requested: CameraShot = scene.cameraShot || (sIdx === 0 ? 'wide' : 'medium');
      const dur = Math.max(0.5, scene.durationSec || MIN_CAPTION_SEC);
      let chosen: CameraShot = requested;
      if (activeShot && heldFor < minHoldSec - 0.001) {
        chosen = activeShot;
        heldFor += dur;
      } else {
        chosen = requested;
        activeShot = chosen;
        heldFor = dur;
      }
      return { ...scene, cameraShot: chosen };
    }

    const nextChunks = chunks.map((ch) => {
      const dur = Math.max(0.2, (ch.endSec ?? 0) - (ch.startSec ?? 0));
      const requested: CameraShot =
        ch.visualCue?.cameraShot || scene.cameraShot || (sIdx === 0 ? 'wide' : 'medium');

      let chosen: CameraShot;
      if (!activeShot) {
        chosen = requested;
        activeShot = chosen;
        heldFor = dur;
      } else if (heldFor < minHoldSec - 0.001) {
        chosen = activeShot;
        heldFor += dur;
      } else {
        chosen = requested;
        if (chosen !== activeShot) {
          activeShot = chosen;
          heldFor = dur;
        } else {
          heldFor += dur;
        }
      }

      if (!ch.visualCue) return ch;
      return {
        ...ch,
        visualCue: {
          ...ch.visualCue,
          cameraShot: chosen,
        },
      };
    });

    const firstCueShot = nextChunks.find((c) => c.visualCue?.cameraShot)?.visualCue?.cameraShot;
    return {
      ...scene,
      captionChunks: nextChunks,
      cameraShot: firstCueShot || scene.cameraShot || activeShot || 'medium',
    };
  });
}

/**
 * Ensures every caption chunk stays on screen for at least max(2.0s, 0.45s * words)
 * when no voiceover file is attached. Extends total video length instead of squeezing.
 * Preserves all visualCue settings (setting, objects, actions, emote, flashback, shot).
 */
export function applyReadingTimePacing(project: StoryProject): StoryProject {
  const pacedScenes = project.scenes.map((scene) => {
    const rawChunks =
      Array.isArray(scene.captionChunks) && scene.captionChunks.length > 0
        ? scene.captionChunks
        : splitIntoReadableChunks(scene.narration || scene.caption).map((text) => ({
            text,
            startSec: 0,
            endSec: getMinCaptionDuration(text),
          }));

    let cursor = 0;
    const nextChunks = rawChunks.map((ch) => {
      const existingDur = Math.max(0, (ch.endSec ?? 0) - (ch.startSec ?? 0));
      const minDur = getMinCaptionDuration(ch.text);
      const dur = Number(Math.max(existingDur, minDur).toFixed(2));
      const startSec = Number(cursor.toFixed(2));
      const endSec = Number((cursor + dur).toFixed(2));
      cursor += dur;
      return {
        ...ch,
        startSec,
        endSec,
      };
    });

    const totalSceneDur = Number(Math.max(MIN_CAPTION_SEC, cursor).toFixed(2));
    return {
      ...scene,
      durationSec: totalSceneDur,
      captionChunks: nextChunks,
    };
  });

  return {
    ...project,
    isVoiceSynced: false,
    scenes: applyShotHoldToScenes(pacedScenes, MIN_SHOT_HOLD_SEC),
  };
}

export type LegacyStoryProjectInput = Partial<StoryProject> & {
  character?: Partial<CharacterStyle>;
};

export function normalizeCharacter(
  raw: Partial<CharacterDefinition> & Partial<CharacterStyle>,
  fallbackIndex = 0
): CharacterDefinition {
  const gender: CharacterGender = raw.gender === 'female' ? 'female' : 'male';
  const age: CharacterAge = raw.age === 'child' ? 'child' : 'adult';
  const defaultHairStyle = gender === 'female' ? (age === 'child' ? 'pigtails' : 'long') : age === 'child' ? 'spiky' : 'short';
  const defaultClothes = gender === 'female' ? (age === 'child' ? 'dress' : 'blouse_skirt') : age === 'child' ? 'overalls' : 'shirt';
  const defaultHat: CharacterHat =
    raw.hat === 'straw' || raw.hat === 'cap' || raw.hat === 'none'
      ? raw.hat
      : gender === 'male' && age === 'adult'
        ? 'straw'
        : 'none';
  const rawAccessories = Array.isArray(raw.accessories)
    ? raw.accessories.map((a) => String(a || '').trim()).filter(Boolean)
    : [];
  const accessories = rawAccessories.length > 0
    ? rawAccessories
    : [
        ...(defaultHat === 'straw' ? ['straw hat'] : defaultHat === 'cap' ? ['cap'] : []),
        ...(raw.hasGlasses ? ['glasses'] : []),
      ];

  return {
    id: String(raw.id || `char-${fallbackIndex + 1}`),
    name: String(raw.name || `Character ${fallbackIndex + 1}`),
    gender,
    age,
    skinTone: typeof raw.skinTone === 'string' && raw.skinTone.trim() ? raw.skinTone : '#9e6844',
    hairStyle: typeof raw.hairStyle === 'string' && raw.hairStyle.trim() ? raw.hairStyle : defaultHairStyle,
    hairColor: typeof raw.hairColor === 'string' && raw.hairColor.trim() ? raw.hairColor : '#2d1e15',
    clothes: typeof raw.clothes === 'string' && raw.clothes.trim() ? raw.clothes : defaultClothes,
    shirtColor:
      typeof raw.shirtColor === 'string' && raw.shirtColor.trim()
        ? raw.shirtColor
        : gender === 'female'
          ? '#d66882'
          : '#ae7f54',
    shortsColor:
      typeof raw.shortsColor === 'string' && raw.shortsColor.trim()
        ? raw.shortsColor
        : gender === 'female'
          ? '#8a4b60'
          : '#756657',
    accessories,
    hasGlasses: Boolean(raw.hasGlasses || accessories.some((a) => /glass/i.test(a))),
    hasFreckles: Boolean(raw.hasFreckles),
    hat: defaultHat,
  };
}

export function normalizeEmote(value: unknown): CharacterEmote {
  return value === 'question' ||
    value === 'exclamation' ||
    value === 'heart' ||
    value === 'lightbulb' ||
    value === 'sweat' ||
    value === 'none'
    ? value
    : 'none';
}

export function normalizeProject(proj: LegacyStoryProjectInput): StoryProject {
  const rawChars =
    Array.isArray(proj.characters) && proj.characters.length > 0
      ? proj.characters
      : proj.character
        ? [proj.character]
        : [
            {
              id: 'char-1',
              name: 'Character 1',
              gender: 'male' as const,
              age: 'adult' as const,
              skinTone: '#9e6844',
              hairStyle: 'short',
              hairColor: '#3a2618',
              clothes: 'shirt',
              shirtColor: '#4c7ea8',
              shortsColor: '#5c554c',
              accessories: [],
              hasGlasses: false,
              hasFreckles: false,
              hat: 'none' as const,
            },
          ];

  const characters = rawChars.map((c, idx) => normalizeCharacter(c, idx));
  const charIds = new Set(characters.map((c) => c.id));

  const scenes = (proj.scenes || []).map((s) => {
    const rawApps = Array.isArray(s.characterAppearances) ? s.characterAppearances : [];
    let apps: CharacterAppearance[] = rawApps
      .filter((a) => a && typeof a === 'object')
      .map((a, idx) => {
        const mappedId = charIds.has(a.characterId)
          ? a.characterId
          : characters[idx % characters.length].id;
        return {
          characterId: mappedId,
          x: typeof a.x === 'number' && Number.isFinite(a.x) ? Math.max(-0.38, Math.min(0.38, a.x)) : idx === 0 ? 0 : 0.22,
          scale: typeof a.scale === 'number' && Number.isFinite(a.scale) ? Math.max(0.6, Math.min(1.25, a.scale)) : 1,
          pose: a.pose || s.pose || 'idle',
          expression: a.expression || s.expression || 'talking',
          prop: a.prop || (idx === 0 ? s.prop || 'none' : 'none'),
          isSpeaking: typeof a.isSpeaking === 'boolean' ? a.isSpeaking : idx === 0,
        };
      });

    if (apps.length === 0) {
      apps = [
        {
          characterId: characters[0].id,
          x: typeof s.characterX === 'number' ? Math.max(-0.38, Math.min(0.38, s.characterX)) : 0,
          scale: typeof s.characterScale === 'number' ? Math.max(0.6, Math.min(1.25, s.characterScale)) : 1,
          pose: s.pose || 'idle',
          expression: s.expression || 'talking',
          prop: s.prop || 'none',
          isSpeaking: true,
        },
      ];
    }

    const captionChunks = Array.isArray(s.captionChunks)
      ? s.captionChunks.map((ch) =>
          ch.visualCue
            ? {
                ...ch,
                visualCue: {
                  ...ch.visualCue,
                  emote: normalizeEmote(ch.visualCue.emote),
                  isFlashback: Boolean(ch.visualCue.isFlashback),
                },
              }
            : ch
        )
      : s.captionChunks;

    const primary = apps.find((a) => a.isSpeaking) || apps[0];
    return {
      ...s,
      captionChunks,
      emote: normalizeEmote(s.emote),
      isFlashback: Boolean(s.isFlashback),
      ...(typeof s.isSellingScene === 'boolean' ? { isSellingScene: s.isSellingScene } : {}),
      ...(typeof s.buyersEnabled === 'boolean' ? { buyersEnabled: s.buyersEnabled } : {}),
      ...(typeof s.buyerCount === 'number' && Number.isFinite(s.buyerCount)
        ? { buyerCount: Math.max(0, Math.min(3, Math.round(s.buyerCount))) }
        : {}),
      ...(typeof s.saleItem === 'string' && s.saleItem.trim() ? { saleItem: s.saleItem.trim() } : {}),
      characterAppearances: apps,
      expression: primary?.expression || s.expression || 'talking',
      pose: primary?.pose || s.pose || 'idle',
      prop: primary?.prop || s.prop || 'none',
    };
  });

  return {
    title: proj.title || 'Untitled Story',
    partLabel: proj.partLabel || 'PART 1',
    language: proj.language || 'English',
    fullText: proj.fullText || '',
    settingAnalysis: proj.settingAnalysis,
    characters,
    scenes,
    isFinalPart: Boolean(proj.isFinalPart),
    isVoiceSynced: Boolean(proj.isVoiceSynced),
  };
}

export interface CustomSfxAsset {
  id: string;
  name: string;
  keyword: string;
  url: string;
  fileName: string;
}

export interface VoiceAsset {
  url: string;
  fileName: string;
  durationSec: number;
  source: 'upload' | 'ai';
  voiceName?: VoiceName;
}

export interface MusicAsset {
  presetId: MusicPresetId;
  customUrl?: string;
  customFileName?: string;
}

export interface BackgroundMeta {
  id: BackgroundId;
  label: string;
  src: string;
  fallbackGradient: [string, string, string];
  groundYRatio: number; // Where the character's feet land (0..1)
}
