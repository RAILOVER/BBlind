export type SkinTone = 'porcelain' | 'peach' | 'tan' | 'bronze' | 'deep';
export type HairStyle = 'buzz' | 'crop' | 'bob' | 'long' | 'curls' | 'bun';
export type HairColor = 'black' | 'brown' | 'blonde' | 'ginger' | 'pink' | 'blue';
export type Eyewear = 'none' | 'round' | 'shades' | 'visor' | 'heart';
export type Headwear = 'none' | 'beanie' | 'cap' | 'headphones' | 'halo' | 'crown';
export type Top = 'tee' | 'hoodie' | 'turtleneck' | 'jacket' | 'varsity';
export type TopColor = 'ink' | 'coral' | 'magenta' | 'cream' | 'sky' | 'mint';

export interface AvatarSpec {
  skin: SkinTone;
  hair: HairStyle;
  hairColor: HairColor;
  eyewear: Eyewear;
  headwear: Headwear;
  top: Top;
  topColor: TopColor;
}

export type AvatarMood = 'idle' | 'happy' | 'laugh' | 'love' | 'shock' | 'wink';

export const DEFAULT_AVATAR: AvatarSpec = {
  skin: 'peach',
  hair: 'crop',
  hairColor: 'brown',
  eyewear: 'shades',
  headwear: 'none',
  top: 'hoodie',
  topColor: 'coral',
};

const skinTones: SkinTone[] = ['porcelain', 'peach', 'tan', 'bronze', 'deep'];
const hairStyles: HairStyle[] = ['buzz', 'crop', 'bob', 'long', 'curls', 'bun'];
const hairColors: HairColor[] = ['black', 'brown', 'blonde', 'ginger', 'pink', 'blue'];
const eyewearStyles: Eyewear[] = ['none', 'round', 'shades', 'visor', 'heart'];
const headwearStyles: Headwear[] = ['none', 'beanie', 'cap', 'headphones', 'halo', 'crown'];
const tops: Top[] = ['tee', 'hoodie', 'turtleneck', 'jacket', 'varsity'];
const freeHairColors: HairColor[] = ['black', 'brown', 'blonde', 'ginger'];
const freeEyewearStyles: Eyewear[] = ['none', 'round', 'shades'];
const freeHeadwearStyles: Headwear[] = ['none', 'beanie', 'cap'];
const freeTops: Top[] = ['tee', 'hoodie', 'turtleneck'];
const topColors: TopColor[] = ['ink', 'coral', 'magenta', 'cream', 'sky', 'mint'];

function randomItem<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

export function randomAvatar(): AvatarSpec {
  return {
    skin: randomItem(skinTones),
    hair: randomItem(hairStyles),
    hairColor: randomItem(freeHairColors),
    eyewear: randomItem(freeEyewearStyles),
    headwear: randomItem(freeHeadwearStyles),
    top: randomItem(freeTops),
    topColor: randomItem(topColors),
  };
}

export function normalizeAvatar(value: unknown): AvatarSpec {
  const input =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Partial<AvatarSpec>)
      : {};
  return {
    skin: skinTones.includes(input.skin as SkinTone) ? (input.skin as SkinTone) : DEFAULT_AVATAR.skin,
    hair: hairStyles.includes(input.hair as HairStyle) ? (input.hair as HairStyle) : DEFAULT_AVATAR.hair,
    hairColor: hairColors.includes(input.hairColor as HairColor)
      ? (input.hairColor as HairColor)
      : DEFAULT_AVATAR.hairColor,
    eyewear: eyewearStyles.includes(input.eyewear as Eyewear)
      ? (input.eyewear as Eyewear)
      : DEFAULT_AVATAR.eyewear,
    headwear: headwearStyles.includes(input.headwear as Headwear)
      ? (input.headwear as Headwear)
      : DEFAULT_AVATAR.headwear,
    top: tops.includes(input.top as Top)
      ? (input.top as Top)
      : DEFAULT_AVATAR.top,
    topColor: topColors.includes(input.topColor as TopColor)
      ? (input.topColor as TopColor)
      : DEFAULT_AVATAR.topColor,
  };
}
