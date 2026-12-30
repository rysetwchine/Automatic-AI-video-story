import {
  CharacterAppearance,
  CharacterDefinition,
  CharacterEmote,
  CharacterStyle,
  SaleItemKind,
  StoryScene,
} from '../types/story';

export const CUTOUT_WIDTH = 512;
export const CUTOUT_HEIGHT = 640;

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

export interface CutoutAnimState {
  basketFill?: number;
  basketItemColor?: string;
  basketItemKind?: SaleItemKind;
  lanternGlow?: number;
  emote?: CharacterEmote;
  emoteProgress?: number;
  facing?: 1 | -1;
  receivedItemKind?: SaleItemKind;
  receivedItemColor?: string;
}

function drawSaleItemShape(
  ctx: CanvasRenderingContext2D,
  kind: SaleItemKind,
  color: string,
  outline: string,
  scale = 1
) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (kind === 'mango') {
    ctx.fillStyle = color || '#ffd42b';
    ctx.beginPath();
    ctx.moveTo(-15, -3);
    ctx.bezierCurveTo(-17, -15, 2, -16, 13, -7);
    ctx.bezierCurveTo(21, -1, 18, 12, 6, 11);
    ctx.bezierCurveTo(-6, 10, -13, 8, -15, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 249, 179, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-2, -6, 7.5, 3.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c3c1e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-13, -4);
    ctx.lineTo(-17, -9);
    ctx.stroke();
    // Tiny green leaf next to stem so mangoes read unmistakably
    ctx.fillStyle = '#4f9d33';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-11, -11, 5.5, 2.6, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'bread') {
    ctx.fillStyle = color || '#d99242';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f8dfab';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(-3, 5);
    ctx.moveTo(2, -7);
    ctx.lineTo(8, 4);
    ctx.stroke();
  } else if (kind === 'fish') {
    ctx.fillStyle = color || '#6eaed1';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(24, -10);
    ctx.lineTo(24, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-2, 0, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(-11, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'banana') {
    ctx.fillStyle = color || '#f2cf43';
    ctx.beginPath();
    ctx.moveTo(-17, -6);
    ctx.quadraticCurveTo(-2, 16, 17, -4);
    ctx.quadraticCurveTo(2, 4, -17, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'flower') {
    ctx.strokeStyle = '#3a7d34';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.fillStyle = color || '#f56b89';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 9, -4 + Math.sin(a) * 9, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(0, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'rice') {
    ctx.fillStyle = color || '#edd48c';
    ctx.beginPath();
    ctx.roundRect(-14, -11, 28, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#8b6836';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(12, -3);
    ctx.stroke();
  } else if (kind === 'vegetable') {
    ctx.fillStyle = color || '#66b849';
    ctx.beginPath();
    ctx.arc(-6, -2, 10, 0, Math.PI * 2);
    ctx.arc(7, -1, 9, 0, Math.PI * 2);
    ctx.arc(0, -8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'round_fruit') {
    ctx.fillStyle = color || '#e04c3d';
    ctx.beginPath();
    ctx.arc(0, 1, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4fa83c';
    ctx.beginPath();
    ctx.ellipse(5, -13, 6, 3.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Generic wrapped market goods bundle
    ctx.fillStyle = color || '#d9a86c';
    drawRoundedRect(ctx, -15, -11, 30, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7c4d25';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 13);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBackHair(
  ctx: CanvasRenderingContext2D,
  hairStyle: string,
  hairColor: string,
  outline: string,
  gender: 'male' | 'female',
  age: 'adult' | 'child'
) {
  ctx.save();
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;

  const isLong =
    hairStyle === 'long' || (gender === 'female' && !['short', 'bob', 'buns', 'ponytail', 'pigtails', 'curly', 'spiky'].includes(hairStyle));

  if (isLong) {
    ctx.beginPath();
    ctx.moveTo(-98, -10);
    ctx.quadraticCurveTo(-118, 92, -96, 178);
    ctx.quadraticCurveTo(-30, 198, 0, 188);
    ctx.quadraticCurveTo(30, 198, 96, 178);
    ctx.quadraticCurveTo(118, 92, 98, -10);
    ctx.arc(0, -10, 98, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'bob') {
    ctx.beginPath();
    ctx.moveTo(-104, -12);
    ctx.quadraticCurveTo(-114, 72, -88, 96);
    ctx.lineTo(88, 96);
    ctx.quadraticCurveTo(114, 72, 104, -12);
    ctx.arc(0, -12, 104, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'ponytail') {
    ctx.beginPath();
    ctx.ellipse(98, 12, 34, 72, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e04f6e';
    ctx.beginPath();
    ctx.ellipse(86, -42, 16, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'buns') {
    const bunR = age === 'child' ? 30 : 34;
    ctx.beginPath();
    ctx.arc(-84, -64, bunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(84, -64, bunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'pigtails') {
    ctx.beginPath();
    ctx.ellipse(-114, 18, 30, 62, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(114, 18, 30, 62, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hairStyle === 'curly') {
    const puffs = [
      [-92, -32, 32],
      [-74, -76, 36],
      [-28, -98, 38],
      [28, -98, 38],
      [74, -76, 36],
      [92, -32, 32],
      [-102, 16, 26],
      [102, 16, 26],
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFrontHair(
  ctx: CanvasRenderingContext2D,
  hairStyle: string,
  hairColor: string,
  outline: string,
  gender: 'male' | 'female',
  hat: string
) {
  ctx.save();
  ctx.fillStyle = hairColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4.5;

  if (hat !== 'none') {
    // Clean fringe under hat
    ctx.beginPath();
    ctx.arc(0, -16, 95, Math.PI * 1.04, Math.PI * 1.96);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (hairStyle === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-94, -18);
    ctx.lineTo(-88, -76);
    ctx.lineTo(-56, -54);
    ctx.lineTo(-34, -108);
    ctx.lineTo(-8, -68);
    ctx.lineTo(18, -114);
    ctx.lineTo(42, -68);
    ctx.lineTo(74, -98);
    ctx.lineTo(84, -48);
    ctx.lineTo(95, -18);
    ctx.quadraticCurveTo(0, -52, -94, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (gender === 'female' || hairStyle === 'bob' || hairStyle === 'long' || hairStyle === 'pigtails' || hairStyle === 'buns' || hairStyle === 'ponytail') {
    // Soft side-swept bangs
    ctx.beginPath();
    ctx.arc(0, -12, 98, Math.PI * 1.0, Math.PI * 2.0);
    ctx.quadraticCurveTo(58, -16, 22, -46);
    ctx.quadraticCurveTo(-18, -10, -58, -44);
    ctx.quadraticCurveTo(-82, -26, -98, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic short cartoon hair
    ctx.beginPath();
    ctx.arc(0, -16, 98, Math.PI * 1.0, Math.PI * 2.0);
    ctx.quadraticCurveTo(56, -42, 18, -32);
    ctx.quadraticCurveTo(-24, -46, -98, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Subtle hair highlight arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -18, 76, Math.PI * 1.25, Math.PI * 1.6);
  ctx.stroke();

  ctx.restore();
}

function drawHeadAccessories(
  ctx: CanvasRenderingContext2D,
  accessories: string[],
  hairStyle: string,
  outline: string,
  gender: 'male' | 'female'
) {
  const lower = accessories.map((a) => a.toLowerCase());
  const hasRibbon = lower.some((a) => /ribbon|bow/.test(a));
  const hasFlower = lower.some((a) => /flower|hibiscus|sampaguita|rose/.test(a));
  const hasBandana = lower.some((a) => /bandana|headband|scarf/.test(a));

  if (hasBandana) {
    ctx.save();
    ctx.fillStyle = '#d9483b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-92, -46);
    ctx.quadraticCurveTo(0, -68, 92, -46);
    ctx.lineTo(94, -28);
    ctx.quadraticCurveTo(0, -48, -94, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (hasRibbon || hairStyle === 'pigtails') {
    const drawBow = (bx: number, by: number, scale: number, color: string) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(scale, scale);
      ctx.fillStyle = color;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(-20, 0, 20, 13, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(20, 0, 20, 13, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    if (hairStyle === 'pigtails') {
      drawBow(-98, -28, 0.78, '#ff5c8a');
      drawBow(98, -28, 0.78, '#ff5c8a');
    } else if (hasRibbon) {
      drawBow(56, -84, 0.9, '#e84a72');
    }
  }

  if (hasFlower) {
    ctx.save();
    ctx.translate(-68, -68);
    ctx.fillStyle = gender === 'female' ? '#ffdf6b' : '#fff7e6';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 12, Math.sin(ang) * 12, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f28b30';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draws an expressive flat 2D cartoon cutout character onto a transparent canvas.
 * Supports male, female, and child designs with custom hair, clothes, and accessories.
 * Feet rest near y = CUTOUT_HEIGHT - 18 so the Three.js plane sits flush on y = 0.
 */
export function drawCharacterCutout(
  ctx: CanvasRenderingContext2D,
  scene: StoryScene,
  style: CharacterStyle,
  globalTime: number,
  audioLevel: number,
  animState?: CutoutAnimState,
  charDef?: CharacterDefinition,
  appearance?: CharacterAppearance
): void {
  ctx.clearRect(0, 0, CUTOUT_WIDTH, CUTOUT_HEIGHT);

  const pose = appearance?.pose || scene.pose;
  const expression = appearance?.expression || scene.expression;
  const prop = appearance?.prop ?? scene.prop;
  const gender = charDef?.gender || 'male';
  const age = charDef?.age || 'adult';
  const skinTone = charDef?.skinTone || style.skinTone;
  const shirtColor = charDef?.shirtColor || style.shirtColor;
  const shortsColor = charDef?.shortsColor || style.shortsColor;
  const hairStyle = charDef?.hairStyle || (gender === 'female' ? 'long' : 'short');
  const hairColor = charDef?.hairColor || '#2d201a';
  const clothes =
    charDef?.clothes || (gender === 'female' ? (age === 'child' ? 'dress' : 'blouse_skirt') : 'shirt');
  const accessories = Array.isArray(charDef?.accessories) ? charDef!.accessories : [];
  const hat = charDef?.hat || style.hat;
  const hasGlasses = charDef ? charDef.hasGlasses : style.hasGlasses;
  const hasFreckles = charDef ? charDef.hasFreckles : style.hasFreckles;
  const isSpeaking = appearance ? Boolean(appearance.isSpeaking) : true;
  const effectiveAudio = isSpeaking ? audioLevel : 0;

  const outline = '#24170f';
  const isRunning = pose === 'running';
  const isWalking = pose === 'walking' || pose === 'carrying' || isRunning;
  const isDigging = pose === 'digging';
  const isPlanting = pose === 'planting';
  const isHarvesting = pose === 'harvesting';
  const isSelling = pose === 'selling';
  const isBuying = pose === 'buying';
  const isSitting = pose === 'sitting';
  const isEating = pose === 'eating';
  const isSleeping = pose === 'sleeping';
  const isCrying = pose === 'crying';
  const isTalking = pose === 'talking';
  const isCelebrating = pose === 'celebrating';
  const isWaving = pose === 'waving';
  const isThinking = pose === 'thinking';
  const isPointing = pose === 'pointing';

  const strideSpeed = isRunning ? 12.5 : 7.0;
  const breathe = Math.sin(globalTime * (isSleeping ? 1.8 : 3.1)) * (isSleeping ? 7 : 5);
  const jumpOffset = isCelebrating
    ? -Math.abs(Math.sin(globalTime * 7.5)) * 42
    : isRunning
      ? -Math.abs(Math.sin(globalTime * strideSpeed)) * 18
      : 0;
  const walkBob = isWalking && !isRunning ? -Math.abs(Math.sin(globalTime * strideSpeed)) * 11 : 0;
  const crouchOffset = isPlanting ? 34 + Math.sin(globalTime * 2.8) * 10 : 0;
  const sitOffset = isSitting ? 46 : 0;
  const digCycle = isDigging ? Math.sin(globalTime * 4.2) : 0;
  const cryTremble = isCrying ? Math.sin(globalTime * 18) * 2.2 : 0;
  const bodyTilt = isDigging
    ? 0.13 + digCycle * 0.055
    : isPlanting
      ? 0.24 + Math.sin(globalTime * 2.8) * 0.07
      : isRunning
        ? 0.16 + Math.sin(globalTime * strideSpeed) * 0.06
        : isWalking
          ? Math.sin(globalTime * strideSpeed) * 0.04
          : isSleeping
            ? 0.14 + Math.sin(globalTime * 1.4) * 0.025
            : isCrying
              ? 0.06 + Math.sin(globalTime * 8) * 0.02
              : isThinking
                ? -0.05
                : isSelling
                  ? Math.sin(globalTime * 2.4) * 0.03
                  : Math.sin(globalTime * 1.8) * 0.024;

  ctx.save();
  ctx.translate(
    CUTOUT_WIDTH / 2 + cryTremble,
    CUTOUT_HEIGHT - 18 + jumpOffset + walkBob + crouchOffset + sitOffset
  );

  const isChild = age === 'child';
  const isFemale = gender === 'female';
  const rootScale = isChild ? 0.8 : isFemale ? 1.01 : 1.06;
  const facing: 1 | -1 = animState?.facing === -1 ? -1 : 1;
  ctx.scale(rootScale * facing, rootScale);

  const legLen = isChild ? 96 : 126;
  const legWidth = isChild ? 18 : 22;
  const shoeColor = isFemale ? '#73384a' : '#5c3c24';

  // Legs
  const drawLeg = (side: -1 | 1, stride: number) => {
    const hipX = side * (isChild ? 34 : 44);
    const hipY = -legLen + breathe * 0.25;
    const footX = side * (isChild ? 40 : 52) + stride * (isChild ? 24 : 32);
    const footY = stride !== 0 ? -Math.max(0, Math.abs(stride) * 16) : 0;
    const kneeX = (hipX + footX) / 2 + side * 7;
    const kneeY = (hipY + footY) / 2;

    ctx.strokeStyle = outline;
    ctx.lineWidth = legWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.quadraticCurveTo(kneeX, kneeY, footX, footY - 12);
    ctx.stroke();

    ctx.strokeStyle = skinTone;
    ctx.lineWidth = legWidth - 8;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.quadraticCurveTo(kneeX, kneeY, footX, footY - 12);
    ctx.stroke();

    // Cute white socks for children
    if (isChild) {
      ctx.strokeStyle = '#f5f2eb';
      ctx.lineWidth = legWidth - 7;
      ctx.beginPath();
      ctx.moveTo(footX, footY - 30);
      ctx.lineTo(footX, footY - 12);
      ctx.stroke();
    }

    ctx.fillStyle = shoeColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(footX + side * 11, footY - 10, isChild ? 22 : 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  // Simple grounded stool behind character when sitting
  if (isSitting) {
    ctx.save();
    ctx.fillStyle = '#8f5f32';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    drawRoundedRect(ctx, -64, -104, 128, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6c4521';
    ctx.fillRect(-52, -82, 16, 42);
    ctx.strokeRect(-52, -82, 16, 42);
    ctx.fillRect(36, -82, 16, 42);
    ctx.strokeRect(36, -82, 16, 42);
    ctx.restore();
  }

  const strideAmp = isRunning ? 1.35 : 1.0;
  const strideLeft = isSitting
    ? 0.35
    : isWalking
      ? Math.sin(globalTime * strideSpeed) * strideAmp
      : 0;
  const strideRight = isSitting
    ? -0.15
    : isWalking
      ? -Math.sin(globalTime * strideSpeed) * strideAmp
      : 0;
  drawLeg(-1, strideLeft);
  drawLeg(1, strideRight);

  // Small soil planting hole beside character when planting
  if (isPlanting) {
    const patT = (globalTime * 1.4) % 1;
    ctx.save();
    ctx.fillStyle = '#472f1a';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(118, -crouchOffset + 2, 46, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Sprout popping smoothly into the ground hole
    const sproutScale = 0.65 + Math.sin(patT * Math.PI) * 0.35;
    ctx.translate(118, -crouchOffset - 2);
    ctx.scale(sproutScale, sproutScale);
    ctx.strokeStyle = '#3d8e2e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -28);
    ctx.stroke();
    ctx.fillStyle = '#58c13f';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-12, -26, 13, 6.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(12, -30, 13, 6.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Realistic 4-phase digging cycle (0..1 ~ 1.39s per scoop):
  // 0.00-0.28 plunge into soil | 0.28-0.44 scoop | 0.44-0.76 lift with soil | 0.76-1.00 drop clumps & reset
  const digT = isDigging ? (globalTime * 0.72) % 1 : 0;
  const easeInOut = (v: number) => {
    const c = Math.max(0, Math.min(1, v));
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  };
  let digPlunge = 0; // 0 = lifted above soil, 1 = plunged cleanly into ground mound
  let digTiltExtra = 0;
  let digSoilOnBlade = 0; // 0..1 amount of dark soil sitting on the lifted blade
  let digClumpFallT = -1; // 0..1 falling clumps animation
  if (isDigging) {
    if (digT < 0.28) {
      const p = easeInOut(digT / 0.28);
      digPlunge = p;
      digTiltExtra = p * 0.09;
    } else if (digT < 0.44) {
      const p = (digT - 0.28) / 0.16;
      digPlunge = 1 - p * 0.14;
      digTiltExtra = 0.09 - p * 0.03;
      digSoilOnBlade = Math.min(1, p * 1.15);
    } else if (digT < 0.76) {
      const p = easeInOut((digT - 0.44) / 0.32);
      digPlunge = 0.86 - p * 0.86;
      digTiltExtra = 0.06 - p * 0.1;
      digSoilOnBlade = 1;
    } else {
      const p = (digT - 0.76) / 0.24;
      digPlunge = easeInOut(p) * 0.06;
      digTiltExtra = -0.04 + p * 0.04;
      digSoilOnBlade = Math.max(0, 1 - p * 2.4);
      digClumpFallT = p;
    }
  }

  // Recompute body tilt from the real digging phase so shoulders lean naturally with each push
  const torsoPivotY = (isChild ? -100 : -128) + breathe * 0.35;
  const effBodyTilt = isDigging ? 0.08 + digTiltExtra : bodyTilt;

  // Ground-space shovel anchors kept strictly to the RIGHT side so chest & face stay 100% clear!
  const digBladeWorld = {
    x: 132 + digPlunge * 8 + (digClumpFallT >= 0 ? Math.sin(digClumpFallT * Math.PI) * 14 : 0),
    y: -38 + digPlunge * 44, // lifts to -38 above soil, plunges to +6 directly INTO ground mound at y = 0!
  };
  const digHandleWorld = {
    x: 68 + digPlunge * 8, // cleanly beside right hip/waist, never across chest center!
    y: -222 + digPlunge * 26,
  };
  const digShaftVec = {
    x: digBladeWorld.x - digHandleWorld.x,
    y: digBladeWorld.y - digHandleWorld.y,
  };
  const digLowerGripWorld = {
    x: digHandleWorld.x + digShaftVec.x * 0.34,
    y: digHandleWorld.y + digShaftVec.y * 0.34,
  };
  const worldToTorso = (wx: number, wy: number) => {
    const dx = wx;
    const dy = wy - torsoPivotY;
    const c = Math.cos(-effBodyTilt);
    const s = Math.sin(-effBodyTilt);
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  };

  // Draw small dark tilled-soil mound right at the blade entry point (root-space ground y = 0)
  if (prop === 'shovel' && isDigging) {
    ctx.save();
    ctx.fillStyle = '#4a311c';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(86, 4);
    ctx.quadraticCurveTo(132, -16 - digPlunge * 4, 184, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle dark highlight clods on mound
    ctx.fillStyle = '#634328';
    ctx.beginPath();
    ctx.arc(114, -1, 5, 0, Math.PI * 2);
    ctx.arc(154, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Torso pivot
  const torsoBaseY = isChild ? -100 : -128;
  ctx.translate(0, torsoPivotY);
  ctx.rotate(effBodyTilt);

  // Backpack drawn behind torso so walking-to/from-school characters look authentic
  if (prop === 'backpack') {
    ctx.save();
    ctx.fillStyle = '#d9534f';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    drawRoundedRect(ctx, -(isChild ? 78 : 88), (isChild ? -168 : -214), isChild ? 156 : 176, isChild ? 108 : 132, 24);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5b82e';
    drawRoundedRect(ctx, -(isChild ? 44 : 50), (isChild ? -120 : -148), isChild ? 88 : 100, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const isDress = clothes === 'dress';
  const isBlouseSkirt = clothes === 'blouse_skirt';
  const isOveralls = clothes === 'overalls';
  const isVest = clothes === 'vest';
  const isTunic = clothes === 'tunic';

  const shoulderHalf = isChild ? 56 : isFemale ? 58 : 64;
  const torsoTop = isChild ? -172 : -220;
  const waistY = isChild ? -54 : -64;

  // Lower garment: skirt, dress hem, or shorts
  if (isDress) {
    // Full A-line dress
    ctx.fillStyle = shirtColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-shoulderHalf, torsoTop);
    ctx.quadraticCurveTo(0, torsoTop - 16, shoulderHalf, torsoTop);
    ctx.lineTo(shoulderHalf + 12, waistY - 8);
    ctx.quadraticCurveTo(shoulderHalf + 48, 22, shoulderHalf + 54, 34);
    ctx.quadraticCurveTo(0, 48, -(shoulderHalf + 54), 34);
    ctx.quadraticCurveTo(-(shoulderHalf + 48), 22, -(shoulderHalf + 12), waistY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent waist sash & bottom trim
    ctx.fillStyle = shortsColor;
    ctx.beginPath();
    ctx.moveTo(-(shoulderHalf + 10), waistY - 12);
    ctx.quadraticCurveTo(0, waistY, shoulderHalf + 10, waistY - 12);
    ctx.lineTo(shoulderHalf + 13, waistY + 12);
    ctx.quadraticCurveTo(0, waistY + 24, -(shoulderHalf + 13), waistY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-(shoulderHalf + 44), 22);
    ctx.quadraticCurveTo(0, 36, shoulderHalf + 44, 22);
    ctx.stroke();
  } else if (isBlouseSkirt) {
    // Flared skirt
    ctx.fillStyle = shortsColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-(shoulderHalf + 8), waistY - 6);
    ctx.lineTo(shoulderHalf + 8, waistY - 6);
    ctx.quadraticCurveTo(shoulderHalf + 42, 20, shoulderHalf + 48, 30);
    ctx.quadraticCurveTo(0, 44, -(shoulderHalf + 48), 30);
    ctx.quadraticCurveTo(-(shoulderHalf + 42), 20, -(shoulderHalf + 8), waistY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pleat lines
    ctx.strokeStyle = 'rgba(30, 16, 12, 0.22)';
    ctx.lineWidth = 3;
    for (const px of [-44, -15, 15, 44]) {
      ctx.beginPath();
      ctx.moveTo(px * 0.72, waistY);
      ctx.lineTo(px * 1.45, 32);
      ctx.stroke();
    }

    // Blouse top
    ctx.fillStyle = shirtColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-shoulderHalf, torsoTop);
    ctx.quadraticCurveTo(0, torsoTop - 16, shoulderHalf, torsoTop);
    ctx.lineTo(shoulderHalf + 12, waistY);
    ctx.quadraticCurveTo(0, waistY + 14, -(shoulderHalf + 12), waistY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Shorts (male / child / overalls)
    ctx.fillStyle = shortsColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-(shoulderHalf + 12), waistY - 4);
    ctx.lineTo(shoulderHalf + 12, waistY - 4);
    ctx.lineTo(shoulderHalf + 20, 16);
    ctx.lineTo(6, 16);
    ctx.lineTo(0, -18);
    ctx.lineTo(-6, 16);
    ctx.lineTo(-(shoulderHalf + 20), 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shirt / tunic
    ctx.fillStyle = shirtColor;
    ctx.beginPath();
    ctx.moveTo(-shoulderHalf, torsoTop);
    ctx.quadraticCurveTo(0, torsoTop - 18, shoulderHalf, torsoTop);
    ctx.lineTo(shoulderHalf + 16, waistY);
    ctx.quadraticCurveTo(0, waistY + 16, -(shoulderHalf + 16), waistY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isTunic) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(48, 28, 14, 0.16)';
      ctx.lineWidth = 2.5;
      for (let i = -100; i <= 100; i += 18) {
        ctx.beginPath();
        ctx.moveTo(i, torsoTop - 20);
        ctx.lineTo(i - 22, waistY + 20);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-100, torsoTop - 20 + i + 100);
        ctx.lineTo(100, torsoTop - 10 + i + 100);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (isOveralls) {
      ctx.fillStyle = shortsColor;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.5;
      drawRoundedRect(ctx, -(shoulderHalf - 10), torsoTop + 56, (shoulderHalf - 10) * 2, waistY - torsoTop - 52, 10);
      ctx.fill();
      ctx.stroke();
      // Straps + buttons
      for (const side of [-1, 1]) {
        ctx.fillStyle = shortsColor;
        ctx.fillRect(side * (shoulderHalf - 22) - 9, torsoTop, 18, 62);
        ctx.strokeRect(side * (shoulderHalf - 22) - 9, torsoTop, 18, 62);
        ctx.fillStyle = '#f5c74b';
        ctx.beginPath();
        ctx.arc(side * (shoulderHalf - 22), torsoTop + 60, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (isVest) {
      ctx.fillStyle = shortsColor;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-shoulderHalf, torsoTop);
      ctx.lineTo(-14, torsoTop + 14);
      ctx.lineTo(-14, waistY + 2);
      ctx.lineTo(-(shoulderHalf + 14), waistY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(shoulderHalf, torsoTop);
      ctx.lineTo(14, torsoTop + 14);
      ctx.lineTo(14, waistY + 2);
      ctx.lineTo(shoulderHalf + 14, waistY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Neckline skin cutout
  ctx.fillStyle = skinTone;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, torsoTop + 2, isChild ? 22 : 26, 17, 0, 0, Math.PI);
  ctx.fill();
  ctx.stroke();

  // Optional necklace accessory
  if (accessories.some((a) => /necklace|beads|pendant/.test(a.toLowerCase()))) {
    ctx.strokeStyle = '#ffd452';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, torsoTop + 8, 30, 22, 0, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#f59f00';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, torsoTop + 30, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const armYOffset = isChild ? 44 : 0;
  const drawArm = (sx: number, sy: number, ex: number, ey: number, hx: number, hy: number) => {
    ctx.strokeStyle = outline;
    ctx.lineWidth = isChild ? 17 : 20;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.strokeStyle = skinTone;
    ctx.lineWidth = isChild ? 10 : 12;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    ctx.fillStyle = skinTone;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(hx, hy, isChild ? 10.5 : 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  let lHand = { x: -46, y: -62 + armYOffset * 0.4 };
  let rHand = { x: 46, y: -62 + armYOffset * 0.4 };
  let lElbow = { x: -92, y: -120 + armYOffset * 0.5 };
  let rElbow = { x: 92, y: -120 + armYOffset * 0.5 };

  if (isDigging) {
    // Both hands grip the wooden handle cleanly on the RIGHT side — never blocking chest or face!
    lHand = worldToTorso(digHandleWorld.x, digHandleWorld.y);
    rHand = worldToTorso(digLowerGripWorld.x, digLowerGripWorld.y);
    lElbow = { x: -24, y: -112 + armYOffset * 0.4 + digPlunge * 10 };
    rElbow = { x: 102, y: -126 + armYOffset * 0.4 + digPlunge * 12 };
  } else if (isPlanting) {
    const reach = Math.sin(globalTime * 2.8) * 14;
    lElbow = { x: -72, y: -112 + armYOffset * 0.4 };
    lHand = { x: -28, y: -54 + armYOffset * 0.4 };
    rElbow = { x: 96, y: -102 + armYOffset * 0.4 };
    rHand = { x: 112 + reach * 0.4, y: -22 + reach * 0.9 };
  } else if (isHarvesting) {
    const pluck = Math.sin(globalTime * 4.5);
    lElbow = { x: -84, y: -116 + armYOffset * 0.4 };
    lHand = { x: -42, y: -68 + armYOffset * 0.4 };
    rElbow = { x: 96, y: -158 + armYOffset * 0.5 - pluck * 18 };
    rHand = { x: 104 + pluck * 28, y: -198 + armYOffset * 0.5 - Math.abs(pluck) * 26 };
  } else if (isSelling) {
    const gesture = Math.sin(globalTime * 3.4) * 18;
    lElbow = { x: -88, y: -126 + armYOffset * 0.5 };
    lHand = { x: -64, y: -74 + armYOffset * 0.4 };
    rElbow = { x: 98, y: -148 + armYOffset * 0.5 };
    rHand = { x: 126 + gesture, y: -116 - Math.abs(gesture) * 0.4 };
  } else if (isBuying) {
    const offer = Math.sin(globalTime * 3.2) * 10;
    lElbow = { x: -88, y: -122 + armYOffset * 0.5 };
    lHand = { x: -58, y: -72 + armYOffset * 0.4 };
    rElbow = { x: 96, y: -144 + armYOffset * 0.5 };
    rHand = { x: 118 + offer, y: -130 + armYOffset * 0.4 };
  } else if (isEating) {
    const chew = Math.sin(globalTime * 4.2);
    const lift = Math.max(0, chew);
    lElbow = { x: -88, y: -118 + armYOffset * 0.4 };
    lHand = { x: -44, y: -88 + armYOffset * 0.4 };
    rElbow = { x: 92, y: -148 + armYOffset * 0.5 };
    rHand = { x: 46 - lift * 22, y: -138 - lift * 94 + armYOffset * 0.5 };
  } else if (isSleeping) {
    lElbow = { x: -72, y: -142 + armYOffset * 0.5 };
    lHand = { x: -24, y: -214 + armYOffset * 0.7 };
    rElbow = { x: 76, y: -146 + armYOffset * 0.5 };
    rHand = { x: 26, y: -214 + armYOffset * 0.7 };
  } else if (isCrying) {
    const wipe = Math.sin(globalTime * 7.5) * 9;
    lElbow = { x: -88, y: -178 + armYOffset * 0.6 };
    lHand = { x: -34, y: -262 + armYOffset * 0.8 + wipe };
    rElbow = { x: 88, y: -178 + armYOffset * 0.6 };
    rHand = { x: 34, y: -262 + armYOffset * 0.8 - wipe };
  } else if (isTalking) {
    const talkWave = Math.sin(globalTime * 5.2);
    lElbow = { x: -94, y: -146 + armYOffset * 0.5 };
    lHand = { x: -82 - talkWave * 16, y: -102 + Math.abs(talkWave) * 14 + armYOffset * 0.4 };
    rElbow = { x: 96, y: -152 + armYOffset * 0.5 };
    rHand = { x: 94 + talkWave * 22, y: -118 - talkWave * 18 + armYOffset * 0.4 };
  } else if (isWaving) {
    lElbow = { x: -92, y: -126 + armYOffset * 0.5 };
    lHand = { x: -72, y: -66 + armYOffset * 0.4 };
    const wave = Math.sin(globalTime * 9) * 28;
    rElbow = { x: 98, y: -195 + armYOffset * 0.7 };
    rHand = { x: 124 + wave, y: -268 + armYOffset * 0.9 };
  } else if (isCelebrating) {
    const bounce = Math.sin(globalTime * 11) * 14;
    lElbow = { x: -98, y: -208 + armYOffset * 0.7 };
    lHand = { x: -112, y: -282 + armYOffset * 0.9 + bounce };
    rElbow = { x: 98, y: -208 + armYOffset * 0.7 };
    rHand = { x: 112, y: -282 + armYOffset * 0.9 - bounce };
  } else if (isThinking) {
    lElbow = { x: -90, y: -118 + armYOffset * 0.5 };
    lHand = { x: -24, y: -96 + armYOffset * 0.4 };
    rElbow = { x: 92, y: -175 + armYOffset * 0.7 };
    rHand = { x: 44, y: -234 + armYOffset * 0.9 };
  } else if (isPointing) {
    lElbow = { x: -92, y: -122 + armYOffset * 0.5 };
    lHand = { x: -64, y: -68 + armYOffset * 0.4 };
    rElbow = { x: 104, y: -180 + armYOffset * 0.6 };
    rHand = { x: 154, y: -188 + armYOffset * 0.6 + Math.sin(globalTime * 4) * 5 };
  } else if (isRunning) {
    const sw = Math.sin(globalTime * strideSpeed) * 44;
    lElbow = { x: -92, y: -148 + armYOffset * 0.5 };
    lHand = { x: -72 - sw * 0.85, y: -102 + Math.abs(sw) * 0.35 + armYOffset * 0.4 };
    rElbow = { x: 92, y: -148 + armYOffset * 0.5 };
    rHand = { x: 72 + sw * 0.85, y: -102 + Math.abs(sw) * 0.35 + armYOffset * 0.4 };
  } else if (isWalking && pose !== 'carrying') {
    const sw = Math.sin(globalTime * strideSpeed) * 24;
    lElbow = { x: -84, y: -136 + armYOffset * 0.5 };
    lHand = { x: -68 - sw * 0.6, y: -74 + armYOffset * 0.4 + Math.abs(sw) * 0.25 };
    rElbow = { x: 84, y: -136 + armYOffset * 0.5 };
    rHand = { x: 68 + sw * 0.6, y: -74 + armYOffset * 0.4 + Math.abs(sw) * 0.25 };
  } else if (pose === 'carrying') {
    lElbow = { x: -88, y: -118 + armYOffset * 0.5 };
    lHand = { x: -46, y: -72 + armYOffset * 0.4 };
    rElbow = { x: 88, y: -118 + armYOffset * 0.5 };
    rHand = { x: 46, y: -72 + armYOffset * 0.4 };
  } else if (isSitting) {
    lElbow = { x: -84, y: -120 + armYOffset * 0.4 };
    lHand = { x: -46, y: -64 + armYOffset * 0.4 };
    rElbow = { x: 84, y: -120 + armYOffset * 0.4 };
    rHand = { x: 46, y: -64 + armYOffset * 0.4 };
  }

  // Props — store shovel grip overlay data so wrapped fingers draw cleanly IN FRONT of the wooden handle
  let shovelGripOverlay: {
    angle: number;
    handles: Array<{ x: number; y: number }>;
  } | null = null;

  if (prop === 'shovel') {
    ctx.save();
    if (isDigging) {
      // Draw the digging shovel strictly in ground-aligned root coordinates so the blade touches/enters y=0!
      ctx.rotate(-effBodyTilt);
      ctx.translate(0, -torsoPivotY);

      const dx = digShaftVec.x;
      const dy = digShaftVec.y;
      const shaftLen = Math.hypot(dx, dy);
      const shaftAngle = Math.atan2(dy, dx) - Math.PI / 2;

      // Clip below ground mound line (y = +3) so the plunging blade genuinely sinks INTO the dark soil
      ctx.save();
      ctx.beginPath();
      ctx.rect(-260, -400, 520, 403);
      ctx.clip();

      ctx.save();
      ctx.translate(digHandleWorld.x, digHandleWorld.y);
      ctx.rotate(shaftAngle);

      // Wooden T-handle bar gripped directly by the left hand
      ctx.fillStyle = '#b4743f';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.5;
      drawRoundedRect(ctx, -20, -9, 40, 14, 6);
      ctx.fill();
      ctx.stroke();

      // Wooden shaft running straight through the right gripping hand down to the blade
      const bladeStart = Math.max(120, shaftLen - 64);
      ctx.fillStyle = '#9c6334';
      drawRoundedRect(ctx, -6.5, 4, 13, bladeStart + 8, 5);
      ctx.fill();
      ctx.stroke();

      // Steel collar
      ctx.fillStyle = '#9aa5b1';
      drawRoundedRect(ctx, -9.5, bladeStart - 4, 19, 15, 3);
      ctx.fill();
      ctx.stroke();

      // Steel spade blade reaching directly into the soil mound at exact ground line!
      ctx.fillStyle = '#cfd7df';
      ctx.beginPath();
      ctx.moveTo(-25, bladeStart + 8);
      ctx.lineTo(25, bladeStart + 8);
      ctx.lineTo(21, bladeStart + 46);
      ctx.quadraticCurveTo(0, bladeStart + 70, -21, bladeStart + 46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-11, bladeStart + 18);
      ctx.lineTo(-9, bladeStart + 42);
      ctx.stroke();

      // Dark tilled soil scoop lifted right on top of the steel blade during scoop & lift phases!
      if (digSoilOnBlade > 0.05) {
        ctx.fillStyle = '#4e331e';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(
          0,
          bladeStart + 24,
          19 * digSoilOnBlade,
          13 * digSoilOnBlade,
          0,
          Math.PI,
          Math.PI * 2
        );
        ctx.quadraticCurveTo(18 * digSoilOnBlade, bladeStart + 31, 0, bladeStart + 33);
        ctx.quadraticCurveTo(-18 * digSoilOnBlade, bladeStart + 31, -19 * digSoilOnBlade, bladeStart + 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
      ctx.restore(); // unclip ground mask

      // Falling small dark soil clumps tossing off the lifted blade back down onto the soil mound
      if (digClumpFallT >= 0 && digClumpFallT < 0.98) {
        ctx.save();
        ctx.fillStyle = '#523620';
        ctx.strokeStyle = '#2d1c10';
        ctx.lineWidth = 2;
        const clodSeeds = [
          { vx: 22, h: 24, r: 5.2, delay: 0.0 },
          { vx: 44, h: 32, r: 4.5, delay: 0.08 },
          { vx: 10, h: 18, r: 4.0, delay: 0.14 },
          { vx: 36, h: 22, r: 3.6, delay: 0.2 },
          { vx: -12, h: 16, r: 3.8, delay: 0.1 },
        ];
        for (const cl of clodSeeds) {
          const lt = (digClumpFallT - cl.delay) / (1 - cl.delay);
          if (lt <= 0 || lt >= 1) continue;
          const cx = digBladeWorld.x + cl.vx * lt;
          const cy =
            digBladeWorld.y -
            14 -
            Math.sin(lt * Math.PI) * cl.h +
            lt * lt * (2 - (digBladeWorld.y - 14));
          ctx.beginPath();
          ctx.arc(cx, Math.min(2, cy), cl.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw soil mound front rim in front of blade tip for crisp buried-in-soil depth
      ctx.save();
      ctx.fillStyle = '#3f2917';
      ctx.beginPath();
      ctx.ellipse(132, 2, 34, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      shovelGripOverlay = {
        angle: shaftAngle - effBodyTilt,
        handles: [
          { x: lHand.x, y: lHand.y },
          { x: rHand.x, y: rHand.y },
        ],
      };
    } else {
      // Hold shovel upright by its handle in the relaxed lower hand (never across the face/chin!)
      const useLeftHand = isThinking || isWaving || isCelebrating || isPointing;
      const anchor = useLeftHand ? lHand : rHand;
      const tilt = (useLeftHand ? 0.14 : -0.14) + Math.sin(globalTime * 2.1) * 0.018;
      ctx.translate(anchor.x, anchor.y);
      ctx.rotate(tilt);

      // Wooden T-grip handle held right at the palm (0, 0)
      ctx.fillStyle = '#b4743f';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.5;
      drawRoundedRect(ctx, -20, -14, 40, 14, 6);
      ctx.fill();
      ctx.stroke();

      // Wooden shaft extending down from the gripped handle toward the ground (exact touch near feet!)
      ctx.fillStyle = '#9c6334';
      drawRoundedRect(ctx, -6.5, -2, 13, 132, 5);
      ctx.fill();
      ctx.stroke();

      // Steel collar
      ctx.fillStyle = '#9aa5b1';
      drawRoundedRect(ctx, -9, 124, 18, 15, 3);
      ctx.fill();
      ctx.stroke();

      // Steel spade blade resting cleanly on the ground beside the feet
      ctx.fillStyle = '#cfd7df';
      ctx.beginPath();
      ctx.moveTo(-24, 136);
      ctx.lineTo(24, 136);
      ctx.lineTo(20, 174);
      ctx.quadraticCurveTo(0, 194, -20, 174);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-11, 144);
      ctx.lineTo(-9, 168);
      ctx.stroke();

      shovelGripOverlay = {
        angle: tilt,
        handles: [{ x: anchor.x, y: anchor.y }],
      };
    }
    ctx.restore();
  } else if (prop === 'basket') {
    const fill = Math.max(0, Math.min(1, animState?.basketFill ?? 1));
    const itemColor = animState?.basketItemColor || '#d9a86c';
    const itemKind: SaleItemKind = animState?.basketItemKind || 'parcel';
    const items: Array<[number, number, number]> = [
      [-26, -23, -0.35],
      [-5, -31, 0.15],
      [17, -27, 0.42],
      [33, -19, -0.22],
    ];
    ctx.save();
    ctx.translate(0, -68 + armYOffset * 0.4);
    const count = items.length;
    for (let idx = 0; idx < count; idx++) {
      const [mx, my, rot] = items[idx];
      const segStart = idx / count;
      const segEnd = (idx + 1) / count;
      const itemScale = Math.max(0, Math.min(1, (fill - segStart) / (segEnd - segStart)));
      if (itemScale <= 0.02) continue;
      ctx.save();
      ctx.translate(mx, my + (1 - itemScale) * 14);
      ctx.rotate(rot);
      drawSaleItemShape(ctx, itemKind, itemColor, outline, itemScale);
      ctx.restore();
    }
    ctx.fillStyle = '#c88d4b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-54, -16);
    ctx.lineTo(54, -16);
    ctx.lineTo(38, 34);
    ctx.lineTo(-38, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (fill < 0.25) {
      ctx.fillStyle = `rgba(58, 34, 15, ${(1 - fill * 4) * 0.65})`;
      ctx.beginPath();
      ctx.ellipse(0, -16, 48, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#8b5723';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-48, 2);
    ctx.lineTo(48, 2);
    ctx.moveTo(-42, 18);
    ctx.lineTo(42, 18);
    ctx.stroke();
    ctx.restore();
  } else if (prop === 'lantern') {
    const glowLvl = Math.max(0.08, Math.min(1, animState?.lanternGlow ?? 1));
    ctx.save();
    ctx.translate(lHand.x - 10, lHand.y + 42);
    const swing = Math.sin(globalTime * 3.5) * 0.14;
    ctx.rotate(swing);
    const glowRadius = 28 + 56 * glowLvl;
    const glow = ctx.createRadialGradient(0, 18, 4, 0, 18, glowRadius);
    glow.addColorStop(0, `rgba(255, 224, 120, ${(0.88 * glowLvl).toFixed(2)})`);
    glow.addColorStop(1, 'rgba(255, 190, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 18, glowRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -10);
    ctx.stroke();
    ctx.fillStyle = glowLvl > 0.35 ? '#ffe17d' : '#787162';
    drawRoundedRect(ctx, -18, -10, 36, 48, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3b2b1d';
    ctx.fillRect(-22, -16, 44, 10);
    ctx.fillRect(-22, 34, 44, 9);
    ctx.restore();
  } else if (prop === 'coin') {
    ctx.save();
    const spin = Math.max(0.25, Math.abs(Math.cos(globalTime * 4.5)));
    ctx.translate(rHand.x + 12, rHand.y - 34 + Math.sin(globalTime * 5) * 5);
    ctx.scale(spin, 1);
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e09f1f';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (prop === 'book') {
    ctx.save();
    ctx.translate(0, -82 + armYOffset * 0.4);
    ctx.fillStyle = '#e9e1cf';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(-42, -26);
    ctx.lineTo(-42, 24);
    ctx.lineTo(0, 30);
    ctx.lineTo(42, 24);
    ctx.lineTo(42, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 30);
    ctx.stroke();
    ctx.restore();
  } else if (prop === 'broom') {
    ctx.save();
    ctx.translate(rHand.x + 4, rHand.y);
    ctx.rotate(0.25 + Math.sin(globalTime * 5) * 0.1);
    ctx.strokeStyle = outline;
    ctx.fillStyle = '#a36b39';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, -6, -90, 12, 165, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2c26b';
    ctx.beginPath();
    ctx.moveTo(-14, 72);
    ctx.lineTo(14, 72);
    ctx.lineTo(34, 134);
    ctx.lineTo(-34, 134);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (prop === 'bag') {
    ctx.save();
    ctx.translate(-38, -110 + armYOffset * 0.4);
    ctx.fillStyle = '#b98b5b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 46, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (prop === 'seedling') {
    ctx.save();
    ctx.translate(rHand.x + 8, rHand.y - 8);
    // Soil root ball
    ctx.fillStyle = '#4e331e';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 10, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Stem & fresh green leaves
    ctx.strokeStyle = '#3b8c2c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -28);
    ctx.stroke();
    ctx.fillStyle = '#5ac441';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-13, -24, 14, 7, -0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(13, -28, 14, 7, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (prop === 'food') {
    ctx.save();
    ctx.translate(lHand.x + 28, lHand.y - 4);
    // Bowl
    ctx.fillStyle = '#d9534f';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Warm rice mound
    ctx.fillStyle = '#f9f5eb';
    ctx.beginPath();
    ctx.ellipse(0, -2, 23, 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Steam curl
    const steam = Math.sin(globalTime * 4) * 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.quadraticCurveTo(-12 + steam, -30, -4, -40);
    ctx.moveTo(8, -18);
    ctx.quadraticCurveTo(14 - steam, -28, 6, -38);
    ctx.stroke();
    ctx.restore();
  } else if (prop === 'water_can') {
    ctx.save();
    ctx.translate(rHand.x + 12, rHand.y + 4);
    ctx.rotate(0.28 + Math.sin(globalTime * 3.2) * 0.08);
    ctx.fillStyle = '#3f8eb8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, -20, -14, 40, 34, 6);
    ctx.fill();
    ctx.stroke();
    // Spout
    ctx.beginPath();
    ctx.moveTo(20, -4);
    ctx.lineTo(44, -20);
    ctx.lineTo(48, -10);
    ctx.lineTo(20, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Visible backpack straps over shoulders when wearing backpack
  if (prop === 'backpack') {
    ctx.save();
    ctx.strokeStyle = '#993330';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-(shoulderHalf - 18), torsoTop + 6);
    ctx.lineTo(-(shoulderHalf - 12), waistY - 12);
    ctx.moveTo(shoulderHalf - 18, torsoTop + 6);
    ctx.lineTo(shoulderHalf - 12, waistY - 12);
    ctx.stroke();
    ctx.restore();
  }

  // Received sale item held in buyer's hands (works for any item type!)
  if (animState?.receivedItemKind) {
    ctx.save();
    ctx.translate(rHand.x + 10, rHand.y - 12);
    if (animState.receivedItemKind === 'mango') {
      drawSaleItemShape(ctx, 'mango', animState.receivedItemColor || '#ffd42b', outline, 1.05);
      ctx.translate(-16, -6);
      ctx.rotate(-0.35);
      drawSaleItemShape(ctx, 'mango', animState.receivedItemColor || '#ffd42b', outline, 0.92);
    } else {
      drawSaleItemShape(
        ctx,
        animState.receivedItemKind,
        animState.receivedItemColor || '#d9a86c',
        outline,
        1.15
      );
    }
    ctx.restore();
  }

  // Arms
  drawArm(-(shoulderHalf - 4), torsoTop + 24, lElbow.x, lElbow.y, lHand.x, lHand.y);
  drawArm(shoulderHalf - 4, torsoTop + 24, rElbow.x, rElbow.y, rHand.x, rHand.y);

  // Draw curled gripping fingers wrapping in front of the shovel handle so the grip reads unmistakably
  if (shovelGripOverlay) {
    for (const h of shovelGripOverlay.handles) {
      ctx.save();
      ctx.translate(h.x, h.y);
      ctx.rotate(shovelGripOverlay.angle);
      ctx.fillStyle = skinTone;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      for (const fy of [-6, 0, 6]) {
        drawRoundedRect(ctx, -9.5, fy - 3.2, 19, 6.4, 3.2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Head (children have slightly larger head-to-body ratio for authentic cartoon charm)
  const headY = (isChild ? -274 : -310) + Math.sin(globalTime * 3.1 + 0.5) * 3;
  const headTilt =
    expression === 'tired'
      ? -0.09
      : isThinking
        ? 0.08
        : Math.sin(globalTime * 2.2) * 0.03;
  const headScale = isChild ? 1.12 : 1.0;

  ctx.save();
  ctx.translate(0, headY);
  ctx.rotate(headTilt);
  ctx.scale(headScale, headScale);

  // Back hair layer (behind ears & head)
  drawBackHair(ctx, hairStyle, hairColor, outline, gender, age);

  // Ears
  ctx.fillStyle = skinTone;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(-98, 8, 17, 22, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(98, 8, 17, 22, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Optional earrings for female characters
  if (isFemale && accessories.some((a) => /earring|hoop|pearl/.test(a.toLowerCase()))) {
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(-98, 28, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(98, 28, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head shape
  ctx.fillStyle = skinTone;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 96, isChild ? 96 : 102, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front hair / fringe
  drawFrontHair(ctx, hairStyle, hairColor, outline, gender, hat);

  // Rosy cheeks & freckles
  ctx.fillStyle = isFemale || isChild ? 'rgba(242, 108, 122, 0.5)' : 'rgba(235, 110, 105, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-56, 36, isChild ? 20 : 17, isChild ? 12 : 11, 0, 0, Math.PI * 2);
  ctx.ellipse(56, 36, isChild ? 20 : 17, isChild ? 12 : 11, 0, 0, Math.PI * 2);
  ctx.fill();
  if (hasFreckles) {
    ctx.fillStyle = '#5a311e';
    for (const [fx, fy] of [
      [-62, 34],
      [-51, 41],
      [-45, 32],
      [62, 34],
      [51, 41],
      [45, 32],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Blinking
  const blinkPhase = (globalTime + (charDef?.id?.length || 0) * 0.7) % 3.6;
  const isBlinking = blinkPhase > 3.46 || expression === 'sleeping' || isSleeping;

  const drawEye = (ex: number, side: -1 | 1) => {
    ctx.save();
    ctx.translate(ex, 4);
    if (isBlinking) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 2, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (expression === 'happy') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 8, 17, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      const eyeH =
        expression === 'surprised'
          ? 24
          : expression === 'tired'
            ? 17
            : isChild
              ? 23
              : 21;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, isChild ? 21 : 20, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const pupilY = expression === 'tired' ? 5 : 1;
      const pupilR = expression === 'surprised' ? 6.5 : isChild ? 10 : 8.5;
      ctx.fillStyle = '#1e1612';
      ctx.beginPath();
      ctx.arc(0, pupilY, pupilR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3.5, pupilY - 3.5, isChild ? 3.8 : 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Cute eyelashes for female characters
      if (isFemale) {
        ctx.strokeStyle = outline;
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * 14, -14);
        ctx.lineTo(side * 24, -22);
        ctx.moveTo(side * 18, -6);
        ctx.lineTo(side * 26, -11);
        ctx.stroke();
      }

      if (expression === 'tired' || expression === 'sad') {
        ctx.fillStyle = skinTone;
        ctx.beginPath();
        ctx.ellipse(0, -10, 21, 13, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = outline;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-20, -2);
        ctx.quadraticCurveTo(0, 3, 20, -2);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  drawEye(-34, -1);
  drawEye(34, 1);

  if (hasGlasses) {
    ctx.strokeStyle = '#3a3430';
    ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(215, 240, 255, 0.16)';
    ctx.beginPath();
    ctx.arc(-34, 4, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(34, 4, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.lineTo(7, 4);
    ctx.moveTo(-61, 4);
    ctx.lineTo(-93, -2);
    ctx.moveTo(61, 4);
    ctx.lineTo(93, -2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-34, 4, 19, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(34, 4, 19, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
  }

  // Eyebrows
  ctx.strokeStyle = outline;
  ctx.lineWidth = isFemale ? 4.4 : 5.5;
  ctx.lineCap = 'round';
  if (expression === 'tired' || expression === 'sad') {
    ctx.beginPath();
    ctx.moveTo(-54, -24);
    ctx.lineTo(-18, -32);
    ctx.moveTo(54, -24);
    ctx.lineTo(18, -32);
    ctx.stroke();
  } else if (expression === 'determined') {
    ctx.beginPath();
    ctx.moveTo(-54, -34);
    ctx.lineTo(-18, -22);
    ctx.moveTo(54, -34);
    ctx.lineTo(18, -22);
    ctx.stroke();
  } else if (expression === 'surprised') {
    ctx.beginPath();
    ctx.arc(-34, -28, 18, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(34, -28, 18, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-50, -30);
    ctx.lineTo(-18, -32);
    ctx.moveTo(18, -32);
    ctx.lineTo(50, -30);
    ctx.stroke();
  }

  // Nose
  ctx.fillStyle = '#7e4e30';
  ctx.beginPath();
  ctx.ellipse(0, 26, isChild ? 5.5 : 7, isChild ? 4 : 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated lip-synced mouth (only moves for whoever isSpeaking!)
  const talkingOpen = Math.max(0, Math.min(1, effectiveAudio * 2.2));
  ctx.save();
  ctx.translate(0, 56);
  if (expression === 'tired') {
    const mouthH = 18 + talkingOpen * 10;
    ctx.fillStyle = '#4e161b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, mouthH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ea6a77';
    ctx.beginPath();
    ctx.ellipse(0, 12, 11, 10, 0, 0, Math.PI);
    ctx.fill();
  } else if (expression === 'happy') {
    ctx.fillStyle = '#4e161b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, -6, 24 + talkingOpen * 4, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ea6a77';
    ctx.beginPath();
    ctx.ellipse(0, 12, 13, 8, 0, 0, Math.PI);
    ctx.fill();
  } else if (expression === 'surprised') {
    ctx.fillStyle = '#4e161b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 21 + talkingOpen * 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'sad') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 20, 20, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  } else {
    const h = 5 + talkingOpen * 16;
    ctx.fillStyle = '#4e161b';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    if (h > 8) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ea6a77';
      ctx.beginPath();
      ctx.ellipse(0, h * 0.45, 11, h * 0.4, 0, 0, Math.PI);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(0, 9, 18, 0);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Crying animated teardrops rolling down cheeks
  if (isCrying) {
    for (const side of [-1, 1]) {
      const tearShift = ((globalTime * 54 + (side > 0 ? 12 : 0)) % 36);
      ctx.fillStyle = '#56ccf2';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 42, 16 + tearShift);
      ctx.quadraticCurveTo(side * 42 - 9, 32 + tearShift, side * 42, 36 + tearShift);
      ctx.quadraticCurveTo(side * 42 + 9, 32 + tearShift, side * 42, 16 + tearShift);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Sleeping floating Zzz marks above head
  if (isSleeping) {
    ctx.save();
    ctx.fillStyle = '#dbeafe';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 3;
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let z = 0; z < 3; z++) {
      const phase = ((globalTime * 0.9 + z * 0.33) % 1);
      ctx.globalAlpha = Math.max(0, 1 - phase);
      ctx.strokeText('Z', 92 + phase * 34, -84 - phase * 58);
      ctx.fillText('Z', 92 + phase * 34, -84 - phase * 58);
    }
    ctx.restore();
  }

  // Sweat drop (only when no sweat emote bubble is active so we never double up)
  const activeEmote: CharacterEmote = animState?.emote || 'none';
  if (scene.sweatDrops && isSpeaking && activeEmote !== 'sweat') {
    const dropShift = (globalTime * 28) % 24;
    ctx.fillStyle = '#73d7ff';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-72, -32 + dropShift);
    ctx.quadraticCurveTo(-84, -8 + dropShift, -72, -4 + dropShift);
    ctx.quadraticCurveTo(-60, -8 + dropShift, -72, -32 + dropShift);
    ctx.fill();
    ctx.stroke();
  }

  // Head accessories (ribbon, bow, flower, bandana)
  drawHeadAccessories(ctx, accessories, hairStyle, outline, gender);

  // Hat
  if (hat === 'straw') {
    ctx.save();
    ctx.translate(0, -68);
    ctx.rotate(0.06);
    ctx.fillStyle = '#d9b563';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 136, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(120, 82, 24, 0.32)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 12, 112, 26, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e5c470';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -2, 74, 52, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(0, 20, -74, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#c83430';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-74, -2);
    ctx.quadraticCurveTo(0, 20, 74, -2);
    ctx.lineTo(72, -16);
    ctx.quadraticCurveTo(0, 4, -72, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(120, 82, 24, 0.25)';
    ctx.lineWidth = 2;
    for (let x = -50; x <= 50; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, -46);
      ctx.lineTo(x * 0.7, -14);
      ctx.stroke();
    }
    ctx.restore();
  } else if (hat === 'cap') {
    ctx.save();
    ctx.translate(0, -56);
    ctx.fillStyle = isFemale ? '#c84b7a' : '#2d68b8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 88, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(42, 4, 72, 18, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Animated single emote beside the reacting character's head (with pop-in spring)
  if (activeEmote !== 'none') {
    const rawP = Math.max(0, Math.min(1, animState?.emoteProgress ?? 1));
    // Smooth back-out spring pop-in
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const popScale =
      rawP >= 1
        ? 1
        : Math.max(0.01, 1 + c3 * Math.pow(rawP - 1, 3) + c1 * Math.pow(rawP - 1, 2));
    const bob = Math.sin(globalTime * 4.8) * 3.5;
    drawCharacterEmote(ctx, activeEmote, popScale, bob, outline, globalTime);
  }

  ctx.restore(); // head
  ctx.restore(); // root
}

function drawCharacterEmote(
  ctx: CanvasRenderingContext2D,
  emote: CharacterEmote,
  popScale: number,
  bob: number,
  outline: string,
  globalTime: number
) {
  if (emote === 'none') return;

  ctx.save();
  // Position clearly beside upper-right of the character's head (staying inside 512px canvas bounds)
  ctx.translate(118, -96 + bob);
  ctx.scale(popScale, popScale);

  // Clean crisp speech/reaction badge so the emote reads sharply against any 3D background
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Small tail pointing toward the character's head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-22, 22);
  ctx.lineTo(-37, 36);
  ctx.lineTo(-10, 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-21, 23);
  ctx.lineTo(-37, 36);
  ctx.lineTo(-11, 30);
  ctx.stroke();

  if (emote === 'question') {
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 1.5;
    ctx.font = '900 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
  } else if (emote === 'exclamation') {
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.5;
    ctx.font = '900 46px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
  } else if (emote === 'heart') {
    const pulse = 1 + Math.sin(globalTime * 7.0) * 0.08;
    ctx.save();
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.bezierCurveTo(-24, 2, -26, -20, -10, -20);
    ctx.bezierCurveTo(-3, -20, 0, -13, 0, -10);
    ctx.bezierCurveTo(0, -13, 3, -20, 10, -20);
    ctx.bezierCurveTo(26, -20, 24, 2, 0, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cute shine dot
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-9, -10, 4.5, 2.8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (emote === 'lightbulb') {
    // Glow rays
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI * 0.85 + (i / 4) * Math.PI * 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 20, -4 + Math.sin(ang) * 20);
      ctx.lineTo(Math.cos(ang) * 27, -4 + Math.sin(ang) * 27);
      ctx.stroke();
    }
    // Bulb glass
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -5, 13, Math.PI * 0.75, Math.PI * 2.25);
    ctx.lineTo(7, 11);
    ctx.lineTo(-7, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bulb base
    ctx.fillStyle = '#6b7280';
    drawRoundedRect(ctx, -7, 11, 14, 8, 2);
    ctx.fill();
    ctx.stroke();
  } else if (emote === 'sweat') {
    // Blue teardrop inside the reaction bubble
    const dropBob = Math.sin(globalTime * 5.5) * 2;
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -19 + dropBob);
    ctx.quadraticCurveTo(18, 4 + dropBob, 14, 13 + dropBob);
    ctx.arc(0, 10 + dropBob, 14.5, 0.15, Math.PI - 0.15);
    ctx.quadraticCurveTo(-18, 4 + dropBob, 0, -19 + dropBob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Water highlight
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(-5, 6 + dropBob, 3.2, 6, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
