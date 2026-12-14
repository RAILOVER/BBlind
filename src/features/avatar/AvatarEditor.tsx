import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar3D } from './Avatar3D';
import {
  avatarOptionForCatalogSkin,
  type AvatarPart,
  type AvatarSpec,
} from './types';
import { Text } from '@/ui/Text';
import { Chip } from '@/ui/Chip';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icons';
import { colors } from '@/ui/theme';
import { pressHaptic } from '@/lib/haptics';
import type { Skin } from '@/services/skins';

const categories: { key: AvatarPart; label: string; values: string[] }[] = [
  {
    key: 'skin',
    label: 'Peau',
    values: ['porcelain', 'peach', 'wheat', 'sand', 'amber', 'umber', 'chestnut', 'ebony'],
  },
  { key: 'hairStyle', label: 'Cheveux', values: ['bob', 'softFringe'] },
  {
    key: 'hairColor',
    label: 'Couleur',
    values: ['ink', 'espresso', 'chestnut', 'copper', 'honey', 'silver', 'lavender', 'mint'],
  },
  { key: 'eyes', label: 'Yeux', values: ['button', 'starry'] },
];

const optionLabels: Record<string, string> = {
  porcelain: 'Porcelaine',
  peach: 'Pêche',
  wheat: 'Blé',
  sand: 'Sable',
  amber: 'Ambre',
  umber: 'Terre',
  ebony: 'Ébène',
  softFringe: 'Frange douce',
  button: 'Bouton',
  starry: 'Étoilés',
  bob: 'Carré',
  ink: 'Noir encre',
  espresso: 'Expresso',
  chestnut: 'Châtain',
  copper: 'Cuivre',
  honey: 'Miel',
  silver: 'Argent',
  lavender: 'Lavande',
  mint: 'Menthe',
};

const colorValues: Record<string, string> = {
  porcelain: '#FCECE2',
  peach: '#EFA789',
  wheat: '#E3B88C',
  sand: '#D4A373',
  amber: '#BC8354',
  umber: '#9C6644',
  chestnut: '#7F4F24',
  ebony: '#583520',
  ink: '#232227',
  espresso: '#4A3224',
  copper: '#B85D3B',
  honey: '#D9A95B',
  silver: '#C8CCD4',
  lavender: '#9D8EC7',
  mint: '#7BBFA8',
};

function matchingPremiumSkin(catalog: Skin[], part: AvatarPart, value: string) {
  return catalog.find((entry) => {
    const option = avatarOptionForCatalogSkin(entry.part, entry.value);
    return (
      option?.part === part &&
      option.value === value &&
      entry.unlock !== 'free'
    );
  });
}

interface AvatarEditorProps {
  value: AvatarSpec;
  onChange: (value: AvatarSpec) => void;
  catalog: Skin[];
  ownedSkinIds: string[];
  onPremiumPress: (skin: Skin) => void;
  prices?: Record<string, string>;
}

export function AvatarEditor({
  value,
  onChange,
  catalog,
  ownedSkinIds,
  onPremiumPress,
  prices = {},
}: AvatarEditorProps) {
  const [activePart, setActivePart] = React.useState<AvatarPart>('skin');
  const activeCategory = categories.find((category) => category.key === activePart) ?? categories[0];

  const choose = (option: string) => {
    const skin = matchingPremiumSkin(catalog, activePart, option);
    if (skin && !ownedSkinIds.includes(skin.id)) {
      onPremiumPress(skin);
      return;
    }
    pressHaptic();
    onChange({ ...value, [activePart]: option } as AvatarSpec);
  };

  return (
    <View>
      <View style={styles.avatarStage}>
        <View style={styles.blob} />
        <Avatar3D spec={value} size={238} interactive />
        <Text variant="caption" color={colors.muted} style={styles.hint}>
          Fais glisser pour le regarder
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
      >
        {categories.map((category) => (
          <Chip
            key={category.key}
            label={category.label}
            active={activePart === category.key}
            onPress={() => setActivePart(category.key)}
          />
        ))}
      </ScrollView>

      <View style={styles.grid}>
        {activeCategory.values.map((option) => {
          const skin = matchingPremiumSkin(catalog, activePart, option);
          const locked = Boolean(skin && !ownedSkinIds.includes(skin.id));
          const selected = value[activePart] === option;
          const badge =
            skin?.unlock === 'referral'
              ? `${skin.referral_tier ?? 3} parrainages`
              : skin?.product_id
                ? prices[skin.product_id] ?? 'Premium'
                : null;

          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => choose(option)}
              style={[
                styles.option,
                selected && styles.optionSelected,
                locked && styles.optionLocked,
              ]}
            >
              {colorValues[option] ? (
                <View style={[styles.swatch, { backgroundColor: colorValues[option] }]} />
              ) : null}
              <Text variant="caption" color={selected ? colors.ink : colors.muted}>
                {optionLabels[option]}
              </Text>
              {locked && badge ? (
                <View style={styles.badge}>
                  <Icon name="lock" size={10} color={colors.ink} />
                  <Text variant="caption" color={colors.ink} style={styles.badgeText}>
                    {badge}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      <Card style={styles.note}>
        <Text variant="caption" color={colors.muted}>
          Tu peux changer d’avatar à tout moment. Ton vrai visage reste privé jusqu’au reveal.
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarStage: {
    height: 286,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  blob: {
    position: 'absolute',
    width: 250,
    height: 220,
    borderRadius: 120,
    backgroundColor: colors.pink,
    transform: [{ rotate: '-7deg' }],
  },
  hint: {
    position: 'absolute',
    bottom: 0,
  },
  categories: {
    paddingVertical: 8,
    gap: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 12,
  },
  option: {
    minWidth: '30%',
    minHeight: 74,
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
  },
  optionSelected: {
    borderColor: colors.ink,
    borderWidth: 1.5,
  },
  optionLocked: {
    backgroundColor: '#FAF9FB',
  },
  swatch: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(17,17,24,0.12)',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: colors.pink,
  },
  badgeText: {
    fontSize: 9,
    lineHeight: 12,
  },
  note: {
    padding: 14,
    marginTop: 18,
    backgroundColor: colors.surface,
    borderWidth: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
});
