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
  { key: 'skin', label: 'Peau', values: ['porcelain', 'light', 'warm', 'tan', 'brown', 'deep'] },
  {
    key: 'hairStyle',
    label: 'Cheveux',
    values: ['long', 'bob', 'short', 'buzz', 'ponytail', 'bun', 'curls', 'spiky', 'wavy_long', 'pigtails'],
  },
  {
    key: 'hairColor',
    label: 'Couleur',
    values: ['black', 'dark_brown', 'brown', 'ginger', 'blonde', 'pink', 'lilac', 'blue'],
  },
  { key: 'top', label: 'Haut', values: ['tee', 'hoodie', 'sweater', 'shirt', 'jacket'] },
  {
    key: 'topColor',
    label: 'Couleur haut',
    values: ['white', 'cream', 'black', 'navy', 'sage', 'sky', 'coral', 'magenta', 'lilac', 'mustard'],
  },
  { key: 'bottom', label: 'Bas', values: ['jeans', 'joggers', 'shorts', 'skirt'] },
  {
    key: 'bottomColor',
    label: 'Couleur bas',
    values: ['white', 'cream', 'black', 'navy', 'sage', 'sky', 'coral', 'magenta', 'lilac', 'mustard'],
  },
  { key: 'hat', label: 'Chapeau', values: ['none', 'bucket', 'beanie', 'cap_back', 'cap_front', 'beret'] },
  { key: 'glasses', label: 'Lunettes', values: ['none', 'round', 'square', 'sunglasses'] },
  { key: 'eyes', label: 'Yeux', values: ['round', 'sleepy', 'sparkle', 'lashes'] },
  { key: 'facing', label: 'Vue', values: ['right', 'left', 'front'] },
];

const optionLabels: Record<string, string> = {
  porcelain: 'Porcelaine',
  light: 'Clair',
  warm: 'Doré',
  tan: 'Miel',
  brown: 'Brun',
  deep: 'Ébène',
  long: 'Longs',
  bob: 'Carré',
  short: 'Court',
  buzz: 'Ras',
  ponytail: 'Queue-de-cheval',
  bun: 'Chignon',
  curls: 'Boucles',
  spiky: 'Ébouriffé',
  wavy_long: 'Ondulés',
  pigtails: 'Couettes',
  black: 'Noir',
  dark_brown: 'Brun foncé',
  ginger: 'Cuivré',
  blonde: 'Blond',
  pink: 'Rose',
  lilac: 'Lilas',
  blue: 'Bleu',
  tee: 'T-shirt',
  hoodie: 'Sweat',
  sweater: 'Pull',
  shirt: 'Chemise',
  jacket: 'Veste',
  white: 'Blanc',
  cream: 'Crème',
  navy: 'Marine',
  sage: 'Sauge',
  sky: 'Ciel',
  coral: 'Corail',
  magenta: 'Magenta',
  mustard: 'Moutarde',
  jeans: 'Jean',
  joggers: 'Jogging',
  shorts: 'Short',
  skirt: 'Jupe',
  none: 'Sans',
  bucket: 'Seau',
  beanie: 'Bonnet',
  cap_back: 'Casquette dos',
  cap_front: 'Casquette',
  beret: 'Béret',
  round: 'Ronds',
  square: 'Carrés',
  sunglasses: 'Solaires',
  sleepy: 'Endormis',
  sparkle: 'Étoilés',
  lashes: 'Cils',
  right: '3/4 droite',
  left: '3/4 gauche',
  front: 'Face',
};

const colorValues: Record<string, string> = {
  porcelain: '#F4D8CF',
  light: '#E8B99B',
  warm: '#D8946F',
  tan: '#B87759',
  brown: '#85533D',
  deep: '#563629',
  black: '#28252B',
  dark_brown: '#42302B',
  ginger: '#B95F3D',
  blonde: '#D4AE68',
  pink: '#D975A6',
  lilac: '#8C6CB8',
  blue: '#4775AE',
  white: '#FFFDFB',
  cream: '#F4E9D3',
  navy: '#344B69',
  sage: '#8BA78B',
  sky: '#75A9D1',
  coral: '#E77673',
  magenta: '#D94D91',
  mustard: '#D0A343',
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
