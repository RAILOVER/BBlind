import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import { normalizeAvatar } from '@/features/avatar/types';
import { useProfileStore } from '@/stores/profile';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icons';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { colors } from '@/ui/theme';

const steps = [
  ['01', 'Fais connaissance', 'Parlez sans partager vos photos.'],
  ['02', 'Révélez ensemble', 'Le compte à rebours démarre si vous êtes deux.'],
  ['03', 'Gardez le contact', 'Retrouvez-vous dans tes contacts.'],
];

export default function HomeScreen() {
  const profile = useProfileStore((state) => state.profile);
  const avatar = normalizeAvatar(profile?.avatar);

  return (
    <Screen contentStyle={styles.content}>
      <View style={styles.topline}>
        <View style={styles.greeting}>
          <Text variant="caption" color={colors.muted}>Bonjour,</Text>
          <Text variant="heading">{profile?.username ?? 'Toi'}</Text>
        </View>
        <Image source={require('../../../assets/logo-mark.png')} style={styles.logo} resizeMode="contain" />
      </View>
      <View style={styles.avatarStage}>
        <View style={styles.blob} />
        <Avatar3D spec={avatar} size={236} />
        <View style={styles.creditPill}>
          <Icon name="sparkle" size={15} color="#ED1876" />
          <Text variant="caption">{profile?.reveal_credits ?? 0} crédits Reveal</Text>
        </View>
      </View>
      <Text variant="display" align="center" style={styles.headline}>
        Prêt·e pour une rencontre ?
      </Text>
      <Text variant="body" color={colors.muted} align="center" style={styles.subhead}>
        Une vraie conversation, sans caméra et sans pression.
      </Text>
      <Button
        title="Lancer une rencontre"
        onPress={() => router.push('/match')}
        style={styles.start}
      />
      <Card style={styles.howCard}>
        <View style={styles.cardTitleRow}>
          <Text variant="heading">Comment ça marche</Text>
          <Icon name="sparkle" size={20} color="#ED1876" />
        </View>
        {steps.map(([number, title, detail]) => (
          <View key={number} style={styles.step}>
            <View style={styles.stepNumber}>
              <Text variant="caption" color={colors.muted}>{number}</Text>
            </View>
            <View style={styles.stepText}>
              <Text variant="body" style={styles.stepTitle}>{title}</Text>
              <Text variant="caption" color={colors.muted}>{detail}</Text>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 20,
  },
  topline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greeting: {
    gap: 2,
  },
  logo: {
    width: 30,
    height: 30,
  },
  avatarStage: {
    height: 264,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  blob: {
    position: 'absolute',
    width: 228,
    height: 208,
    borderRadius: 120,
    backgroundColor: colors.pink,
    transform: [{ rotate: '-8deg' }],
  },
  creditPill: {
    position: 'absolute',
    bottom: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.line,
  },
  headline: {
    marginTop: 4,
  },
  subhead: {
    marginTop: 10,
    maxWidth: 320,
    alignSelf: 'center',
  },
  start: {
    marginTop: 22,
  },
  howCard: {
    marginTop: 24,
    padding: 18,
    shadowOpacity: 0.045,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  step: {
    minHeight: 56,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  stepNumber: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  stepText: {
    flex: 1,
    gap: 1,
  },
  stepTitle: {
    fontWeight: '700',
  },
});
