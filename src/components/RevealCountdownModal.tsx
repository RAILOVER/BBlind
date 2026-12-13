import React, { useEffect, useState } from 'react';
import { Animated, Modal, StyleSheet, Text, View } from 'react-native';
import { PaperGrain } from '@/components/InkUI';
import { theme } from '@/theme';

interface RevealCountdownModalProps {
  visible: boolean;
  onComplete: () => void;
}

export function RevealCountdownModal({ visible, onComplete }: RevealCountdownModalProps) {
  const [count, setCount] = useState(3);
  const [scale] = useState(() => new Animated.Value(0.4));
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;

    const t0 = setTimeout(() => setCount(3), 0);
    const t1 = setTimeout(() => setCount(2), 950);
    const t2 = setTimeout(() => setCount(1), 1900);
    const t3 = setTimeout(() => {
      onComplete();
    }, 2850);

    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [visible, onComplete]);

  useEffect(() => {
    if (!visible) return;
    scale.setValue(0.35);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [count, visible, scale, opacity]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <PaperGrain dark />
        <Text style={styles.kicker}>REVEAL MUTUEL</Text>
        <Animated.View
          style={[
            styles.circle,
            { opacity, transform: [{ scale }] },
          ]}
        >
          <Text style={styles.number}>{count}</Text>
        </Animated.View>
        <Text style={styles.caption}>Les masques d’encre tombent...</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: theme.colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.paper,
    letterSpacing: 4,
  },
  circle: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 5,
    borderColor: theme.colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.ink,
  },
  number: {
    fontSize: 96,
    fontWeight: '900',
    color: theme.colors.paper,
    lineHeight: 106,
  },
  caption: {
    fontSize: 14,
    color: theme.colors.borderLight,
    letterSpacing: 0.5,
  },
});
