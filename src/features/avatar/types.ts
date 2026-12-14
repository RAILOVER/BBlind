export type SkinTone =
  | 'porcelain'
  | 'peach'
  | 'wheat'
  | 'sand'
  | 'amber'
  | 'umber'
  | 'chestnut'
  | 'ebony';
export type HairStyle = 'bob' | 'softFringe';
export type HairColor =
  | 'ink'
  | 'espresso'
  | 'chestnut'
  | 'copper'
  | 'honey'
  | 'silver'
  | 'lavender'
  | 'mint';
export type Top = 'tee' | 'hoodie' | 'sweater' | 'shirt' | 'jacket';
export type AvatarColor =
  | 'white'
  | 'cream'
  | 'black'
  | 'navy'
  | 'sage'
  | 'sky'
  | 'coral'
  | 'magenta'
  | 'lilac'
  | 'mustard';
export type TopColor = AvatarColor;
export type BottomColor = AvatarColor;
export type Bottom = 'jeans' | 'joggers' | 'shorts' | 'skirt';
export type Hat = 'none' | 'bucket' | 'beanie' | 'cap_back' | 'cap_front' | 'beret';
export type Glasses = 'none' | 'round' | 'square' | 'sunglasses';
export type EyeStyle = 'button' | 'starry';
export type Facing = 'left' | 'right' | 'front';

export interface AvatarSpec {
  skin: SkinTone;
  hairStyle: HairStyle;
  hairColor: HairColor;
  top: Top;
  topColor: TopColor;
  bottom: Bottom;
  bottomColor: BottomColor;
  hat: Hat;
  glasses: Glasses;
  eyes: EyeStyle;
  facing: Facing;
}

export type AvatarMood = 'neutral' | 'happy' | 'laugh' | 'love' | 'surprised';
export type AvatarReactionMood = 'happy' | 'laugh' | 'love' | 'shock' | 'wink';
export type AvatarPart = keyof AvatarSpec;

export const DEFAULT_AVATAR: AvatarSpec = {
  skin: 'peach',
  hairStyle: 'softFringe',
  hairColor: 'ink',
  top: 'tee',
  topColor: 'white',
  bottom: 'shorts',
  bottomColor: 'sky',
  hat: 'none',
  glasses: 'none',
  eyes: 'button',
  facing: 'right',
};

const skinTones: SkinTone[] = [
  'porcelain',
  'peach',
  'wheat',
  'sand',
  'amber',
  'umber',
  'chestnut',
  'ebony',
];
const hairStyles: HairStyle[] = ['bob', 'softFringe'];
const hairColors: HairColor[] = [
  'ink',
  'espresso',
  'chestnut',
  'copper',
  'honey',
  'silver',
  'lavender',
  'mint',
];
const eyeStyles: EyeStyle[] = ['button', 'starry'];
const facings: Facing[] = ['left', 'right', 'front'];

const legacySkin: Record<string, SkinTone> = {
  light: 'peach',
  warm: 'wheat',
  tan: 'sand',
  brown: 'chestnut',
  deep: 'ebony',
  bronze: 'amber',
};
const legacyHair: Record<string, HairStyle> = {
  short: 'bob',
  buzz: 'bob',
  spiky: 'bob',
  crop: 'bob',
  long: 'softFringe',
  wavy_long: 'softFringe',
  ponytail: 'softFringe',
  bun: 'softFringe',
  curls: 'softFringe',
  pigtails: 'softFringe',
};
const legacyHairColor: Record<string, HairColor> = {
  black: 'ink',
  dark_brown: 'espresso',
  brown: 'chestnut',
  ginger: 'copper',
  blonde: 'honey',
  pink: 'lavender',
  lilac: 'lavender',
  blue: 'mint',
};

const avatarValues: Record<AvatarPart, readonly string[]> = {
  skin: skinTones,
  hairStyle: hairStyles,
  hairColor: hairColors,
  top: ['tee'],
  topColor: ['white'],
  bottom: ['shorts'],
  bottomColor: ['sky'],
  hat: ['none'],
  glasses: ['none'],
  eyes: eyeStyles,
  facing: facings,
};

const catalogPartByAvatarPart: Partial<Record<AvatarPart, string>> = {
  skin: 'skin',
  hairStyle: 'hair',
  hairColor: 'hairColor',
};

const avatarPartByCatalogPart: Record<string, AvatarPart> = {
  skin: 'skin',
  hair: 'hairStyle',
  hairColor: 'hairColor',
};

function randomItem<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

export function randomAvatar(): AvatarSpec {
  return {
    skin: randomItem(skinTones),
    hairStyle: randomItem(hairStyles),
    hairColor: randomItem(hairColors),
    top: 'tee',
    topColor: 'white',
    bottom: 'shorts',
    bottomColor: 'sky',
    hat: 'none',
    glasses: 'none',
    eyes: randomItem(eyeStyles),
    facing: randomItem(facings),
  };
}

export function normalizeAvatar(value: unknown): AvatarSpec {
  const input =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const legacyHairStyle = String(input.hairStyle ?? input.hair ?? '');
  const legacySkinTone = String(input.skin ?? input.skinTone ?? '');
  const skin = legacySkin[legacySkinTone] ?? legacySkinTone;
  const hairStyle = legacyHair[legacyHairStyle] ?? legacyHairStyle;
  const hairColorValue =
    legacyHairColor[String(input.hairColor ?? '')] ?? String(input.hairColor ?? '');
  const eyeValue =
    input.eyes === 'starry' || input.eyes === 'sparkle' ? 'starry' : 'button';

  return {
    skin: skinTones.includes(skin as SkinTone) ? (skin as SkinTone) : DEFAULT_AVATAR.skin,
    hairStyle: hairStyles.includes(hairStyle as HairStyle)
      ? (hairStyle as HairStyle)
      : DEFAULT_AVATAR.hairStyle,
    hairColor: hairColors.includes(hairColorValue as HairColor)
      ? (hairColorValue as HairColor)
      : DEFAULT_AVATAR.hairColor,
    top: DEFAULT_AVATAR.top,
    topColor: DEFAULT_AVATAR.topColor,
    bottom: DEFAULT_AVATAR.bottom,
    bottomColor: DEFAULT_AVATAR.bottomColor,
    hat: DEFAULT_AVATAR.hat,
    glasses: DEFAULT_AVATAR.glasses,
    eyes: eyeValue as EyeStyle,
    facing: facings.includes(input.facing as Facing) ? (input.facing as Facing) : DEFAULT_AVATAR.facing,
  };
}

export function catalogPartForAvatarPart(part: AvatarPart): string | null {
  return catalogPartByAvatarPart[part] ?? null;
}

export function avatarOptionForCatalogSkin(
  part: string,
  value: string
): { part: AvatarPart; value: string } | null {
  const avatarPart = avatarPartByCatalogPart[part];
  if (!avatarPart) return null;

  let avatarValue = value;
  if (avatarPart === 'skin') avatarValue = legacySkin[value] ?? value;
  if (avatarPart === 'hairStyle') avatarValue = legacyHair[value] ?? value;
  if (avatarPart === 'hairColor') avatarValue = legacyHairColor[value] ?? value;

  return avatarValues[avatarPart].includes(avatarValue) ? { part: avatarPart, value: avatarValue } : null;
}
