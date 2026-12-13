import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { acceptTerms } from '@/services/profile';
import { frenchError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icons';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

const rules = [
  'Respecte la personne derrière l’avatar.',
  'Aucun contenu sexuel ou explicite.',
  'Ne partage pas d’informations personnelles au premier message.',
  'Signale ce qui te met mal à l’aise.',
];

export default function RulesScreen() {
  const [adult, setAdult] = useState(false);
  const [loading, setLoading] = useState(false);
  const { show } = useToast();

  const continueOnboarding = async () => {
    if (!adult) {
      show('Tu dois avoir 18 ans ou plus pour utiliser BBlind.');
      return;
    }
    setLoading(true);
    try {
      await acceptTerms();
      router.replace('/(onboarding)/avatar');
    } catch (error) {
      show(frenchError(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen contentStyle={styles.content}>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Icon name="back" />
      </Pressable>
      <Text variant="caption" color={colors.muted}>Deux minutes pour poser le cadre</Text>
      <Text variant="title" style={styles.title}>Une belle rencontre, c’est d’abord du respect.</Text>
      <Text variant="body" color={colors.muted} style={styles.intro}>
        Quelques règles simples protègent tout le monde.
      </Text>

      <Card style={styles.rulesCard}>
        {rules.map((rule, index) => (
          <View key={rule} style={styles.rule}>
            <View style={styles.ruleNumber}>
              <Text variant="caption" color={colors.muted}>0{index + 1}</Text>
            </View>
            <Text variant="body" style={styles.ruleText}>{rule}</Text>
          </View>
        ))}
      </Card>

      <Pressable onPress={() => setAdult((value) => !value)} style={styles.adultRow}>
        <View style={[styles.checkbox, adult && styles.checkboxActive]}>
          {adult ? <Text variant="caption" color="#FFFFFF">✓</Text> : null}
        </View>
        <Text variant="body" style={styles.adultText}>J’ai 18 ans ou plus.</Text>
      </Pressable>

      <View style={styles.legal}>
        <Text variant="caption" color={colors.muted}>En continuant, tu acceptes nos </Text>
        <Text
          accessibilityRole="link"
          variant="caption"
          onPress={() => router.push('/legal/cgu')}
          style={styles.link}
        >
          CGU
        </Text>
        <Text variant="caption" color={colors.muted}> et notre </Text>
        <Text
          accessibilityRole="link"
          variant="caption"
          onPress={() => router.push('/legal/confidentialite')}
          style={styles.link}
        >
          politique de confidentialité.
        </Text>
      </View>

      <Button
        title="J’accepte et je continue"
        onPress={continueOnboarding}
        loading={loading}
        style={styles.button}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingTop: 12,
  },
  back: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
    borderRadius: 21,
    backgroundColor: colors.surface,
  },
  title: {
    marginTop: 10,
    maxWidth: 340,
  },
  intro: {
    marginTop: 10,
    marginBottom: 24,
  },
  rulesCard: {
    paddingVertical: 8,
    shadowOpacity: 0.04,
  },
  rule: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  ruleNumber: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  ruleText: {
    flex: 1,
  },
  adultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 22,
  },
  checkbox: {
    width: 25,
    height: 25,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#D7D5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  adultText: {
    fontWeight: '700',
  },
  legal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 24,
  },
  link: {
    color: colors.ink,
    textDecorationLine: 'underline',
  },
  button: {
    marginTop: 'auto',
  },
});
