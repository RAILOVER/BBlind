export const COZY_ASSETS = {
  baseBody: 'CozyChibi_BaseBody.glb',
  hair: {
    bob: 'Hair_Bob.glb',
    softFringe: 'Hair_SoftFringe.glb',
  },
  eyes: {
    button: 'Eyes_Button.glb',
    starry: 'Eyes_Starry.glb',
  },
  outfit: [
    'Top_TideSailorKnit.glb',
    'Bottom_IndigoDenimShorts.glb',
    'Shoes_IvoryStrapSneakers.glb',
  ],
} as const;

export const COZY_MODEL_PATHS = [
  COZY_ASSETS.baseBody,
  ...Object.values(COZY_ASSETS.hair),
  ...Object.values(COZY_ASSETS.eyes),
  ...COZY_ASSETS.outfit,
];

export const COZY_SKIN_PALETTE = {
  porcelain: '#FCECE2',
  peach: '#EFA789',
  wheat: '#E3B88C',
  sand: '#D4A373',
  amber: '#BC8354',
  umber: '#9C6644',
  chestnut: '#7F4F24',
  ebony: '#583520',
} as const;

export const COZY_HAIR_PALETTE = {
  ink: '#232227',
  espresso: '#4A3224',
  chestnut: '#7D4E34',
  copper: '#B85D3B',
  honey: '#D9A95B',
  silver: '#C8CCD4',
  lavender: '#9D8EC7',
  mint: '#7BBFA8',
} as const;

export const AVATAR_ASSET_BUCKET = 'avatar-assets';
export const SIGNED_URL_TTL_SECONDS = 3600;
