import {
  BackgroundId,
  CameraShot,
  CHARACTER_ACTION_LIST,
  CHARACTER_PROP_LIST,
  CharacterAge,
  CharacterDefinition,
  CharacterEmote,
  CharacterExpression,
  CharacterGender,
  CharacterPose,
  CharacterProp,
  getMinCaptionDuration,
  LOCATION_TYPE_LABELS,
  LocationType,
  SaleItemKind,
  SceneMood,
  StoryProject,
  StoryScene,
  TimeOfDay,
  WeatherCondition,
} from '../types/story';

export const SUPPORTED_LOCATIONS = new Set<LocationType>([
  'farm_village',
  'yard',
  'market_town',
  'house_inside',
  'house_outside',
  'hut_home',
  'road',
  'riverbank',
  'school',
  'mountain_trail',
  'forest',
  'coastal_beach',
  'meadow',
  'city_street',
]);

export const SUPPORTED_ACTIONS = new Set<CharacterPose>(CHARACTER_ACTION_LIST);
export const SUPPORTED_PROPS = new Set<CharacterProp>(CHARACTER_PROP_LIST);

export const SUPPORTED_SALE_ITEMS = new Set<SaleItemKind>([
  'mango',
  'bread',
  'fish',
  'round_fruit',
  'banana',
  'flower',
  'rice',
  'vegetable',
  'parcel',
]);

export interface LineSemanticPlan {
  location: string;
  locationType: LocationType;
  timeOfDay: TimeOfDay;
  weatherCondition: WeatherCondition;
  mood: SceneMood;
  action: CharacterPose;
  expression: CharacterExpression;
  prop: CharacterProp;
  emote: CharacterEmote;
  cameraShot: CameraShot;
  isSellingScene: boolean;
  saleItem?: { kind: SaleItemKind; color: string; label: string };
  isFlashback: boolean;
  importantObjects: string[];
  visibleActions: string[];
}

export interface MissingAssetWarning {
  sceneIndex: number;
  sceneTitle: string;
  category: 'location' | 'action' | 'prop';
  requested: string;
  message: string;
}

// General semantic matchers (Filipino/Tagalog, English, Taglish) — zero story-specific names
const MARKET_RE =
  /\b(palengke|pamilihan|talipapa|tiangge|tindahan(\s+sa\s+bayan)?|nagtitinda|magtinda|nagbenta|magbenta|ibinenta|tindera|tindero|paninda|mamili|namimili|bumili|bimili|bili|suki|market|public\s+market|town\s+market|bazaar|vendor|stall|selling|sell|sold|buy|buying|buyer|customer|bakery|shop|store|sold\s+out|naubos|ubos)\b/i;

const SCHOOL_RE =
  /\b(paaralan|eskwelahan|eskuwelahan|iskwelahan|silid[\s-]aralan|klase|guro|estudyante|mag[\s-]aaral|school|classroom|campus|teacher|student)\b/i;

const HOUSE_INSIDE_RE =
  /\b(loob\s+ng\s+bahay|sa\s+loob|sala|kusina|kwarto|kuwarto|silid|higaan|kama|hapag[\s-]kainan|living\s+room|kitchen|bedroom|dining\s+room|indoors|inside\s+(?:the\s+)?(?:house|home|cottage|hut|room)|natutulog|matutulog|natulog|kumakain\s+sa\s+mesa)\b/i;

const HOUSE_OUTSIDE_RE =
  /\b(labas\s+ng\s+bahay|tapat\s+ng\s+bahay|pintuan|beranda|balkonahe|tahanan|bahay\s+kubo|bahay|umuwi|pauwi|uwi|porch|front\s+door|outside\s+(?:the\s+)?(?:house|home|hut)|home|house|cottage|hut)\b/i;

const YARD_RE =
  /\b(bakuran|hardin|gulayan|taniman\s+sa\s+bahay|patio|backyard|front\s+yard|yard|garden|courtyard|lawn|meadow|parang)\b/i;

const ROAD_RE =
  /\b(kalsada|daan|daanan|lansangan|kalye|eskinita|highway|road|pathway|sidewalk|walking\s+home|naglakad\s+.*pauwi|pauwi\s+mula)\b/i;

const RIVER_RE =
  /\b(ilog|tabing[\s-]ilog|sapa|batis|lawa|tulay\s+sa\s+ilog|river|stream|creek|lake|riverbank|nangingisda|fishing)\b/i;

const MOUNTAIN_RE =
  /\b(bundok|burol|talampas|bulubundukin|mountain|hill|ridge|peak|cliff|hiking|trail)\b/i;

const BEACH_RE =
  /\b(dagat|baybayin|dalampasigan|beach|ocean|sea|coast|shore|seashore|isla|island)\b/i;

const FOREST_RE =
  /\b(gubat|kagubatan|kakahuyan|forest|woods|jungle)\b/i;

const CITY_RE =
  /\b(lungsod|siyudad|syudad|downtown|city|urban|skyscraper|apartment|avenue)\b/i;

const FARM_RE =
  /\b(bukid|sakahan|palayan|taniman|araro|magsasaka|lupa|magbungkal|nagbungkal|nagbubungkal|bungkal|tilled|furrow|farm|farmland|paddy|rice\s+field|crop|crops|harvest|ani|mag[\s-]ani|nag[\s-]ani)\b/i;

// Unimplemented location patterns — warned explicitly before export instead of silently substituting!
const UNSUPPORTED_LOCATION_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\b(ospital|hospital|clinic|klinika)\b/i, label: 'hospital' },
  { re: /\b(simbahan|church|chapel|kapilya|mosque|temple|templo)\b/i, label: 'church / temple' },
  { re: /\b(paliparan|airport|eroplano|airplane)\b/i, label: 'airport' },
  { re: /\b(mall|supermarket|grocery)\b/i, label: 'shopping mall' },
  { re: /\b(presinto|police\s+station|jail|kulungan)\b/i, label: 'police station' },
  { re: /\b(kuweba|kweba|cave|cavern)\b/i, label: 'cave' },
  { re: /\b(kastilyo|castle|palace|palasyo)\b/i, label: 'castle / palace' },
  { re: /\b(opisina|office|factory|pabrika)\b/i, label: 'office / factory' },
  { re: /\b(disyerto|desert)\b/i, label: 'desert' },
  { re: /\b(niyebe|snow|glacier|arctic)\b/i, label: 'snow / winter landscape' },
  { re: /\b(kalawakan|outer\s+space|moon|planet|spaceship)\b/i, label: 'outer space' },
  { re: /\b(tren|train\s+station|subway|bus\s+stop)\b/i, label: 'train station' },
];

// Unimplemented action patterns
const UNSUPPORTED_ACTION_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\b(lumalangoy|lumangoy|langoy|swimming|swim)\b/i, label: 'swimming' },
  { re: /\b(nagmamaneho|nagmaneho|magmaneho|minamaneho|drove|drive|driving)\b/i, label: 'driving' },
  { re: /\b(sumasayaw|sumayaw|sayaw|dancing|dance)\b/i, label: 'dancing' },
  { re: /\b(nagluluto|nagluto|magluto|luto|cooking|cook|cooked)\b/i, label: 'cooking' },
  { re: /\b(sumisigaw|lumaban|nakikipaglaban|fighting|fight)\b/i, label: 'fighting' },
  { re: /\b(umaakyat|umakyat|akyat|climbing|climb|climbed)\b/i, label: 'climbing' },
  { re: /\b(nagbibisikleta|nagbisikleta|cycling|biking|riding\s+a\s+bike)\b/i, label: 'riding a bicycle' },
  { re: /\b(nagbabasa|nagbasa|reading)\b/i, label: 'reading (animated page turn)' },
  { re: /\b(nagsusulat|nagsulat|writing)\b/i, label: 'writing' },
  { re: /\b(tumatalon|tumalon|jumping)\b/i, label: 'jumping' },
  { re: /\b(lumilipad|lumipad|flying)\b/i, label: 'flying' },
  { re: /\b(nangingisda|nangisda|fishing)\b/i, label: 'fishing' },
];

// Unimplemented hand/scene props
const UNSUPPORTED_PROP_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\b(gitara|guitar)\b/i, label: 'guitar' },
  { re: /\b(payong|umbrella)\b/i, label: 'umbrella' },
  { re: /\b(bisikleta|bicycle|bike)\b/i, label: 'bicycle' },
  { re: /\b(kotse|car|truck|dyip|jeepney|tricycle|motor)\b/i, label: 'vehicle' },
  { re: /\b(espada|sword|shield|kalasag)\b/i, label: 'sword / shield' },
  { re: /\b(cellphone|phone|smartphone|laptop|computer)\b/i, label: 'phone / computer' },
  { re: /\b(bola|ball|basketball|soccer)\b/i, label: 'ball' },
  { re: /\b(kaldero|kawali|pan|pot\s+on\s+stove)\b/i, label: 'cooking pot / stove' },
];

const SUNRISE_RE =
  /\b(maagang\s+gumigising|madaling[\s-]araw|bukang[\s-]liwayway|pagsikat\s+ng\s+araw|sunrise|dawn|daybreak|early\s+morning|waking\s+early)\b/i;

const SALE_ITEM_MATCHERS: Array<{ re: RegExp; item: { kind: SaleItemKind; color: string; label: string } }> = [
  { re: /\b(isda|bangus|tilapia|galunggong|fish|seafood)\b/i, item: { kind: 'fish', color: '#6eaed1', label: 'fish' } },
  { re: /\b(gulay|pechay|kangkong|talong|kalabasa|kamatis|repolyo|vegetable|vegetables|greens|cabbage|eggplant)\b/i, item: { kind: 'vegetable', color: '#58b342', label: 'vegetables' } },
  { re: /\b(tinapay|pandesal|bread|loaf|loaves|bun|buns|pastry|cake)\b/i, item: { kind: 'bread', color: '#d99242', label: 'bread' } },
  { re: /\b(bigas|palay|rice|grain|grains|corn|mais)\b/i, item: { kind: 'rice', color: '#edd48c', label: 'rice' } },
  { re: /\b(saging|banana|bananas)\b/i, item: { kind: 'banana', color: '#f2cf43', label: 'bananas' } },
  { re: /\b(bulaklak|sampaguita|rosas|flower|flowers|rose|roses|bouquet)\b/i, item: { kind: 'flower', color: '#f56b89', label: 'flowers' } },
  { re: /\b(mansanas|apple|apples|orange|dalanghita|berry|berries|strawberry)\b/i, item: { kind: 'round_fruit', color: '#e04c3d', label: 'fruit' } },
  { re: /\b(mangga|mango|mangoes)\b/i, item: { kind: 'mango', color: '#ffd42b', label: 'mangoes' } },
];

export function detectSaleItemFromText(text: string): { kind: SaleItemKind; color: string; label: string } | null {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/mango\s+trees?|puno\s+ng\s+mangga/g, '');
  for (const m of SALE_ITEM_MATCHERS) {
    if (m.re.test(cleaned)) return m.item;
  }
  return null;
}

export function resolveSemanticLocation(
  text: string,
  fallbackLocationType?: LocationType
): { locationType: LocationType; location: string } {
  const raw = String(text || '');
  const lower = raw.toLowerCase();

  // Route priority: explicit destination/action cues come BEFORE origin phrases like "mula sa paaralan"
  const withoutOrigin = lower.replace(/\bmula\s+sa\s+\S+/g, '').replace(/\bfrom\s+(?:the\s+)?\S+/g, '');

  const test = (re: RegExp) => re.test(withoutOrigin) || re.test(lower);

  // Walking home from school -> road (showing the journey home) unless already arrived inside/outside house
  if (
    /\b(naglakad|naglalakad|walked|walking)\b/i.test(lower) &&
    /\b(pauwi|umuwi|home)\b/i.test(lower)
  ) {
    if (SCHOOL_RE.test(lower)) {
      return { locationType: 'road', location: 'Road leading home from school' };
    }
    return { locationType: 'road', location: 'Road leading home' };
  }

  if (MARKET_RE.test(withoutOrigin) || /\b(nagtitinda|magtinda|nagbenta|vendor|stall|palengke)\b/i.test(lower)) {
    return { locationType: 'market_town', location: 'Town market (palengke)' };
  }
  if (YARD_RE.test(withoutOrigin)) {
    return { locationType: 'yard', location: 'Home yard and garden (bakuran)' };
  }
  if (HOUSE_INSIDE_RE.test(withoutOrigin)) {
    return { locationType: 'house_inside', location: 'Inside the house' };
  }
  if (SCHOOL_RE.test(withoutOrigin)) {
    return { locationType: 'school', location: 'School campus (paaralan)' };
  }
  if (RIVER_RE.test(withoutOrigin)) {
    return { locationType: 'riverbank', location: 'Riverbank (ilog)' };
  }
  if (BEACH_RE.test(withoutOrigin)) {
    return { locationType: 'coastal_beach', location: 'Coastal beach' };
  }
  if (MOUNTAIN_RE.test(withoutOrigin)) {
    return { locationType: 'mountain_trail', location: 'Mountain trail (bundok)' };
  }
  if (FOREST_RE.test(withoutOrigin)) {
    return { locationType: 'forest', location: 'Forest trail' };
  }
  if (CITY_RE.test(withoutOrigin)) {
    return { locationType: 'city_street', location: 'City street' };
  }
  if (ROAD_RE.test(withoutOrigin)) {
    return { locationType: 'road', location: 'Town road' };
  }
  if (FARM_RE.test(withoutOrigin)) {
    return { locationType: 'farm_village', location: 'Farm field (bukid)' };
  }
  if (HOUSE_OUTSIDE_RE.test(withoutOrigin)) {
    return { locationType: 'house_outside', location: 'Outside the house' };
  }

  if (fallbackLocationType && SUPPORTED_LOCATIONS.has(fallbackLocationType)) {
    return {
      locationType: fallbackLocationType === 'hut_home' ? 'house_outside' : fallbackLocationType,
      location: LOCATION_TYPE_LABELS[fallbackLocationType] || 'Village setting',
    };
  }
  return { locationType: 'farm_village', location: 'Village farm field' };
}

export function resolveSemanticTime(text: string, fallback: TimeOfDay = 'morning'): TimeOfDay {
  const lower = String(text || '').toLowerCase();
  if (SUNRISE_RE.test(lower)) return 'dawn';
  if (/\b(gabi|bituin|buwan|hatin[\s-]gabi|night|tonight|midnight|starry)\b/i.test(lower)) return 'night';
  if (/\b(takipsilim|paglubog\s+ng\s+araw|dapithapon|dusk|twilight)\b/i.test(lower)) return 'dusk';
  if (/\b(sunset|golden\s+hour)\b/i.test(lower)) return 'sunset';
  if (/\b(hapon|afternoon)\b/i.test(lower)) return 'afternoon';
  if (/\b(tanghali|katanghalian|noon|midday)\b/i.test(lower)) return 'noon';
  if (/\b(umaga|morning)\b/i.test(lower)) return 'morning';
  return fallback;
}

export function resolveSemanticAction(text: string): CharacterPose {
  const lower = String(text || '').toLowerCase();
  if (/\b(nagtanim|nagtatanim|magtanim|tanim|itatanim|plant|planted|planting|sow|sowing)\b/i.test(lower)) return 'planting';
  if (/\b(magbungkal|nagbungkal|nagbubungkal|bungkal|humukay|naghukay|dig|digging|dug|plow|plowing)\b/i.test(lower)) return 'digging';
  if (/\b(nag[\s-]ani|mag[\s-]ani|inani|namitas|pumitas|harvest|harvested|harvesting|pick|picking)\b/i.test(lower)) return 'harvesting';
  if (/\b(nagtitinda|magtinda|nagbenta|magbenta|ibinenta|sell|selling|sold|vend|vending)\b/i.test(lower)) return 'selling';
  if (/\b(bumibili|bumili|bimili|namili|namimili|buy|buying|bought|purchase|shop|shopping)\b/i.test(lower)) return 'buying';
  if (/\b(tumakbo|tumatakbo|tumalilis|run|running|ran|sprint|hurried|rushed)\b/i.test(lower)) return 'running';
  if (/\b(naglakad|naglalakad|lumakad|pauwi|umuwi|walk|walked|walking|stroll)\b/i.test(lower)) return 'walking';
  if (/\b(dinala|bitbit|buhat|nagdala|carry|carried|carrying|holding\s+a\s+basket)\b/i.test(lower)) return 'carrying';
  if (/\b(natutulog|matutulog|natulog|sleep|sleeping|slept|nap|napping)\b/i.test(lower)) return 'sleeping';
  if (/\b(umiiyak|umiyak|lumuha|luha|cry|crying|cried|sob|sobbing|weep|weeping)\b/i.test(lower)) return 'crying';
  if (/\b(kumakain|kumain|kain|eat|eating|ate|munch|dinner|lunch|breakfast)\b/i.test(lower)) return 'eating';
  if (/\b(nakaupo|umupo|sit|sitting|sat|resting\s+on\s+a\s+chair)\b/i.test(lower)) return 'sitting';
  if (/\b(kumaway|kumakaway|wave|waved|waving|hello|goodbye|paalam)\b/i.test(lower)) return 'waving';
  if (/\b(nagsalita|nagsasalita|nag[\s-]usap|nagkuwento|sinabi|talk|talking|spoke|speak|speaking|chat|chatting|asked|replied)\b/i.test(lower)) return 'talking';
  if (/\b(nagdiwang|nagcelebrate|tuwang[\s-]tuwa|celebrat|cheer)\b/i.test(lower)) return 'celebrating';
  return 'idle';
}

export function resolveSemanticEmoteAndExpression(
  text: string,
  action: CharacterPose
): { emote: CharacterEmote; expression: CharacterExpression } {
  const lower = String(text || '').toLowerCase();
  const negatedHappy = /\b(hindi\s+(?:siya\s+)?masaya|not\s+happy|unhappy|di\s+masaya)\b/i.test(lower);

  if (negatedHappy || action === 'crying' || /\b(malungkot|umiiyak|umiyak|sad|cry|crying|disappointed)\b/i.test(lower)) {
    return { emote: action === 'crying' ? 'none' : 'none', expression: 'sad' };
  }
  if (/\b(laking\s+gulat|nagulat|gulat|shocked|surprised|wow|naubos|sold\s+out)\b/i.test(lower)) {
    return { emote: 'exclamation', expression: 'surprised' };
  }
  if (/\b(nalito|nagtataka|bakit|paano|wonder|confused|question|\?)\b/i.test(lower)) {
    return { emote: 'question', expression: 'surprised' };
  }
  if (/\b(naisip|ideya|idea|thought\s+of\s+a\s+plan|figured\s+out)\b/i.test(lower)) {
    return { emote: 'lightbulb', expression: 'determined' };
  }
  if (/\b(pagod|pawisan|nahihirapan|tired|exhausted|sweating|struggling|worried|nervous)\b/i.test(lower)) {
    return { emote: 'sweat', expression: 'tired' };
  }
  if (/\b(mahal|nagpapasalamat|salamat|pag[\s-]ibig|love|grateful|thankful)\b/i.test(lower)) {
    return { emote: 'heart', expression: 'happy' };
  }
  if (action === 'sleeping') {
    return { emote: 'none', expression: 'sleeping' };
  }
  if (/\b(hindi\s+(?:siya\s+)?sumusuko|never\s+give\s+up|determined|brave)\b/i.test(lower)) {
    return { emote: 'none', expression: 'determined' };
  }
  if (/\b(masaya|nakangiti|ngumiti|happy|smiling|smile|joyful|glad)\b/i.test(lower)) {
    return { emote: 'none', expression: 'happy' };
  }
  if (action === 'talking' || action === 'selling') {
    return { emote: 'none', expression: action === 'selling' ? 'happy' : 'talking' };
  }
  if (action === 'eating' || action === 'waving' || action === 'harvesting' || action === 'planting') {
    return { emote: 'none', expression: 'happy' };
  }
  return { emote: 'none', expression: 'talking' };
}

export function resolveSemanticProp(
  text: string,
  action: CharacterPose,
  locationType: LocationType,
  isSellingScene: boolean
): CharacterProp {
  const lower = String(text || '').toLowerCase();
  // Selling vendors keep hands free so sold goods display ON the stall counter
  if (isSellingScene || action === 'selling') return 'none';
  if (action === 'buying') return 'coin';
  if (action === 'digging') return 'shovel';
  if (action === 'planting') return 'seedling';
  if (action === 'harvesting') return 'basket';
  if (action === 'eating') return 'food';
  if (action === 'carrying') return /\b(bag|sack|sako)\b/i.test(lower) ? 'bag' : 'basket';
  if (action === 'walking' && (SCHOOL_RE.test(lower) || locationType === 'school')) return 'backpack';
  if (/\b(dilig|watering\s+can|tabo|water\s+the\s+plants)\b/i.test(lower)) return 'water_can';
  if (/\b(parol|lampara|gasera|lantern|lamp)\b/i.test(lower)) return 'lantern';
  if (/\b(walis|broom|sweep)\b/i.test(lower)) return 'broom';
  if (/\b(libro|aklat|book)\b/i.test(lower)) return 'book';
  if (/\b(pala|shovel|spade)\b/i.test(lower)) return 'shovel';
  if (/\b(barya|ginto|coin|gold)\b/i.test(lower)) return 'coin';
  return 'none';
}

export function planLineSemantics(
  lineText: string,
  fallback?: Partial<LineSemanticPlan>
): LineSemanticPlan {
  const raw = String(lineText || '').trim();
  const lower = raw.toLowerCase();
  const loc = resolveSemanticLocation(raw, fallback?.locationType);
  const timeOfDay = resolveSemanticTime(raw, fallback?.timeOfDay || 'morning');
  const action = resolveSemanticAction(raw);
  const isSellingScene = action === 'selling' || (loc.locationType === 'market_town' && MARKET_RE.test(lower) && !/\b(bumili|buying|buy)\b/i.test(lower));
  const saleItem = detectSaleItemFromText(raw) || undefined;
  const { emote, expression } = resolveSemanticEmoteAndExpression(raw, action);
  const prop = resolveSemanticProp(raw, action, loc.locationType, isSellingScene);
  const isFlashback = /\b(naalala|noong\s+bata|dati|years\s+ago|remembered|flashback|long\s+ago)\b/i.test(lower);

  let weatherCondition: WeatherCondition = 'sunny';
  if (timeOfDay === 'night') weatherCondition = 'starry';
  else if (/\b(bagyo|storm|thunder|kidlat)\b/i.test(lower)) weatherCondition = 'stormy';
  else if (/\b(ulan|maulan|umulan|rain|rainy|pouring)\b/i.test(lower)) weatherCondition = 'rainy';
  else if (/\b(hamog|fog|foggy|mist)\b/i.test(lower)) weatherCondition = 'foggy';
  else if (/\b(hangin|mahangin|breezy|windy)\b/i.test(lower)) weatherCondition = 'breezy';

  let mood: SceneMood = 'peaceful';
  if (expression === 'sad') mood = 'sad';
  else if (expression === 'surprised') mood = 'exciting';
  else if (expression === 'tired') mood = 'tired';
  else if (isSellingScene || action === 'planting' || action === 'eating' || action === 'waving') mood = 'cheerful';
  else if (timeOfDay === 'night') mood = 'hopeful';

  let cameraShot: CameraShot = 'wide';
  if (isSellingScene) cameraShot = 'medium';
  else if (action === 'crying' || emote === 'exclamation' || emote === 'question' || emote === 'heart') cameraShot = 'close_up';
  else if (action === 'talking') cameraShot = 'over_the_shoulder';
  else if (action === 'digging' || action === 'planting' || action === 'harvesting') cameraShot = 'wide';
  else if (action === 'walking' || action === 'running' || action === 'eating' || action === 'sitting') cameraShot = 'medium';

  const importantObjects: string[] = [];
  if (saleItem) importantObjects.push(saleItem.label);
  if (loc.locationType === 'market_town') importantObjects.push('market stall', 'counter display');
  if (loc.locationType === 'yard') importantObjects.push('garden beds', 'fence', 'house');
  if (loc.locationType === 'school') importantObjects.push('school building', 'flagpole');
  if (loc.locationType === 'road') importantObjects.push('paved road', 'utility poles');
  if (loc.locationType === 'house_inside') importantObjects.push('table', 'window', 'sleeping mat');
  if (loc.locationType === 'farm_village') importantObjects.push('tilled soil', 'crops');
  if (prop !== 'none') importantObjects.push(prop);

  return {
    location: loc.location,
    locationType: loc.locationType,
    timeOfDay,
    weatherCondition,
    mood,
    action,
    expression,
    prop,
    emote,
    cameraShot,
    isSellingScene,
    saleItem,
    isFlashback,
    importantObjects: Array.from(new Set(importantObjects)),
    visibleActions: [action],
  };
}

function inferCharacterAppearanceFromName(name: string, index: number): CharacterDefinition {
  const lower = name.toLowerCase();
  const isLola = /\b(lola|grandma|grandmother|nanay|aling|ate|tita|mrs\.?|ms\.?|girl|woman|babae)\b/i.test(lower);
  const isLolo = /\b(lolo|grandpa|grandfather|tatay|mang|kuya|tito|mr\.?|boy|man|lalaki)\b/i.test(lower);
  const femaleFirstName = /\b(ana|rosa|maria|elena|clara|nina|liza|may|joy|bea|ella|mia|sofia|nena|inday|sisa|luz|lina|grace|fe|tess)\b/i.test(lower);
  const gender: CharacterGender = isLola || (!isLolo && femaleFirstName) ? 'female' : 'male';
  const isElder = /\b(lola|lolo|grandma|grandpa|elder)\b/i.test(lower);
  const isChild = /\b(batang|bata|little|young|kid|boy|girl|ben|mateo|totoy|nene)\b/i.test(lower) && !isElder;
  const age: CharacterAge = isChild ? 'child' : 'adult';

  const palette = [
    { shirt: '#d96b7c', bottom: '#6a4254' },
    { shirt: '#4c7ea8', bottom: '#4d5866' },
    { shirt: '#5b9e56', bottom: '#6e5842' },
    { shirt: '#cf8c3c', bottom: '#5b4b3c' },
  ];
  const colors = palette[index % palette.length];

  return {
    id: `char-${index + 1}`,
    name: name.trim(),
    gender,
    age,
    skinTone: '#b07b55',
    hairStyle: isElder && gender === 'female' ? 'buns' : gender === 'female' ? 'ponytail' : isChild ? 'spiky' : 'short',
    hairColor: isElder ? '#9a9690' : '#2a1d16',
    clothes: gender === 'female' ? (age === 'child' ? 'dress' : 'blouse_skirt') : age === 'child' ? 'shirt' : 'shirt',
    shirtColor: colors.shirt,
    shortsColor: colors.bottom,
    accessories: isElder ? ['glasses'] : [],
    hasGlasses: isElder,
    hasFreckles: isChild,
    hat: 'none',
  };
}

export function extractCharactersFromScript(script: string): CharacterDefinition[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const addName = (candidate: string) => {
    const clean = candidate.trim().replace(/[.,!?;:]+$/g, '');
    if (!clean || clean.length < 2) return;
    const key = clean.toLowerCase();
    if (['ang', 'mga', 'sa', 'ay', 'ng', 'ni', 'si', 'sina', 'at', 'the', 'she', 'he', 'they'].includes(key)) return;
    if (seen.has(key)) return;
    seen.add(key);
    names.push(clean);
  };

  // Tagalog marker "si/Si <Name>" (supports titles like "Lola Rosa", "Mang Pedro", "Aling Nena", "Ate Joy")
  const tagalogRe = /\b[Ss]i\s+((?:(?:Lola|Lolo|Mang|Aling|Ate|Kuya|Tita|Tito|Tatay|Nanay|G\.|Gng\.)\s+)?[A-Z][a-zA-Z]+)/g;
  let match: RegExpExecArray | null;
  while ((match = tagalogRe.exec(script)) !== null) {
    addName(match[1]);
  }

  // English title/proper name fallback if no Tagalog "si" marker matched
  if (names.length === 0) {
    const titleRe = /\b((?:Mr\.|Mrs\.|Ms\.|Grandma|Grandpa|Uncle|Aunt)\s+[A-Z][a-zA-Z]+)/g;
    while ((match = titleRe.exec(script)) !== null) {
      addName(match[1]);
    }
  }

  if (names.length === 0) {
    const sentenceFirst = script.match(/\b([A-Z][a-z]{2,15})\s+(?:is|was|walked|walks|ran|runs|sold|sells|planted|plants|dug|digs|ate|eats|slept|cried|sat|waved|talked|carried)\b/);
    if (sentenceFirst) addName(sentenceFirst[1]);
  }

  if (names.length === 0) {
    return [inferCharacterAppearanceFromName('Character 1', 0)];
  }
  return names.map((n, idx) => inferCharacterAppearanceFromName(n, idx));
}

function deriveBackground(loc: LocationType, timeOfDay: TimeOfDay): BackgroundId {
  if (timeOfDay === 'night' || timeOfDay === 'dusk') return 'night_village';
  if (timeOfDay === 'sunset' || timeOfDay === 'dawn') return 'sunset_farm';
  if (loc === 'market_town' || loc === 'city_street') return 'town_market';
  if (loc === 'house_inside' || loc === 'house_outside' || loc === 'hut_home') return 'hut_interior';
  return 'village_farm';
}

/**
 * Generates a full StoryProject scene plan deterministically using the general semantic planner.
 * Works for any script in Filipino/Tagalog, English, or Taglish without hardcoded story assumptions.
 */
export function buildPlanFromScript(script: string, partLabel = 'PART 1'): StoryProject {
  const fullText = String(script || '').trim();
  const sentences = fullText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lines = sentences.length > 0 ? sentences : [fullText];
  const characters = extractCharactersFromScript(fullText);

  let prevPlan: Partial<LineSemanticPlan> | undefined;
  const scenes: StoryScene[] = lines.map((line, idx) => {
    const plan = planLineSemantics(line, prevPlan);
    prevPlan = plan;

    const words = line.split(/\s+/).filter(Boolean);
    const chunkGroups: string[] = [];
    const size = words.length <= 5 ? words.length : 4;
    for (let i = 0; i < words.length; i += size) {
      chunkGroups.push(words.slice(i, i + size).join(' '));
    }
    let cursor = 0;
    const captionChunks = chunkGroups.map((text, cIdx) => {
      const dur = getMinCaptionDuration(text);
      const startSec = Number(cursor.toFixed(2));
      const endSec = Number((cursor + dur).toFixed(2));
      cursor += dur;
      return {
        text,
        startSec,
        endSec,
        visualCue: {
          location: plan.location,
          locationType: plan.locationType,
          timeOfDay: plan.timeOfDay,
          weatherCondition: plan.weatherCondition,
          mood: plan.mood,
          importantObjects: plan.importantObjects,
          visibleActions: plan.visibleActions,
          expression: plan.expression,
          pose: plan.action,
          prop: plan.prop,
          emote: plan.emote,
          isFlashback: plan.isFlashback,
          weather: plan.weatherCondition === 'rainy' || plan.weatherCondition === 'stormy' ? ('rain' as const) : ('leaves' as const),
          sweatDrops: plan.emote === 'sweat',
          cameraShot: plan.cameraShot,
          mentionsLocation: idx === 0 && cIdx === 0 ? true : true,
          mentionsTime: idx === 0 && cIdx === 0 ? true : false,
          mentionsWeather: idx === 0 && cIdx === 0 ? true : false,
        },
      };
    });

    const minSaleDur = plan.isSellingScene ? Math.max(cursor, 9.0) : cursor;
    const lineLower = line.toLowerCase();
    const presentChars = characters.filter((c) => lineLower.includes(c.name.toLowerCase()));
    const cast = presentChars.length > 0 ? presentChars : [characters[0]];
    const offsets = cast.length === 1 ? [0] : [-0.22, 0.22, 0, -0.34, 0.34];

    return {
      id: `planned-${idx + 1}`,
      title: `${LOCATION_TYPE_LABELS[plan.locationType]} · ${plan.action}`,
      narration: line,
      caption: chunkGroups[0] || line,
      captionChunks,
      durationSec: Number(minSaleDur.toFixed(2)),
      background: deriveBackground(plan.locationType, plan.timeOfDay),
      location: plan.location,
      locationType: plan.locationType,
      timeOfDay: plan.timeOfDay,
      weatherCondition: plan.weatherCondition,
      mood: plan.mood,
      importantObjects: plan.importantObjects,
      visibleActions: plan.visibleActions,
      expression: plan.expression,
      pose: plan.action,
      prop: plan.prop,
      emote: plan.emote,
      isFlashback: plan.isFlashback,
      camera: plan.isSellingScene ? 'static' : 'zoom_in',
      cameraShot: plan.cameraShot,
      weather: plan.weatherCondition === 'rainy' || plan.weatherCondition === 'stormy' ? 'rain' : 'leaves',
      sfx: plan.isSellingScene ? 'coin' : plan.action === 'digging' ? 'shovel_dig' : plan.action === 'walking' ? 'footsteps' : 'none',
      sweatDrops: plan.emote === 'sweat',
      characterX: 0,
      characterScale: 1,
      isSellingScene: plan.isSellingScene,
      ...(plan.isSellingScene
        ? {
            buyersEnabled: true,
            buyerCount: 3,
            saleItem: plan.saleItem?.label || 'goods',
          }
        : {}),
      characterAppearances: cast.map((c, cIdx) => ({
        characterId: c.id,
        x: offsets[cIdx] ?? 0,
        scale: 1,
        pose: plan.action,
        expression: plan.expression,
        prop: plan.prop,
        isSpeaking: cIdx === 0,
      })),
    };
  });

  return {
    title: fullText.slice(0, 42),
    partLabel,
    language: /\b(si|ay|ng|sa|mga|nag|mag)\b/i.test(fullText) ? 'Tagalog' : 'English',
    fullText,
    characters,
    scenes,
    isFinalPart: false,
    isVoiceSynced: false,
  };
}

/**
 * Inspects every scene and caption chunk before export to detect any requested
 * location, action, or prop that does NOT exist yet in the 3D engine.
 */
export function auditProjectSupport(project: StoryProject): MissingAssetWarning[] {
  const warnings: MissingAssetWarning[] = [];
  const seenKeys = new Set<string>();

  const pushWarning = (
    sceneIndex: number,
    sceneTitle: string,
    category: MissingAssetWarning['category'],
    requested: string,
    message: string
  ) => {
    const key = `${sceneIndex}|${category}|${requested.toLowerCase()}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    warnings.push({ sceneIndex, sceneTitle, category, requested, message });
  };

  project.scenes.forEach((scene, idx) => {
    const title = scene.title || `Scene ${idx + 1}`;
    if (scene.locationType && !SUPPORTED_LOCATIONS.has(scene.locationType)) {
      pushWarning(
        idx,
        title,
        'location',
        scene.locationType,
        `Location "${scene.locationType}" does not have a 3D background yet.`
      );
    }
    if (scene.pose && !SUPPORTED_ACTIONS.has(scene.pose)) {
      pushWarning(
        idx,
        title,
        'action',
        scene.pose,
        `Action "${scene.pose}" does not have an animation yet.`
      );
    }
    if (scene.prop && !SUPPORTED_PROPS.has(scene.prop)) {
      pushWarning(
        idx,
        title,
        'prop',
        scene.prop,
        `Prop "${scene.prop}" is not modeled yet.`
      );
    }

    const textBundle = [
      scene.narration || '',
      scene.location || '',
      (scene.importantObjects || []).join(' '),
      (scene.visibleActions || []).join(' '),
      ...(scene.captionChunks || []).map((c) => c.text || ''),
    ].join(' ');

    for (const loc of UNSUPPORTED_LOCATION_PATTERNS) {
      if (loc.re.test(textBundle)) {
        pushWarning(
          idx,
          title,
          'location',
          loc.label,
          `Scene ${idx + 1} mentions "${loc.label}", which does not have a dedicated 3D background yet.`
        );
      }
    }
    for (const act of UNSUPPORTED_ACTION_PATTERNS) {
      if (act.re.test(textBundle)) {
        pushWarning(
          idx,
          title,
          'action',
          act.label,
          `Scene ${idx + 1} mentions "${act.label}", which does not have a dedicated character animation yet.`
        );
      }
    }
    for (const prop of UNSUPPORTED_PROP_PATTERNS) {
      if (prop.re.test(textBundle)) {
        pushWarning(
          idx,
          title,
          'prop',
          prop.label,
          `Scene ${idx + 1} mentions "${prop.label}", which is not modeled yet.`
        );
      }
    }
  });

  return warnings;
}
