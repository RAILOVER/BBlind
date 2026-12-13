import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { BBlindLogo } from '@/components/BBlindLogo';
import { InkBadge, InkButton, InkCard, PaperGrain } from '@/components/InkUI';
import { PersepolisAvatar } from '@/components/PersepolisAvatar';
import { useApp } from '@/store/AppContext';
import { DEFAULT_AVATAR } from '@/data/skins';
import { theme } from '@/theme';
import { AvatarConfig } from '@/types';

const QUICK_HAIR: { id: AvatarConfig['hair']; label: string }[] = [
  { id: 'bob', label: 'Carré' },
  { id: 'long_wavy', label: 'Ondulé' },
  { id: 'curls', label: 'Bouclé' },
  { id: 'spiky', label: 'Court' },
  { id: 'ponytail', label: 'Queue' },
];

const QUICK_GLASSES: { id: AvatarConfig['glasses']; label: string }[] = [
  { id: 'bblind_shades', label: 'BBlind' },
  { id: 'round_ink', label: 'Rondes' },
  { id: 'cat_eye', label: 'Cat-eye' },
  { id: 'none', label: 'Sans' },
];

const QUICK_OUTFITS: { id: AvatarConfig['outfit']; label: string }[] = [
  { id: 'hoodie', label: 'Corail' },
  { id: 'trench_silver', label: 'Indigo' },
  { id: 'turtleneck', label: 'Noir' },
  { id: 'striped', label: 'Blanc' },
];

export default function OnboardingScreen() {
  const { user, updateProfile, completeOnboarding } = useApp();
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [pseudo, setPseudo] = useState(
    user?.username && user.username !== 'Anonyme' ? user.username : ''
  );
  const [avatar, setAvatar] = useState<AvatarConfig>(
    user?.avatar ?? DEFAULT_AVATAR
  );

  const finish = async () => {
    const cleanName = pseudo.trim() || 'Anonyme';
    await updateProfile({ username: cleanName, avatar });
    completeOnboarding();
    router.replace('/(tabs)/chat');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <PaperGrain />

      {/* Top bar: progress dots + Skip */}
      <View style={styles.topRow}>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[styles.dot, step === i && styles.dotActive]}
            />
          ))}
        </View>
        <Pressable onPress={finish} hitSlop={10}>
          <Text style={styles.skip}>Passer</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {step === 0 && (
          <View style={styles.heroWrap}>
            <BBlindLogo size="md" />
            <View style={styles.avatarStage}>
              <PersepolisAvatar
                config={avatar}
                size={184}
                reaction="wave"
              />
            </View>
            <InkBadge label="100% anonyme • zéro caméra" />
            <Text style={styles.title}>
              Tombe sous le charme avant de voir le visage.
            </Text>
            <Text style={styles.sub}>
              Discute en direct via ton avatar 3D, passe au suivant en un tap, et lancez le reveal 3-2-1 quand le feeling passe.
            </Text>
          </View>
        )}

        {step === 1 && (
          <View style={styles.stepWrap}>
            <Text style={styles.stepTitle}>Ton avatar 3D</Text>
            <Text style={styles.stepSub}>
              Choisis ton pseudo et personnalise ton look en 5 secondes.
            </Text>

            <View style={styles.avatarMiniCenter}>
              <PersepolisAvatar
                config={avatar}
                size={136}
                reaction="cool"
                label={pseudo.trim() || 'Anonyme'}
              />
            </View>

            <TextInput
              value={pseudo}
              onChangeText={setPseudo}
              placeholder="Ton pseudo (ex. Lina, Alex...)"
              placeholderTextColor={theme.colors.inkFaint}
              style={styles.input}
              maxLength={20}
            />

            <View style={styles.group}>
              <Text style={styles.groupLabel}>Coiffure</Text>
              <View style={styles.pillsRow}>
                {QUICK_HAIR.map((item) => {
                  const active = avatar.hair === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setAvatar({ ...avatar, hair: item.id })}
                      style={[styles.pill, active && styles.pillActive]}
                    >
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={styles.groupLabel}>Lunettes</Text>
              <View style={styles.pillsRow}>
                {QUICK_GLASSES.map((item) => {
                  const active = avatar.glasses === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setAvatar({ ...avatar, glasses: item.id })}
                      style={[styles.pill, active && styles.pillActive]}
                    >
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={styles.groupLabel}>Tenue</Text>
              <View style={styles.pillsRow}>
                {QUICK_OUTFITS.map((item) => {
                  const active = avatar.outfit === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setAvatar({ ...avatar, outfit: item.id })}
                      style={[styles.pill, active && styles.pillActive]}
                    >
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepWrap}>
            <Text style={styles.stepTitle}>Comment ça marche</Text>
            <Text style={styles.stepSub}>
              Trois règles simples pour des rencontres vraies.
            </Text>

            <View style={styles.cardsStack}>
              <InkCard style={styles.ruleCard}>
                <View style={styles.ruleNum}>
                  <Text style={styles.ruleNumText}>1</Text>
                </View>
                <View style={styles.ruleBody}>
                  <Text style={styles.ruleTitle}>Match instantané</Text>
                  <Text style={styles.ruleDesc}>
                    Tu es relié en temps réel avec quelqu’un en ligne. Pas de swipe infini.
                  </Text>
                </View>
              </InkCard>

              <InkCard style={styles.ruleCard}>
                <View style={styles.ruleNum}>
                  <Text style={styles.ruleNumText}>2</Text>
                </View>
                <View style={styles.ruleBody}>
                  <Text style={styles.ruleTitle}>Reveal 3-2-1</Text>
                  <Text style={styles.ruleDesc}>
                    Vos vraies photos restent privées jusqu’à ce que vous appuyiez tous les deux sur Reveal.
                  </Text>
                </View>
              </InkCard>

              <InkCard style={styles.ruleCard}>
                <View style={styles.ruleNum}>
                  <Text style={styles.ruleNumText}>3</Text>
                </View>
                <View style={styles.ruleBody}>
                  <Text style={styles.ruleTitle}>Garde le contact</Text>
                  <Text style={styles.ruleDesc}>
                    Après le reveal, ajoutez-vous pour continuer la discussion dans vos Matchs.
                  </Text>
                </View>
              </InkCard>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.footer}>
        {step > 0 && (
          <InkButton
            label="Retour"
            variant="ghost"
            onPress={() => setStep((s) => (s > 0 ? ((s - 1) as 0 | 1 | 2) : 0))}
            style={styles.backBtn}
          />
        )}
        <InkButton
          label={
            step === 0
              ? 'Commencer'
              : step === 1
                ? 'Continuer'
                : 'Entrer dans le chat'
          }
          onPress={() => {
            if (step < 2) {
              setStep((s) => (s + 1) as 0 | 1 | 2);
            } else {
              finish();
            }
          }}
          style={styles.nextBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.paper,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 10,
    paddingBottom: 6,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: theme.colors.accent,
  },
  skip: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.inkMuted,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 12,
    justifyContent: 'center',
  },
  heroWrap: {
    alignItems: 'center',
    gap: 16,
  },
  avatarStage: {
    marginVertical: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.ink,
    textAlign: 'center',
    letterSpacing: -0.6,
    lineHeight: 32,
  },
  sub: {
    fontSize: 14,
    color: theme.colors.inkMuted,
    textAlign: 'center',
    lineHeight: 21,
    paddingHorizontal: 6,
  },
  stepWrap: {
    gap: 14,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: -0.5,
  },
  stepSub: {
    fontSize: 14,
    color: theme.colors.inkMuted,
    lineHeight: 20,
    marginTop: -6,
  },
  avatarMiniCenter: {
    alignItems: 'center',
    marginVertical: 2,
  },
  input: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.ink,
  },
  group: {
    gap: 7,
  },
  groupLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.inkMuted,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pillActive: {
    backgroundColor: theme.colors.accent,
    borderColor: theme.colors.accent,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.inkSoft,
  },
  pillTextActive: {
    color: theme.colors.white,
  },
  cardsStack: {
    gap: 12,
    marginTop: 6,
  },
  ruleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  ruleNum: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleNumText: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.accent,
  },
  ruleBody: {
    flex: 1,
    gap: 3,
  },
  ruleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ink,
  },
  ruleDesc: {
    fontSize: 13,
    color: theme.colors.inkMuted,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 14,
    backgroundColor: theme.colors.paper,
  },
  backBtn: {
    paddingHorizontal: 18,
  },
  nextBtn: {
    flex: 1,
  },
});
