export type SkinTone = 'porcelain' | 'light' | 'warm' | 'tan' | 'brown' | 'deep';
export type HairStyle =
  | 'long'
  | 'bob'
  | 'short'
  | 'buzz'
  | 'ponytail'
  | 'bun'
  | 'curls'
  | 'spiky'
  | 'wavy_long'
  | 'pigtails';
export type HairColor = 'black' | 'dark_brown' | 'brown' | 'ginger' | 'blonde' | 'pink' | 'lilac' | 'blue';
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
export type EyeStyle = 'round' | 'sleepy' | 'sparkle' | 'lashes';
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
  skin: 'light',
  hairStyle: 'long',
  hairColor: 'black',
  top: 'tee',
  topColor: 'cream',
  bottom: 'jeans',
  bottomColor: 'sky',
  hat: 'bucket',
  glasses: 'none',
  eyes: 'lashes',
  facing: 'right',
};

const skinTones: SkinTone[] = ['porcelain', 'light', 'warm', 'tan', 'brown', 'deep'];
const hairStyles: HairStyle[] = [
  'long',
  'bob',
  'short',
  'buzz',
  'ponytail',
  'bun',
  'curls',
  'spiky',
  'wavy_long',
  'pigtails',
];
const hairColors: HairColor[] = ['black', 'dark_brown', 'brown', 'ginger', 'blonde', 'pink', 'lilac', 'blue'];
const tops: Top[] = ['tee', 'hoodie', 'sweater', 'shirt', 'jacket'];
const colors: AvatarColor[] = [
  'white',
  'cream',
  'black',
  'navy',
  'sage',
  'sky',
  'coral',
  'magenta',
  'lilac',
  'mustard',
];
const bottoms: Bottom[] = ['jeans', 'joggers', 'shorts', 'skirt'];
const hats: Hat[] = ['none', 'bucket', 'beanie', 'cap_back', 'cap_front', 'beret'];
const glasses: Glasses[] = ['none', 'round', 'square', 'sunglasses'];
const eyeStyles: EyeStyle[] = ['round', 'sleepy', 'sparkle', 'lashes'];
const facings: Facing[] = ['left', 'right', 'front'];

const legacySkin: Record<string, SkinTone> = { peach: 'light', bronze: 'brown' };
const legacyHair: Record<string, HairStyle> = { crop: 'short' };
const legacyTop: Record<string, Top> = { turtleneck: 'sweater', varsity: 'jacket' };
const legacyHat: Record<string, Hat> = {
  cap: 'cap_front',
  headphones: 'none',
  halo: 'none',
  crown: 'none',
};
const legacyGlasses: Record<string, Glasses> = { shades: 'sunglasses', visor: 'sunglasses', heart: 'round' };
const legacyTopColor: Record<string, AvatarColor> = { ink: 'black', mint: 'sage' };

const avatarValues: Record<AvatarPart, readonly string[]> = {
  skin: skinTones,
  hairStyle: hairStyles,
  hairColor: hairColors,
  top: tops,
  topColor: colors,
  bottom: bottoms,
  bottomColor: colors,
  hat: hats,
  glasses,
  eyes: eyeStyles,
  facing: facings,
};

const catalogPartByAvatarPart: Partial<Record<AvatarPart, string>> = {
  skin: 'skin',
  hairStyle: 'hair',
  hairColor: 'hairColor',
  top: 'top',
  topColor: 'topColor',
  hat: 'headwear',
  glasses: 'eyewear',
};

const avatarPartByCatalogPart: Record<string, AvatarPart> = {
  skin: 'skin',
  hair: 'hairStyle',
  hairColor: 'hairColor',
  top: 'top',
  topColor: 'topColor',
  headwear: 'hat',
  eyewear: 'glasses',
};

function randomItem<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

export function randomAvatar(): AvatarSpec {
  return {
    skin: randomItem(skinTones),
    hairStyle: randomItem(hairStyles),
    hairColor: randomItem(['black', 'dark_brown', 'brown', 'ginger', 'blonde']),
    top: randomItem(['tee', 'hoodie', 'sweater', 'shirt']),
    topColor: randomItem(colors),
    bottom: randomItem(bottoms),
    bottomColor: randomItem(colors),
    hat: randomItem(hats),
    glasses: randomItem(glasses),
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
  const legacyTopStyle = String(input.top ?? '');
  const legacyHatStyle = String(input.hat ?? input.headwear ?? '');
  const legacyGlassesStyle = String(input.glasses ?? input.eyewear ?? '');
  const legacySkinTone = String(input.skin ?? '');
  const legacyShirtColor = String(input.topColor ?? '');

  const skin = legacySkin[legacySkinTone] ?? legacySkinTone;
  const hairStyle = legacyHair[legacyHairStyle] ?? legacyHairStyle;
  const top = legacyTop[legacyTopStyle] ?? legacyTopStyle;
  const hat = legacyHat[legacyHatStyle] ?? legacyHatStyle;
  const eyewear = legacyGlasses[legacyGlassesStyle] ?? legacyGlassesStyle;
  const topColor = legacyTopColor[legacyShirtColor] ?? legacyShirtColor;

  return {
    skin: skinTones.includes(skin as SkinTone) ? (skin as SkinTone) : DEFAULT_AVATAR.skin,
    hairStyle: hairStyles.includes(hairStyle as HairStyle)
      ? (hairStyle as HairStyle)
      : DEFAULT_AVATAR.hairStyle,
    hairColor: hairColors.includes(input.hairColor as HairColor)
      ? (input.hairColor as HairColor)
      : DEFAULT_AVATAR.hairColor,
    top: tops.includes(top as Top) ? (top as Top) : DEFAULT_AVATAR.top,
    topColor: colors.includes(topColor as AvatarColor) ? (topColor as AvatarColor) : DEFAULT_AVATAR.topColor,
    bottom: bottoms.includes(input.bottom as Bottom) ? (input.bottom as Bottom) : DEFAULT_AVATAR.bottom,
    bottomColor: colors.includes(input.bottomColor as AvatarColor)
      ? (input.bottomColor as AvatarColor)
      : DEFAULT_AVATAR.bottomColor,
    hat: hats.includes(hat as Hat) ? (hat as Hat) : DEFAULT_AVATAR.hat,
    glasses: glasses.includes(eyewear as Glasses) ? (eyewear as Glasses) : DEFAULT_AVATAR.glasses,
    eyes: eyeStyles.includes(input.eyes as EyeStyle) ? (input.eyes as EyeStyle) : DEFAULT_AVATAR.eyes,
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
  if (part === 'headwear' && ['headphones', 'halo', 'crown'].includes(value)) return null;
  if (part === 'eyewear' && ['visor', 'heart'].includes(value)) return null;
  const avatarPart = avatarPartByCatalogPart[part];
  if (!avatarPart) return null;

  let avatarValue = value;
  if (avatarPart === 'skin') avatarValue = legacySkin[value] ?? value;
  if (avatarPart === 'hairStyle') avatarValue = legacyHair[value] ?? value;
  if (avatarPart === 'top') avatarValue = legacyTop[value] ?? value;
  if (avatarPart === 'hat') avatarValue = legacyHat[value] ?? value;
  if (avatarPart === 'glasses') avatarValue = legacyGlasses[value] ?? value;
  if (avatarPart === 'topColor') avatarValue = legacyTopColor[value] ?? value;

  return avatarValues[avatarPart].includes(avatarValue) ? { part: avatarPart, value: avatarValue } : null;
}
