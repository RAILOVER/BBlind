import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { BBlindLogo } from '@/components/BBlindLogo';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { PersepolisAvatar } from '@/components/PersepolisAvatar';
import { DEFAULT_AVATAR, REFERRAL_TIERS } from '@/data/skins';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';

export default function WaitlistScreen() {
  const {
    waitlistEntry,
    joinWaitlist,
    simulateReferralInvite,
    setWaitlistEnabled,
    user,
    isDemoMode,
  } = useApp();

  const [email, setEmail] = useState('');
  const [refInput, setRefInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const appUrl = process.env.EXPO_PUBLIC_APP_URL || 'https://bblind.app';
  const shareUrl = waitlistEntry
    ? `${appUrl}/waitlist?ref=${waitlistEntry.referralCode}`
    : '';

  const handleJoin = async () => {
    if (!email.trim() || !email.includes('@')) {
      Alert.alert('Email invalide', 'Entre une adresse email valide pour rejoindre la waitlist.');
      return;
    }
    setLoading(true);
    try {
      await joinWaitlist(email, refInput);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await Clipboard.setStringAsync(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    if (!waitlistEntry) return;
    try {
      await Share.share({
        message: `Rejoins BBlind, le chat anonyme avec avatars illustrés avant le reveal ! Utilise mon code ${waitlistEntry.referralCode} : ${shareUrl}`,
      });
    } catch {
      // ignore share cancel
    }
  };

  const enterApp = () => {
    setWaitlistEnabled(false);
    router.replace(user ? '/(tabs)/chat' : '/auth');
  };

  const referralCount = waitlistEntry?.referralCount ?? 0;

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <BBlindLogo size="md" />
          <InkBadge label="WAITLIST LANCEMENT" inverted />
        </View>

        <Text style={styles.headline}>PARLE D’ABORD.{'\n'}REVEAL ENSUITE.</Text>
        <Text style={styles.sub}>
          Chat anonyme sans caméra avec deux avatars à l’encre noir & blanc. Invite tes amis pour débloquer des skins exclusifs dès l’ouverture.
        </Text>

        {!waitlistEntry ? (
          <InkCard style={styles.formCard}>
            <Text style={styles.label}>TON EMAIL</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="toi@exemple.com"
              placeholderTextColor={theme.colors.inkFaint}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />

            <Text style={styles.label}>CODE PARRAINAGE (OPTIONNEL)</Text>
            <TextInput
              value={refInput}
              onChangeText={setRefInput}
              placeholder="ex: BB-9X4K2P"
              placeholderTextColor={theme.colors.inkFaint}
              autoCapitalize="characters"
              style={styles.input}
            />

            <InkButton
              label="Rejoindre la waitlist"
              onPress={handleJoin}
              loading={loading}
            />
          </InkCard>
        ) : (
          <InkCard dark style={styles.ticketCard}>
            <View style={styles.ticketTop}>
              <View>
                <Text style={styles.ticketLabel}>TA POSITION</Text>
                <Text style={styles.ticketPos}>#{waitlistEntry.position}</Text>
              </View>
              <View style={styles.ticketRight}>
                <Text style={styles.ticketLabel}>FILLEULS</Text>
                <Text style={styles.ticketPos}>{referralCount}</Text>
              </View>
            </View>

            <View style={styles.codeBox}>
              <Text style={styles.codeLabel}>TON CODE UNIQUE</Text>
              <Text style={styles.codeValue}>{waitlistEntry.referralCode}</Text>
              <Text style={styles.codeLink} numberOfLines={1}>
                {shareUrl}
              </Text>
            </View>

            <View style={styles.shareRow}>
              <InkButton
                label={copied ? 'Copié !' : 'Copier le lien'}
                variant="inverted"
                compact
                onPress={handleCopy}
                style={styles.flex1}
              />
              <InkButton
                label="Partager"
                variant="inverted"
                compact
                onPress={handleShare}
                style={styles.flex1}
              />
            </View>

            {isDemoMode && (
              <InkButton
                label="+ Simuler 1 parrainage (démo)"
                variant="secondary"
                compact
                onPress={simulateReferralInvite}
                style={{ marginTop: 10 }}
              />
            )}
          </InkCard>
        )}

        {/* Referral Skin Tiers */}
        <View style={styles.tiersSection}>
          <Text style={styles.sectionTitle}>PALIERS DE SKINS EXCLUSIFS</Text>
          {REFERRAL_TIERS.map((tier) => {
            const unlocked = referralCount >= tier.invites;
            const progress = Math.min(1, referralCount / tier.invites);
            const previewAvatar =
              tier.invites === 3
                ? { ...DEFAULT_AVATAR, glasses: 'monocle_bronze' as const }
                : tier.invites === 10
                  ? { ...DEFAULT_AVATAR, outfit: 'trench_silver' as const }
                  : { ...DEFAULT_AVATAR, accessory: 'crown_gold' as const, background: 'noir_eclipse' as const };

            return (
              <InkCard key={tier.skinId} style={styles.tierCard}>
                <View style={styles.tierRow}>
                  <PersepolisAvatar
                    config={previewAvatar}
                    size={68}
                    animated={false}
                  />
                  <View style={styles.tierInfo}>
                    <View style={styles.tierTitleRow}>
                      <Text style={styles.tierName}>{tier.reward}</Text>
                      <InkBadge
                        label={unlocked ? 'DÉBLOQUÉ' : `${tier.invites} INV.`}
                        inverted={unlocked}
                      />
                    </View>
                    <Text style={styles.tierSub}>
                      Palier {tier.tierLabel} — {Math.min(referralCount, tier.invites)}/{tier.invites} amis invités
                    </Text>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${Math.round(progress * 100)}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              </InkCard>
            );
          })}
        </View>

        {/* Feature flag bypass for testing / launch */}
        <InkCard style={styles.flagCard}>
          <Text style={styles.flagTitle}>FEATURE FLAG — MODE WAITLIST</Text>
          <Text style={styles.flagDesc}>
            Activé via EXPO_PUBLIC_WAITLIST_ENABLED. Tu peux basculer vers l’application complète pour tester le chat & le reveal.
          </Text>
          <InkButton
            label="Ouvrir l’app BBlind →"
            variant="secondary"
            compact
            onPress={enterApp}
          />
        </InkCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.lg,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headline: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  sub: {
    fontSize: 14,
    color: theme.colors.inkMuted,
    lineHeight: 20,
  },
  formCard: {
    gap: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
  },
  input: {
    borderWidth: 2,
    borderColor: theme.colors.ink,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.colors.ink,
    backgroundColor: theme.colors.paper,
    marginBottom: 4,
  },
  ticketCard: {
    gap: 14,
  },
  ticketTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  ticketRight: {
    alignItems: 'flex-end',
  },
  ticketLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.inkFaint,
    letterSpacing: 1,
  },
  ticketPos: {
    fontSize: 34,
    fontWeight: '900',
    color: theme.colors.paper,
  },
  codeBox: {
    borderWidth: 1.5,
    borderColor: theme.colors.paper,
    borderStyle: 'dashed',
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 4,
  },
  codeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.inkFaint,
    letterSpacing: 1,
  },
  codeValue: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.paper,
    letterSpacing: 2,
  },
  codeLink: {
    fontSize: 12,
    color: theme.colors.borderLight,
  },
  shareRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  tiersSection: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1.2,
  },
  tierCard: {
    padding: 14,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  tierInfo: {
    flex: 1,
    gap: 6,
  },
  tierTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  tierName: {
    fontSize: 14,
    fontWeight: '900',
    color: theme.colors.ink,
    flex: 1,
  },
  tierSub: {
    fontSize: 12,
    color: theme.colors.inkMuted,
  },
  progressTrack: {
    height: 8,
    backgroundColor: theme.colors.paperAlt,
    borderWidth: 1.5,
    borderColor: theme.colors.ink,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.ink,
  },
  flagCard: {
    gap: 8,
    backgroundColor: theme.colors.paperAlt,
  },
  flagTitle: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    color: theme.colors.ink,
  },
  flagDesc: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    lineHeight: 17,
  },
});
