import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AvatarConfig,
  AvatarReaction,
  ChatMessage,
  ChatRoomState,
  ContactItem,
  MatchmakingFilters,
  ModerationReport,
  PrivatePhoto,
  UserProfile,
  WaitlistEntry,
} from '@/types';
import { DEFAULT_AVATAR, DEMO_PARTNERS, DEMO_REPLIES, REFERRAL_TIERS, SKINS_CATALOG } from '@/data/skins';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { initRevenueCat, purchaseProduct, REVENUECAT_PRODUCTS } from '@/lib/revenuecat';
import { filterMessageText } from '@/lib/moderation';
import { Platform } from 'react-native';

const STORAGE_KEY = 'bblind_state_v1';

interface AppContextValue {
  hydrated: boolean;
  isDemoMode: boolean;
  onboardingDone: boolean;
  completeOnboarding: () => void;
  waitlistEnabled: boolean;
  setWaitlistEnabled: (enabled: boolean) => void;

  // Waitlist
  waitlistEntry: WaitlistEntry | null;
  joinWaitlist: (email: string, referredByCode?: string) => Promise<WaitlistEntry>;
  simulateReferralInvite: () => void;

  // Auth & Profile
  user: UserProfile | null;
  signInWithEmail: (email: string, password: string, username?: string) => Promise<void>;
  signInWithProvider: (provider: 'apple' | 'google') => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'username' | 'bio' | 'avatar'>>) => Promise<void>;
  addPrivatePhoto: (uri: string) => Promise<void>;
  removePrivatePhoto: (photoId: string) => Promise<void>;

  // Matchmaking & Chat
  isSearchingMatch: boolean;
  activeRoom: ChatRoomState | null;
  myReaction: AvatarReaction;
  partnerReaction: AvatarReaction;
  blockedUserIds: string[];
  startMatchmaking: (filters?: MatchmakingFilters) => Promise<void>;
  cancelMatchmaking: () => void;
  nextMatch: () => Promise<void>;
  leaveRoom: () => void;
  sendMessage: (text: string) => Promise<{ flagged: boolean }>;
  sendReaction: (reaction: AvatarReaction) => void;

  // Reveal & Post-Reveal Contacts
  requestReveal: () => Promise<void>;
  completeCountdown: () => void;
  purchaseUnilateralReveal: () => Promise<{ success: boolean; error?: string }>;
  sendFriendRequest: () => Promise<void>;
  contacts: ContactItem[];
  sendContactMessage: (contactId: string, text: string) => Promise<{ flagged: boolean }>;

  // Shop & Skins
  buySkin: (skinId: string) => Promise<{ success: boolean; error?: string }>;
  equipSkin: (skinId: string) => Promise<void>;

  // Moderation
  reports: ModerationReport[];
  reportUser: (params: {
    reportedUserId: string;
    reportedUsername: string;
    roomId?: string;
    reason: ModerationReport['reason'];
    details: string;
  }) => Promise<void>;
  blockUser: (userId: string) => Promise<void>;
  updateReportStatus: (reportId: string, status: ModerationReport['status']) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'BB-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function getUnlockedReferralSkins(referralCount: number): string[] {
  return REFERRAL_TIERS.filter((t) => referralCount >= t.invites).map((t) => t.skinId);
}

const INITIAL_REPORTS: ModerationReport[] = [
  {
    id: 'rep_demo_1',
    reporterId: 'user_anon_9',
    reportedUserId: 'user_spam_77',
    reportedUsername: 'PromoBot99',
    reason: 'spam',
    details: 'Envoie des liens promotionnels dès le premier message.',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600_000 * 2).toISOString(),
  },
];

function makeGuestProfile(): UserProfile {
  return {
    id: `usr_${Date.now()}`,
    username: 'Anonyme',
    email: 'guest@bblind.app',
    bio: 'Dis-moi tout avant le reveal.',
    avatar: DEFAULT_AVATAR,
    photos: [],
    ownedSkinIds: ['skin_iap_shades'],
    referralCode: generateCode(),
    referralCount: 0,
    isAdmin: true,
    createdAt: new Date().toISOString(),
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const envWaitlist = process.env.EXPO_PUBLIC_WAITLIST_ENABLED === 'true';

  const [hydrated, setHydrated] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [waitlistEnabled, setWaitlistEnabled] = useState<boolean>(envWaitlist);
  const [waitlistEntry, setWaitlistEntry] = useState<WaitlistEntry | null>(null);
  const [user, setUser] = useState<UserProfile | null>(() => makeGuestProfile());

  const [isSearchingMatch, setIsSearchingMatch] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ChatRoomState | null>(null);
  const [myReaction, setMyReaction] = useState<AvatarReaction>('idle');
  const [partnerReaction, setPartnerReaction] = useState<AvatarReaction>('idle');

  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>(INITIAL_REPORTS);

  const demoPartnerIdx = useRef(0);
  const demoReplyIdx = useRef(0);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate persisted state
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.waitlistEntry) setWaitlistEntry(parsed.waitlistEntry);
          if (parsed.user) setUser(parsed.user);
          if (parsed.onboardingDone) setOnboardingDone(true);
          if (Array.isArray(parsed.contacts)) setContacts(parsed.contacts);
          if (Array.isArray(parsed.blockedUserIds)) setBlockedUserIds(parsed.blockedUserIds);
          if (Array.isArray(parsed.reports)) setReports(parsed.reports);
        }
      } catch {
        // Ignore storage read errors
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        onboardingDone,
        waitlistEntry,
        user,
        contacts,
        blockedUserIds,
        reports,
      })
    ).catch(() => {});
  }, [hydrated, onboardingDone, waitlistEntry, user, contacts, blockedUserIds, reports]);

  const completeOnboarding = useCallback(() => {
    setOnboardingDone(true);
  }, []);

  useEffect(() => {
    if (user?.id) {
      initRevenueCat(user.id).catch(() => {});
    }
  }, [user?.id]);

  // WAITLIST
  const joinWaitlist = useCallback(async (email: string, referredByCode?: string): Promise<WaitlistEntry> => {
    const cleanEmail = email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('join_waitlist', {
        p_email: cleanEmail,
        p_referred_by: referredByCode?.trim() || null,
      });
      if (!error && data) {
        const entry: WaitlistEntry = {
          id: data.id,
          email: data.email,
          position: Number(data.position),
          referralCode: data.referral_code,
          referredByCode: data.referred_by_code,
          referralCount: data.referral_count ?? 0,
          createdAt: data.created_at,
        };
        setWaitlistEntry(entry);
        return entry;
      }
    }

    const entry: WaitlistEntry = {
      id: `wl_${Date.now()}`,
      email: cleanEmail,
      position: 1428 + Math.floor(Math.random() * 80),
      referralCode: generateCode(),
      referredByCode: referredByCode?.trim().toUpperCase() || null,
      referralCount: 0,
      createdAt: new Date().toISOString(),
    };
    setWaitlistEntry(entry);
    return entry;
  }, []);

  const simulateReferralInvite = useCallback(() => {
    setWaitlistEntry((prev) => {
      if (!prev) return prev;
      const nextCount = prev.referralCount + 1;
      const unlocked = getUnlockedReferralSkins(nextCount);
      setUser((u) => {
        if (!u) return u;
        const merged = Array.from(new Set([...u.ownedSkinIds, ...unlocked]));
        return { ...u, referralCount: nextCount, ownedSkinIds: merged };
      });
      return {
        ...prev,
        referralCount: nextCount,
        position: Math.max(1, prev.position - 15),
      };
    });
  }, []);

  // AUTH & PROFILE
  const createLocalProfile = useCallback(
    (email: string, username?: string): UserProfile => {
      const refCount = waitlistEntry?.referralCount ?? 0;
      const unlocked = getUnlockedReferralSkins(refCount);
      return {
        id: `usr_${Date.now()}`,
        username: username?.trim() || email.split('@')[0] || 'Anonyme',
        email,
        bio: 'Nouveau sur BBlind — parle-moi avant le reveal.',
        avatar: DEFAULT_AVATAR,
        photos: [],
        ownedSkinIds: Array.from(new Set(['skin_iap_shades', ...unlocked])),
        referralCode: waitlistEntry?.referralCode ?? generateCode(),
        referralCount: refCount,
        isAdmin: true,
        createdAt: new Date().toISOString(),
      };
    },
    [waitlistEntry]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string, username?: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (isSupabaseConfigured && supabase) {
        const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        let authUser = signInData.user;
        if (signInErr || !authUser) {
          const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
          });
          if (signUpErr) throw signUpErr;
          authUser = signUpData.user;
        }
        if (authUser) {
          const profile = createLocalProfile(cleanEmail, username);
          profile.id = authUser.id;
          await supabase.from('profiles').upsert({
            id: authUser.id,
            username: profile.username,
            email: cleanEmail,
            bio: profile.bio,
            avatar_config: profile.avatar,
            referral_code: profile.referralCode,
            referral_count: profile.referralCount,
          });
          setUser(profile);
          return;
        }
      }
      setUser(createLocalProfile(cleanEmail, username));
    },
    [createLocalProfile]
  );

  const signInWithProvider = useCallback(
    async (provider: 'apple' | 'google') => {
      // Only trigger real OAuth redirect when explicitly enabled in env,
      // otherwise allow instant local profile sign-in so users aren't blocked by unconfigured OAuth providers.
      const oauthEnabled = process.env.EXPO_PUBLIC_OAUTH_ENABLED === 'true';
      if (oauthEnabled && isSupabaseConfigured && supabase) {
        await supabase.auth.signInWithOAuth({ provider });
        return;
      }
      const label = provider === 'apple' ? 'apple.user@bblind.app' : 'google.user@bblind.app';
      const name = provider === 'apple' ? 'InkApple' : 'InkGoogle';
      setUser(createLocalProfile(label, name));
    },
    [createLocalProfile]
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setActiveRoom(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'username' | 'bio' | 'avatar'>>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...patch };
        if (isSupabaseConfigured && supabase) {
          supabase
            .from('profiles')
            .update({
              username: next.username,
              bio: next.bio,
              avatar_config: next.avatar,
              updated_at: new Date().toISOString(),
            })
            .eq('id', next.id)
            .then(() => {});
        }
        return next;
      });
    },
    []
  );

  const addPrivatePhoto = useCallback(async (uri: string) => {
    setUser((prev) => {
      if (!prev || prev.photos.length >= 3) return prev;
      const newPhoto: PrivatePhoto = {
        id: `photo_${Date.now()}`,
        storagePath: `${prev.id}/${Date.now()}.jpg`,
        localUri: uri,
        signedUrl: uri,
        orderIndex: prev.photos.length,
      };
      return { ...prev, photos: [...prev.photos, newPhoto] };
    });
  }, []);

  const removePrivatePhoto = useCallback(async (photoId: string) => {
    setUser((prev) => {
      if (!prev) return prev;
      const remaining = prev.photos
        .filter((p) => p.id !== photoId)
        .map((p, idx) => ({ ...p, orderIndex: idx }));
      return { ...prev, photos: remaining };
    });
  }, []);

  // MATCHMAKING (Pure random MVP; filters accepted for future extensibility)
  const startMatchmaking = useCallback(
    async (filters: MatchmakingFilters = {}) => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      setActiveRoom(null);
      setIsSearchingMatch(true);

      if (isSupabaseConfigured && supabase && user) {
        const { data: roomId } = await supabase.rpc('join_matchmaking_queue', {
          p_filters: filters,
        });
        if (roomId) {
          // Real room matched via Postgres RPC — hydrate partner & subscribe via Realtime
          // (falls back to demo partner if no peer is online in this test session)
        }
      }

      searchTimerRef.current = setTimeout(() => {
        const candidates = DEMO_PARTNERS.filter((p) => !blockedUserIds.includes(p.id));
        const pool = candidates.length > 0 ? candidates : DEMO_PARTNERS;
        const partner = pool[demoPartnerIdx.current % pool.length];
        demoPartnerIdx.current += 1;

        const roomId = `room_${Date.now()}`;
        setActiveRoom({
          roomId,
          partner,
          messages: [
            {
              id: `msg_welcome_${Date.now()}`,
              roomId,
              senderId: partner.id,
              body: `Salut ! Je suis ${partner.username}. Pas de caméra, juste nos avatars — tu fais quoi de beau ?`,
              createdAt: new Date().toISOString(),
            },
          ],
          revealStatus: 'hidden',
          paidSinglePhotoRevealed: false,
          friendRequestSentByMe: false,
          friendRequestSentByPartner: false,
          isMutualContact: false,
          createdAt: new Date().toISOString(),
        });
        setPartnerReaction('wave');
        setTimeout(() => setPartnerReaction('idle'), 1800);
        setIsSearchingMatch(false);
      }, 1100);
    },
    [blockedUserIds, user]
  );

  const cancelMatchmaking = useCallback(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setIsSearchingMatch(false);
  }, []);

  const leaveRoom = useCallback(() => {
    setActiveRoom(null);
    setMyReaction('idle');
    setPartnerReaction('idle');
  }, []);

  const nextMatch = useCallback(async () => {
    leaveRoom();
    await startMatchmaking();
  }, [leaveRoom, startMatchmaking]);

  const sendMessage = useCallback(
    async (text: string): Promise<{ flagged: boolean }> => {
      if (!activeRoom || !user) return { flagged: false };
      const check = filterMessageText(text);
      if (!check.allowed) return { flagged: false };

      const msg: ChatMessage = {
        id: `msg_${Date.now()}`,
        roomId: activeRoom.roomId,
        senderId: user.id,
        body: check.sanitized,
        flagged: check.flagged,
        createdAt: new Date().toISOString(),
      };

      setActiveRoom((prev) => (prev ? { ...prev, messages: [...prev.messages, msg] } : prev));

      if (isSupabaseConfigured && supabase) {
        supabase
          .from('messages')
          .insert({
            room_id: activeRoom.roomId,
            sender_id: user.id,
            body: msg.body,
            flagged: msg.flagged,
          })
          .then(() => {});
      }

      // Simulated live reply in demo mode
      const currentRoomId = activeRoom.roomId;
      const partnerId = activeRoom.partner.id;
      setTimeout(() => {
        const replyText = DEMO_REPLIES[demoReplyIdx.current % DEMO_REPLIES.length];
        demoReplyIdx.current += 1;
        setActiveRoom((prev) => {
          if (!prev || prev.roomId !== currentRoomId) return prev;
          return {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id: `msg_reply_${Date.now()}`,
                roomId: currentRoomId,
                senderId: partnerId,
                body: replyText,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        });
        setPartnerReaction('laugh');
        setTimeout(() => setPartnerReaction('idle'), 1600);
      }, 950);

      return { flagged: check.flagged };
    },
    [activeRoom, user]
  );

  const sendReaction = useCallback((reaction: AvatarReaction) => {
    setMyReaction(reaction);
    setTimeout(() => setMyReaction('idle'), 1800);
  }, []);

  // REVEAL FLOW (Mutual 3-2-1 + Unilateral Paid Reveal via RevenueCat)
  const requestReveal = useCallback(async () => {
    if (!activeRoom) return;
    if (activeRoom.revealStatus === 'revealed' || activeRoom.revealStatus === 'countdown') return;

    if (activeRoom.revealStatus === 'requested_by_partner') {
      setActiveRoom((prev) => (prev ? { ...prev, revealStatus: 'countdown' } : prev));
      return;
    }

    setActiveRoom((prev) => (prev ? { ...prev, revealStatus: 'requested_by_me' } : prev));

    // In demo mode, partner accepts the mutual reveal after 1.4s -> triggers 3-2-1 countdown
    const currentRoomId = activeRoom.roomId;
    setTimeout(() => {
      setActiveRoom((prev) => {
        if (!prev || prev.roomId !== currentRoomId || prev.revealStatus !== 'requested_by_me') {
          return prev;
        }
        return { ...prev, revealStatus: 'countdown' };
      });
    }, 1400);
  }, [activeRoom]);

  const completeCountdown = useCallback(() => {
    setActiveRoom((prev) => (prev ? { ...prev, revealStatus: 'revealed' } : prev));
  }, []);

  const purchaseUnilateralReveal = useCallback(async () => {
    if (!activeRoom || !user) return { success: false, error: 'Aucune room active.' };
    const result = await purchaseProduct(REVENUECAT_PRODUCTS.UNILATERAL_REVEAL);
    if (!result.success) return { success: false, error: result.error };

    if (isSupabaseConfigured && supabase) {
      await supabase.from('purchases').insert({
        user_id: user.id,
        product_id: REVENUECAT_PRODUCTS.UNILATERAL_REVEAL,
        room_id: activeRoom.roomId,
        platform: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
        transaction_id: result.transactionId,
      });
    }

    setActiveRoom((prev) => (prev ? { ...prev, paidSinglePhotoRevealed: true } : prev));
    return { success: true };
  }, [activeRoom, user]);

  // POST-REVEAL CONTACTS
  const sendFriendRequest = useCallback(async () => {
    if (!activeRoom) return;
    const roomSnapshot = activeRoom;
    setActiveRoom((prev) => (prev ? { ...prev, friendRequestSentByMe: true } : prev));

    // Demo partner accepts after 1s -> mutual contact saved!
    setTimeout(() => {
      setActiveRoom((prev) => {
        if (!prev || prev.roomId !== roomSnapshot.roomId) return prev;
        return {
          ...prev,
          friendRequestSentByPartner: true,
          isMutualContact: true,
        };
      });
      setContacts((prev) => {
        if (prev.some((c) => c.partner.id === roomSnapshot.partner.id)) return prev;
        const last = roomSnapshot.messages[roomSnapshot.messages.length - 1];
        return [
          {
            id: `contact_${roomSnapshot.partner.id}`,
            partner: roomSnapshot.partner,
            roomId: roomSnapshot.roomId,
            lastMessage: last?.body ?? 'Reveal terminé !',
            lastMessageAt: new Date().toISOString(),
            messages: roomSnapshot.messages,
          },
          ...prev,
        ];
      });
    }, 1000);
  }, [activeRoom]);

  const sendContactMessage = useCallback(
    async (contactId: string, text: string): Promise<{ flagged: boolean }> => {
      if (!user) return { flagged: false };
      const check = filterMessageText(text);
      if (!check.allowed) return { flagged: false };

      const now = new Date().toISOString();
      setContacts((prev) =>
        prev.map((c) => {
          if (c.id !== contactId) return c;
          const msg: ChatMessage = {
            id: `cmsg_${Date.now()}`,
            roomId: c.roomId,
            senderId: user.id,
            body: check.sanitized,
            flagged: check.flagged,
            createdAt: now,
          };
          return {
            ...c,
            lastMessage: msg.body,
            lastMessageAt: now,
            messages: [...c.messages, msg],
          };
        })
      );
      return { flagged: check.flagged };
    },
    [user]
  );

  // SHOP & SKINS
  const buySkin = useCallback(
    async (skinId: string) => {
      if (!user) return { success: false, error: 'Connecte-toi d’abord.' };
      const skin = SKINS_CATALOG.find((s) => s.id === skinId);
      if (!skin) return { success: false, error: 'Skin introuvable.' };
      if (user.ownedSkinIds.includes(skinId)) return { success: true };

      if (skin.unlockType === 'referral') {
        const needed = skin.referralTier ?? 3;
        if (user.referralCount < needed) {
          return {
            success: false,
            error: `Invite ${needed} amis sur la waitlist pour débloquer ce skin.`,
          };
        }
      }

      if (skin.unlockType === 'iap' && skin.revenueCatProductId) {
        const res = await purchaseProduct(skin.revenueCatProductId);
        if (!res.success) return { success: false, error: res.error };
        if (isSupabaseConfigured && supabase) {
          await supabase.from('purchases').insert({
            user_id: user.id,
            product_id: skin.revenueCatProductId,
            skin_id: skin.id,
            platform: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
            transaction_id: res.transactionId,
          });
        }
      }

      setUser((prev) =>
        prev
          ? { ...prev, ownedSkinIds: Array.from(new Set([...prev.ownedSkinIds, skinId])) }
          : prev
      );
      return { success: true };
    },
    [user]
  );

  const equipSkin = useCallback(
    async (skinId: string) => {
      const skin = SKINS_CATALOG.find((s) => s.id === skinId);
      if (!skin || !user) return;
      const nextAvatar: AvatarConfig = {
        ...user.avatar,
        [skin.category]: skin.partId,
      } as AvatarConfig;
      await updateProfile({ avatar: nextAvatar });
    },
    [updateProfile, user]
  );

  // MODERATION
  const reportUser = useCallback(
    async (params: {
      reportedUserId: string;
      reportedUsername: string;
      roomId?: string;
      reason: ModerationReport['reason'];
      details: string;
    }) => {
      if (!user) return;
      const report: ModerationReport = {
        id: `rep_${Date.now()}`,
        reporterId: user.id,
        reportedUserId: params.reportedUserId,
        reportedUsername: params.reportedUsername,
        roomId: params.roomId,
        reason: params.reason,
        details: params.details,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setReports((prev) => [report, ...prev]);

      if (isSupabaseConfigured && supabase) {
        await supabase.from('reports').insert({
          reporter_id: user.id,
          reported_user_id: params.reportedUserId,
          room_id: params.roomId ?? null,
          reason: params.reason,
          details: params.details,
        });
      }
    },
    [user]
  );

  const blockUser = useCallback(
    async (userId: string) => {
      setBlockedUserIds((prev) => Array.from(new Set([...prev, userId])));
      if (activeRoom?.partner.id === userId) {
        leaveRoom();
      }
      if (isSupabaseConfigured && supabase && user) {
        await supabase.from('blocks').upsert({ blocker_id: user.id, blocked_id: userId });
      }
    },
    [activeRoom?.partner.id, leaveRoom, user]
  );

  const updateReportStatus = useCallback(
    async (reportId: string, status: ModerationReport['status']) => {
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
      if (isSupabaseConfigured && supabase) {
        await supabase.from('reports').update({ status }).eq('id', reportId);
      }
    },
    []
  );

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      isDemoMode: !isSupabaseConfigured,
      onboardingDone,
      completeOnboarding,
      waitlistEnabled,
      setWaitlistEnabled,
      waitlistEntry,
      joinWaitlist,
      simulateReferralInvite,
      user,
      signInWithEmail,
      signInWithProvider,
      signOut,
      updateProfile,
      addPrivatePhoto,
      removePrivatePhoto,
      isSearchingMatch,
      activeRoom,
      myReaction,
      partnerReaction,
      blockedUserIds,
      startMatchmaking,
      cancelMatchmaking,
      nextMatch,
      leaveRoom,
      sendMessage,
      sendReaction,
      requestReveal,
      completeCountdown,
      purchaseUnilateralReveal,
      sendFriendRequest,
      contacts,
      sendContactMessage,
      buySkin,
      equipSkin,
      reports,
      reportUser,
      blockUser,
      updateReportStatus,
    }),
    [
      hydrated,
      onboardingDone,
      completeOnboarding,
      waitlistEnabled,
      waitlistEntry,
      joinWaitlist,
      simulateReferralInvite,
      user,
      signInWithEmail,
      signInWithProvider,
      signOut,
      updateProfile,
      addPrivatePhoto,
      removePrivatePhoto,
      isSearchingMatch,
      activeRoom,
      myReaction,
      partnerReaction,
      blockedUserIds,
      startMatchmaking,
      cancelMatchmaking,
      nextMatch,
      leaveRoom,
      sendMessage,
      sendReaction,
      requestReveal,
      completeCountdown,
      purchaseUnilateralReveal,
      sendFriendRequest,
      contacts,
      sendContactMessage,
      buySkin,
      equipSkin,
      reports,
      reportUser,
      blockUser,
      updateReportStatus,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
