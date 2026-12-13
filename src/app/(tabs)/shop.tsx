import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { PersepolisAvatar } from '@/components/PersepolisAvatar';
import { SKINS_CATALOG } from '@/data/skins';
import { useApp } from '@/store/AppContext';
import { theme } from '@/theme';
import { AvatarConfig, SkinItem } from '@/types';

export default function ShopScreen() {
  const { user, buySkin, equipSkin, setWaitlistEnabled } = useApp();
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!user) return null;

  const isEquipped = (skin: SkinItem) => {
    return (user.avatar as any)[skin.category] === skin.partId;
  };

  const handleAction = async (skin: SkinItem) => {
    const owned = user.ownedSkinIds.includes(skin.id);
    if (owned) {
      await equipSkin(skin.id);
      return;
    }

    if (skin.unlockType === 'referral' && user.referralCount < (skin.referralTier ?? 3)) {
      Alert.alert(
        `Palier ${skin.tierLabel}`,
        `Il te faut ${skin.referralTier} parrainages (actuellement ${user.referralCount}). Partage ton lien depuis la waitlist !`,
        [
          { text: 'Fermer', style: 'cancel' },
          {
            text: 'Voir ma waitlist',
            onPress: () => {
              setWaitlistEnabled(true);
              router.push('/waitlist');
            },
          },
        ]
      );
      return;
    }

    setBusyId(skin.id);
    try {
      const res = await buySkin(skin.id);
      if (res.success) {
        await equipSkin(skin.id);
        Alert.alert('Skin débloqué !', `${skin.name} est maintenant équipé sur ton avatar.`);
      } else {
        Alert.alert('Achat impossible', res.error ?? 'Erreur inconnue.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const referralSkins = SKINS_CATALOG.filter((s) => s.unlockType === 'referral');
  const iapSkins = SKINS_CATALOG.filter((s) => s.unlockType === 'iap');

  const renderSkinCard = (skin: SkinItem) => {
    const owned = user.ownedSkinIds.includes(skin.id);
    const equipped = isEquipped(skin);
    const previewConfig: AvatarConfig = {
      ...user.avatar,
      [skin.category]: skin.partId,
    } as AvatarConfig;

    return (
      <InkCard key={skin.id} style={styles.skinCard}>
        <View style={styles.skinRow}>
          <PersepolisAvatar config={previewConfig} size={76} animated={false} />
          <View style={styles.skinInfo}>
            <View style={styles.skinHeader}>
              <Text style={styles.skinName}>{skin.name}</Text>
              <InkBadge
                label={
                  equipped
                    ? 'ÉQUIPÉ'
                    : owned
                      ? 'ACQUIS'
                      : skin.unlockType === 'referral'
                        ? `${skin.tierLabel} (${skin.referralTier})`
                        : skin.priceLabel || 'IAP'
                }
                inverted={equipped || owned}
              />
            </View>
            <Text style={styles.skinDesc}>{skin.description}</Text>
            <InkButton
              label={
                equipped
                  ? 'Équipé ✓'
                  : owned
                    ? 'Équiper'
                    : skin.unlockType === 'referral'
                      ? `Débloquer (${user.referralCount}/${skin.referralTier} inv.)`
                      : `Acheter ${skin.priceLabel}`
              }
              variant={equipped ? 'secondary' : 'primary'}
              compact
              disabled={equipped}
              loading={busyId === skin.id}
              onPress={() => handleAction(skin)}
            />
          </View>
        </View>
      </InkCard>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />
      <View style={styles.header}>
        <Text style={styles.title}>BOUTIQUE SKINS</Text>
        <InkBadge label="REVENUECAT IAP" inverted />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>SKINS EXCLUSIFS PARRAINAGE</Text>
        {referralSkins.map(renderSkinCard)}

        <Text style={[styles.sectionTitle, { marginTop: 12 }]}>
          COLLECTION ENCRE (MICRO-TRANSACTIONS)
        </Text>
        {iapSkins.map(renderSkinCard)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.ink,
    backgroundColor: theme.colors.white,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
  },
  content: {
    padding: theme.spacing.lg,
    gap: 12,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1.2,
  },
  skinCard: {
    padding: 14,
  },
  skinRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
  },
  skinInfo: {
    flex: 1,
    gap: 6,
  },
  skinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  skinName: {
    fontSize: 15,
    fontWeight: '900',
    color: theme.colors.ink,
    flex: 1,
  },
  skinDesc: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    lineHeight: 17,
  },
});
