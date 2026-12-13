import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AvatarConfig } from '@/types';
import { PersepolisAvatar } from '@/components/PersepolisAvatar';
import { InkButton } from '@/components/InkUI';
import { SKINS_CATALOG } from '@/data/skins';
import { theme } from '@/theme';

type TabKey =
  | 'face'
  | 'hair'
  | 'eyes'
  | 'mouth'
  | 'glasses'
  | 'accessory'
  | 'outfit'
  | 'background'
  | 'effect';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'face', label: 'Visage' },
  { key: 'hair', label: 'Coiffure' },
  { key: 'eyes', label: 'Yeux' },
  { key: 'mouth', label: 'Bouche' },
  { key: 'glasses', label: 'Lunettes' },
  { key: 'accessory', label: 'Chapeaux' },
  { key: 'outfit', label: 'Tenue' },
  { key: 'background', label: 'Fond' },
  { key: 'effect', label: 'Effets' },
];

const OPTIONS: Record<TabKey, { id: string; label: string }[]> = {
  face: [
    { id: 'round', label: 'Rond' },
    { id: 'oval', label: 'Ovale' },
    { id: 'square', label: 'Carré' },
    { id: 'pointed', label: 'Fin' },
  ],
  hair: [
    { id: 'bob', label: 'Carré' },
    { id: 'spiky', label: 'Ébouriffé' },
    { id: 'long_wavy', label: 'Long' },
    { id: 'bangs', label: 'Frange' },
    { id: 'ponytail', label: 'Queue' },
    { id: 'curls', label: 'Boucles' },
    { id: 'buzz', label: 'Court' },
  ],
  eyes: [
    { id: 'classic', label: 'Classique' },
    { id: 'happy', label: 'Joyeux' },
    { id: 'wink', label: 'Clin d’œil' },
    { id: 'intense', label: 'Intense' },
    { id: 'sleepy', label: 'Cool' },
  ],
  mouth: [
    { id: 'smile', label: 'Sourire' },
    { id: 'smirk', label: 'Malicieux' },
    { id: 'grin', label: 'Grand rire' },
    { id: 'cat', label: 'Chat' },
    { id: 'neutral', label: 'Neutre' },
  ],
  glasses: [
    { id: 'none', label: 'Aucune' },
    { id: 'round_ink', label: 'Rondes' },
    { id: 'bblind_shades', label: 'BBlind' },
    { id: 'cat_eye', label: 'Cat-Eye' },
    { id: 'monocle_bronze', label: 'Monocle' },
    { id: 'visor_gold', label: 'Visière' },
  ],
  accessory: [
    { id: 'none', label: 'Aucun' },
    { id: 'bucket_hat', label: 'Bob' },
    { id: 'beret', label: 'Béret' },
    { id: 'beanie', label: 'Bonnet' },
    { id: 'headphones', label: 'Casque' },
    { id: 'halo_silver', label: 'Auréole' },
    { id: 'crown_gold', label: 'Couronne' },
  ],
  outfit: [
    { id: 'turtleneck', label: 'Col roulé' },
    { id: 'hoodie', label: 'Hoodie' },
    { id: 'jacket', label: 'Veste' },
    { id: 'striped', label: 'Marinière' },
    { id: 'trench_silver', label: 'Trench' },
    { id: 'cape_gold', label: 'Cape' },
  ],
  background: [
    { id: 'paper', label: 'Papier' },
    { id: 'halftone', label: 'Trame BD' },
    { id: 'stripes', label: 'Rayures' },
    { id: 'starburst', label: 'Éclat' },
    { id: 'ink_moon', label: 'Lune' },
    { id: 'noir_eclipse', label: 'Éclipse' },
  ],
  effect: [
    { id: 'none', label: 'Aucun' },
    { id: 'ink_sparks', label: 'Étincelles' },
    { id: 'floating_stars', label: 'Bulles' },
    { id: 'noir_aura', label: 'Aura' },
  ],
};

interface AvatarCreatorProps {
  value: AvatarConfig;
  ownedSkinIds: string[];
  onChange: (next: AvatarConfig) => void;
  onLockedSkinPress?: (skinId: string) => void;
}

export function AvatarCreator({
  value,
  ownedSkinIds,
  onChange,
  onLockedSkinPress,
}: AvatarCreatorProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('hair');

  const isLocked = (tab: TabKey, partId: string) => {
    const skin = SKINS_CATALOG.find((s) => s.category === tab && s.partId === partId);
    if (!skin) return null;
    if (ownedSkinIds.includes(skin.id)) return null;
    return skin;
  };

  const randomize = () => {
    const pick = (tab: TabKey) => {
      const unlocked = OPTIONS[tab].filter((o) => !isLocked(tab, o.id));
      return unlocked[Math.floor(Math.random() * unlocked.length)]?.id ?? OPTIONS[tab][0].id;
    };
    onChange({
      face: pick('face') as AvatarConfig['face'],
      hair: pick('hair') as AvatarConfig['hair'],
      eyes: pick('eyes') as AvatarConfig['eyes'],
      mouth: pick('mouth') as AvatarConfig['mouth'],
      glasses: pick('glasses') as AvatarConfig['glasses'],
      accessory: pick('accessory') as AvatarConfig['accessory'],
      outfit: pick('outfit') as AvatarConfig['outfit'],
      background: pick('background') as AvatarConfig['background'],
      effect: pick('effect') as AvatarConfig['effect'],
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.previewRow}>
        <PersepolisAvatar config={value} size={156} animated />
        <View style={styles.previewActions}>
          <Text style={styles.previewTitle}>TON AVATAR</Text>
          <Text style={styles.previewSub}>
            Seul ton avatar est visible pendant le chat anonyme.
          </Text>
          <InkButton label="Aléatoire" variant="secondary" compact onPress={randomize} />
        </View>
      </View>

      {/* Category tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {TABS.map((t) => {
          const active = t.key === activeTab;
          return (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={[styles.tabPill, active && styles.tabPillActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Modular option grid (Focus-Plane style) */}
      <View style={styles.grid}>
        {OPTIONS[activeTab].map((opt) => {
          const selected = value[activeTab] === opt.id;
          const lockedSkin = isLocked(activeTab, opt.id);
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                if (lockedSkin) {
                  onLockedSkinPress?.(lockedSkin.id);
                  return;
                }
                onChange({ ...value, [activeTab]: opt.id } as AvatarConfig);
              }}
              style={[
                styles.optionCard,
                selected && styles.optionCardSelected,
                lockedSkin && styles.optionCardLocked,
              ]}
            >
              <Text
                style={[styles.optionLabel, selected && styles.optionLabelSelected]}
                numberOfLines={1}
              >
                {opt.label}
              </Text>
              {lockedSkin && (
                <Text style={styles.lockTag}>
                  {lockedSkin.unlockType === 'referral'
                    ? `${lockedSkin.referralTier} INV.`
                    : lockedSkin.priceLabel}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  previewActions: {
    flex: 1,
    gap: 8,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.colors.ink,
    letterSpacing: 1,
  },
  previewSub: {
    fontSize: 12,
    color: theme.colors.inkMuted,
    lineHeight: 17,
  },
  tabsRow: {
    gap: 8,
    paddingVertical: 4,
  },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
  },
  tabPillActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.inkSoft,
  },
  tabTextActive: {
    color: theme.colors.white,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionCard: {
    width: '31%',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  optionCardSelected: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  optionCardLocked: {
    borderStyle: 'dashed',
    backgroundColor: theme.colors.paperAlt,
  },
  optionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  optionLabelSelected: {
    color: theme.colors.white,
  },
  lockTag: {
    fontSize: 10,
    fontWeight: '900',
    color: theme.colors.inkMuted,
    letterSpacing: 0.5,
  },
});
