export type FaceShapeId = 'round' | 'oval' | 'square' | 'pointed';
export type HairStyleId =
  | 'bob'
  | 'spiky'
  | 'long_wavy'
  | 'curls'
  | 'ponytail'
  | 'buzz'
  | 'bangs';
export type EyeStyleId = 'classic' | 'happy' | 'wink' | 'intense' | 'sleepy';
export type MouthStyleId = 'smile' | 'smirk' | 'grin' | 'cat' | 'neutral';
export type GlassesId =
  | 'none'
  | 'bblind_shades'
  | 'round_ink'
  | 'cat_eye'
  | 'visor_gold'
  | 'monocle_bronze';
export type AccessoryId =
  | 'none'
  | 'bucket_hat'
  | 'beret'
  | 'beanie'
  | 'headphones'
  | 'crown_gold'
  | 'halo_silver';
export type OutfitId =
  | 'turtleneck'
  | 'hoodie'
  | 'jacket'
  | 'striped'
  | 'trench_silver'
  | 'cape_gold';
export type BackgroundId =
  | 'paper'
  | 'halftone'
  | 'stripes'
  | 'starburst'
  | 'noir_eclipse'
  | 'ink_moon';
export type EffectId = 'none' | 'ink_sparks' | 'floating_stars' | 'noir_aura';

export interface AvatarConfig {
  face: FaceShapeId;
  hair: HairStyleId;
  eyes: EyeStyleId;
  mouth: MouthStyleId;
  glasses: GlassesId;
  accessory: AccessoryId;
  outfit: OutfitId;
  background: BackgroundId;
  effect: EffectId;
  inverted?: boolean;
}

export type AvatarReaction = 'idle' | 'laugh' | 'love' | 'shock' | 'cool' | 'wave';

export type SkinCategory = 'glasses' | 'accessory' | 'outfit' | 'background' | 'effect';
export type SkinUnlockType = 'free' | 'iap' | 'referral';

export interface SkinItem {
  id: string;
  name: string;
  description: string;
  category: SkinCategory;
  partId: string;
  unlockType: SkinUnlockType;
  priceLabel?: string;
  revenueCatProductId?: string;
  referralTier?: 3 | 10 | 25;
  tierLabel?: 'BRONZE' | 'ARGENT' | 'OR';
}

export interface PrivatePhoto {
  id: string;
  storagePath: string;
  localUri?: string;
  signedUrl?: string;
  orderIndex: number;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  bio: string;
  avatar: AvatarConfig;
  photos: PrivatePhoto[];
  ownedSkinIds: string[];
  referralCode: string;
  referralCount: number;
  isAdmin?: boolean;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  email: string;
  position: number;
  referralCode: string;
  referredByCode?: string | null;
  referralCount: number;
  createdAt: string;
}

/**
 * Extensible matchmaking filters.
 * MVP uses pure random matching (empty filters);
 * architecture is ready to add age, gender, language without breaking changes.
 */
export interface MatchmakingFilters {
  ageMin?: number;
  ageMax?: number;
  gender?: 'any' | 'woman' | 'man' | 'non_binary';
  language?: string;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  body: string;
  reaction?: AvatarReaction;
  createdAt: string;
  flagged?: boolean;
}

export interface MatchPartner {
  id: string;
  username: string;
  bio: string;
  avatar: AvatarConfig;
  photos: PrivatePhoto[];
}

export type RevealStatus =
  | 'hidden'
  | 'requested_by_me'
  | 'requested_by_partner'
  | 'countdown'
  | 'revealed';

export interface ChatRoomState {
  roomId: string;
  partner: MatchPartner;
  messages: ChatMessage[];
  revealStatus: RevealStatus;
  paidSinglePhotoRevealed: boolean;
  friendRequestSentByMe: boolean;
  friendRequestSentByPartner: boolean;
  isMutualContact: boolean;
  createdAt: string;
}

export interface ContactItem {
  id: string;
  partner: MatchPartner;
  roomId: string;
  lastMessage?: string;
  lastMessageAt: string;
  messages: ChatMessage[];
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reportedUsername: string;
  roomId?: string;
  reason: 'harassment' | 'spam' | 'inappropriate' | 'underage' | 'other';
  details: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'banned';
  createdAt: string;
}
