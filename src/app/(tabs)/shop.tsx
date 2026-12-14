import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import {
  avatarOptionForCatalogSkin,
  normalizeAvatar,
  type AvatarPart,
  type AvatarSpec,
} from '@/features/avatar/types';
import { purchaseAndWait, loadProductPrice, purchasesAvailable } from '@/lib/purchases';
import { frenchError } from '@/lib/errors';
import { useSessionStore } from '@/stores/session';
import { useProfileStore } from '@/stores/profile';
import { useSkinsStore } from '@/stores/skins';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { Icon } from '@/ui/Icons';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';
import type { Skin } from '@/services/skins';

const parts: { value: AvatarPart; label: string }[] = [
  { value: 'skin', label: 'Peau' },
  { value: 'hairStyle', label: 'Cheveux' },
  { value: 'hairColor', label: 'Couleur' },
  { value: 'glasses', label: 'Lunettes' },
  { value: 'hat', label: 'Tête' },
  { value: 'top', label: 'Haut' },
  { value: 'topColor', label: 'Couleur haut' },
];

function unlockDescription(skin: Skin) {
  if (skin.unlock === 'referral') return `Débloqué à ${skin.referral_tier} parrainages`;
  return skin.product_id ? 'Style premium' : 'Disponible bientôt';
}

export default function ShopScreen() {
  const userId = useSessionStore((state) => state.userId);
  const profile = useProfileStore((state) => state.profile);
  const updateProfile = useProfileStore((state) => state.update);
  const catalog = useSkinsStore((state) => state.catalog);
  const ownedSkinIds = useSkinsStore((state) => state.ownedSkinIds);
  const reloadSkins = useSkinsStore((state) => state.load);
  const reloadProfile = useProfileStore((state) => state.load);
  const { show } = useToast();
  const [selectedPart, setSelectedPart] = useState<AvatarPart | null>(null);
  const [previewOverride, setPreviewOverride] = useState<AvatarSpec | null>(null);
  const preview = previewOverride ?? normalizeAvatar(profile?.avatar);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [busyProduct, setBusyProduct] = useState<string | null>(null);
  const availableParts = useMemo(
    () =>
      parts.filter((item) =>
        catalog.some((skin) => avatarOptionForCatalogSkin(skin.part, skin.value)?.part === item.value)
      ),
    [catalog]
  );
  const part = selectedPart && availableParts.some((item) => item.value === selectedPart)
    ? selectedPart
    : availableParts[0]?.value ?? parts[0].value;

  useEffect(() => {
    if (!userId || !purchasesAvailable()) return;
    const products = [...new Set(['bblind_reveal_1', ...catalog.map((item) => item.product_id).filter(Boolean)])] as string[];
    let active = true;
    void Promise.all(
      products.map(async (productId) => [productId, await loadProductPrice(userId, productId).catch(() => null)] as const)
    ).then((results) => {
      if (active) setPrices(Object.fromEntries(results.filter((item): item is readonly [string, string] => Boolean(item[1]))));
    });
    return () => {
      active = false;
    };
  }, [catalog, userId]);

  const skins = useMemo(
    () =>
      catalog.filter(
        (skin) => avatarOptionForCatalogSkin(skin.part, skin.value)?.part === part
      ),
    [catalog, part]
  );

  const equip = async (skin: Skin) => {
    if (!userId || !profile) return;
    const option = avatarOptionForCatalogSkin(skin.part, skin.value);
    if (!option) return;
    try {
      const avatar = { ...preview, [option.part]: option.value } as AvatarSpec;
      await updateProfile(userId, { avatar });
      setPreviewOverride(avatar);
      show(`${skin.name} équipé.`);
    } catch (error) {
      show(frenchError(error));
    }
  };

  const purchase = async (productId: string, skin?: Skin) => {
    if (!userId) return;
    if (!purchasesAvailable()) {
      show('Achats bientôt disponibles.');
      return;
    }
    setBusyProduct(productId);
    const startingCredits = profile?.reveal_credits ?? 0;
    try {
      const result = await purchaseAndWait(userId, productId, async () => {
        if (skin) {
          await reloadSkins(userId);
          return useSkinsStore.getState().ownedSkinIds.includes(skin.id);
        }
        await reloadProfile(userId);
        return (useProfileStore.getState().profile?.reveal_credits ?? 0) > startingCredits;
      });
      if (result === 'granted') {
        show('Achat confirmé, merci !');
        await Promise.all([reloadProfile(userId), reloadSkins(userId)]);
      } else if (result === 'pending') {
        show('Ton achat sera crédité dès sa confirmation.');
      } else {
        show('Achats bientôt disponibles.');
      }
    } catch (error) {
      const message = String(error);
      if (!message.includes('PURCHASE_CANCELLED')) show(frenchError(error));
    } finally {
      setBusyProduct(null);
    }
  };

  const updatePreview = (skin: Skin) => {
    const option = avatarOptionForCatalogSkin(skin.part, skin.value);
    if (!option) return;
    setPreviewOverride((current) => ({
      ...(current ?? normalizeAvatar(profile?.avatar)),
      [option.part]: option.value,
    } as AvatarSpec));
  };

  return (
    <Screen contentStyle={styles.content}>
      <Text variant="caption" color={colors.muted}>Un peu plus de toi</Text>
      <Text variant="title" style={styles.title}>La boutique</Text>
      <View style={styles.previewStage}>
        <View style={styles.blob} />
        <Avatar3D spec={preview} size={194} />
      </View>
      <Card style={styles.creditCard}>
        <View style={styles.creditRow}>
          <View style={styles.creditIcon}>
            <Icon name="sparkle" size={21} color="#ED1876" />
          </View>
          <View style={styles.creditText}>
            <Text variant="heading">Reveal 1 photo</Text>
            <Text variant="caption" color={colors.muted}>
              {profile?.reveal_credits ?? 0} crédit{(profile?.reveal_credits ?? 0) === 1 ? '' : 's'} disponible{(profile?.reveal_credits ?? 0) === 1 ? '' : 's'}
            </Text>
          </View>
          <Button
            title={prices.bblind_reveal_1 ?? 'Acheter'}
            kind="gradient"
            compact
            loading={busyProduct === 'bblind_reveal_1'}
            onPress={() => void purchase('bblind_reveal_1')}
          />
        </View>
      </Card>

      <Text variant="heading" style={styles.sectionTitle}>Personnalise ton avatar</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.partList}
      >
        {availableParts.map((item) => (
          <Chip
            key={item.value}
            label={item.label}
            active={part === item.value}
            onPress={() => setSelectedPart(item.value)}
          />
        ))}
      </ScrollView>

      <View style={styles.grid}>
        {skins.map((skin) => {
          const owned = ownedSkinIds.includes(skin.id);
          const option = avatarOptionForCatalogSkin(skin.part, skin.value);
          const selected = option ? preview[option.part] === option.value : false;
          const waitingForWebhook = busyProduct === skin.product_id;
          return (
            <Pressable
              key={skin.id}
              onPress={() => updatePreview(skin)}
              style={[styles.skinCard, selected && styles.skinSelected]}
            >
              <View style={styles.skinIcon}>
                <Icon
                  name={skin.unlock === 'referral' && !owned ? 'lock' : 'sparkle'}
                  size={18}
                  color={skin.unlock === 'referral' && !owned ? colors.muted : '#ED1876'}
                />
              </View>
              <Text variant="body" numberOfLines={2} style={styles.skinName}>{skin.name}</Text>
              <Text variant="caption" color={colors.muted} numberOfLines={2} style={styles.skinDescription}>
                {owned ? 'Débloqué pour toi' : unlockDescription(skin)}
              </Text>
              {owned || skin.unlock === 'free' ? (
                <Button
                  title="Équiper"
                  kind="outline"
                  compact
                  onPress={() => void equip(skin)}
                  style={[styles.skinButton, styles.cardButton]}
                />
              ) : skin.unlock === 'referral' ? (
                <Button
                  title={`À ${skin.referral_tier} parrainages`}
                  kind="soft"
                  compact
                  labelVariant="caption"
                  numberOfLines={1}
                  onPress={() => router.push('/(tabs)/profile')}
                  style={[styles.skinButton, styles.cardButton]}
                />
              ) : (
                <Button
                  title={prices[skin.product_id ?? ''] ?? 'Acheter'}
                  kind="gradient"
                  compact
                  loading={waitingForWebhook}
                  onPress={() => skin.product_id && void purchase(skin.product_id, skin)}
                  style={[styles.skinButton, styles.cardButton]}
                />
              )}
            </Pressable>
          );
        })}
      </View>
      {skins.length === 0 ? (
        <View style={styles.empty}>
          <Text variant="body" color={colors.muted} align="center">
            Aucun style ici pour le moment. Explore les autres catégories.
          </Text>
        </View>
      ) : null}
      {busyProduct ? (
        <View style={styles.purchaseHint}>
          <ActivityIndicator color="#ED1876" />
          <Text variant="caption" color={colors.muted}>Confirmation du store…</Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 22,
  },
  title: {
    marginTop: 6,
  },
  previewStage: {
    height: 212,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  blob: {
    position: 'absolute',
    width: 186,
    height: 164,
    borderRadius: 95,
    backgroundColor: colors.pink,
  },
  creditCard: {
    padding: 16,
    shadowOpacity: 0.04,
  },
  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  creditIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: '#FFF0F5',
  },
  creditText: {
    flex: 1,
  },
  sectionTitle: {
    marginTop: 26,
  },
  partList: {
    gap: 8,
    paddingVertical: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  skinCard: {
    width: '48%',
    height: 190,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: '#FFFFFF',
  },
  skinSelected: {
    borderColor: '#ED1876',
  },
  skinIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  skinName: {
    minHeight: 42,
    fontWeight: '700',
  },
  skinDescription: {
    height: 36,
    marginTop: 3,
  },
  skinButton: {
    marginTop: 'auto',
  },
  cardButton: {
    width: '100%',
  },
  empty: {
    paddingVertical: 28,
  },
  purchaseHint: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 18,
  },
});
