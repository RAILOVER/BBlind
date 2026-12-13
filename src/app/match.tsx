import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Avatar3D } from '@/features/avatar/Avatar3D';
import { normalizeAvatar } from '@/features/avatar/types';
import { useMatchmaking } from '@/hooks/useMatchmaking';
import { frenchError } from '@/lib/errors';
import { useProfileStore } from '@/stores/profile';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { colors } from '@/ui/theme';

const AnimatedView = Animated.View;

function elapsedLabel(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export default function MatchScreen() {
  const profile = useProfileStore((state) => state.profile);
  const avatar = normalizeAvatar(profile?.avatar);
  const { roomId, elapsed, error, cancel } = useMatchmaking();
  const { show } = useToast();
  const lastError = useRef<string | null>(null);
  const pulse = useSharedValue(0.8);
  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 1.2 - pulse.value * 0.4,
  }));

  useEffect(() => {
    pulse.set(withRepeat(
      withTiming(1.12, { duration: 1500, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    ));
  }, [pulse]);

  useEffect(() => {
    if (roomId) router.replace(`/room/${roomId}`);
  }, [roomId]);

  useEffect(() => {
    if (!error) {
      lastError.current = null;
      return;
    }
    const message = frenchError(error);
    if (lastError.current !== message) show(message);
    lastError.current = message;
  }, [error, show]);

  const stopSearching = async () => {
    try {
      await cancel();
    } catch (cancelError) {
      show(frenchError(cancelError));
    }
    router.replace('/(tabs)');
  };

  return (
    <Screen
      scroll={false}
      contentStyle={styles.content}
    >
      <Text variant="caption" color={colors.muted}>Rencontre anonyme</Text>
      <Text variant="title" style={styles.title}>Un instant, on s’occupe de tout.</Text>
      <View style={styles.searchStage}>
        <AnimatedView style={[styles.ring, ringStyle]}>
          <LinearGradient colors={colors.brand} style={styles.ringFill} />
          <View style={styles.ringHole} />
        </AnimatedView>
        <View style={[styles.ring, styles.ringInner]}>
          <LinearGradient colors={colors.brand} style={styles.ringFill} />
          <View style={styles.ringInnerHole} />
        </View>
        <Avatar3D spec={avatar} size={196} />
      </View>
      <Text variant="heading" align="center" style={styles.searching}>
        On te cherche quelqu’un…
      </Text>
      <Text variant="body" color={colors.muted} align="center" style={styles.elapsed}>
        Depuis {elapsedLabel(elapsed)}
      </Text>
      {error ? (
        <Text variant="caption" color={colors.danger} align="center" style={styles.error}>
          {frenchError(error)}
        </Text>
      ) : null}
      <View style={styles.bottom}>
        <ActivityIndicator color="#ED1876" size="small" />
        <Button title="Annuler" kind="outline" onPress={stopSearching} style={styles.cancel} />
      </View>
      <Text variant="caption" color={colors.muted} align="center" style={styles.privacy}>
        Pas de caméra. Pas de photo. Juste une conversation.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingTop: 24,
    alignItems: 'center',
  },
  title: {
    marginTop: 8,
    maxWidth: 330,
    textAlign: 'center',
  },
  searchStage: {
    width: 280,
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 36,
  },
  ring: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 140,
    overflow: 'hidden',
  },
  ringInner: {
    width: 216,
    height: 216,
    opacity: 0.64,
  },
  ringFill: {
    ...StyleSheet.absoluteFill,
    borderRadius: 140,
  },
  ringHole: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderRadius: 140,
    backgroundColor: '#FFFFFF',
  },
  ringInnerHole: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderRadius: 140,
    backgroundColor: '#FFFFFF',
  },
  searching: {
    marginTop: 12,
  },
  elapsed: {
    marginTop: 6,
  },
  error: {
    marginTop: 8,
  },
  bottom: {
    width: '100%',
    alignItems: 'center',
    gap: 20,
    marginTop: 'auto',
  },
  cancel: {
    width: '100%',
  },
  privacy: {
    marginTop: 16,
    marginBottom: 10,
  },
});
