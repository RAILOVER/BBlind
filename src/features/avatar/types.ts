export type SkinTone = 'porcelain' | 'peach' | 'tan' | 'bronze' | 'deep';
export type HairStyle = 'buzz' | 'crop' | 'bob' | 'long' | 'curls' | 'bun';
export type HairColor = 'black' | 'brown' | 'blonde' | 'ginger' | 'pink' | 'blue';
export type Eyewear = 'none' | 'round' | 'shades' | 'visor';
export type Headwear = 'none' | 'beanie' | 'cap' | 'headphones' | 'halo';
export type Top = 'tee' | 'hoodie' | 'turtleneck' | 'jacket';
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
const eyewearStyles: Eyewear[] = ['none', 'round', 'shades', 'visor'];
const headwearStyles: Headwear[] = ['none', 'beanie', 'cap', 'headphones', 'halo'];
const tops: Top[] = ['tee', 'hoodie', 'turtleneck', 'jacket'];
const topColors: TopColor[] = ['ink', 'coral', 'magenta', 'cream', 'sky', 'mint'];

function randomItem<T>(values: readonly T[]): T {
  return values[Math.floor(Math.random() * values.length)];
}

export function randomAvatar(): AvatarSpec {
  return {
    skin: randomItem(skinTones),
    hair: randomItem(hairStyles),
    hairColor: randomItem(hairColors),
    eyewear: randomItem(eyewearStyles),
    headwear: randomItem(headwearStyles),
    top: randomItem(tops),
    topColor: randomItem(topColors),
  };
}
