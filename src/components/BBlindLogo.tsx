import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/theme';

const LOGO_MARK = require('../../assets/logo-mark.png');

interface BBlindLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  iconOnly?: boolean;
}

const SIZES = {
  sm: { icon: 34, fontSize: 22, gap: 8, letterSpacing: -0.8 },
  md: { icon: 48, fontSize: 32, gap: 11, letterSpacing: -1.2 },
  lg: { icon: 64, fontSize: 42, gap: 14, letterSpacing: -1.6 },
};

export function BBlindLogo({
  variant = 'dark',
  size = 'md',
  iconOnly = false,
}: BBlindLogoProps) {
  const fg = variant === 'dark' ? theme.colors.ink : theme.colors.paper;
  const spec = SIZES[size];

  if (iconOnly) {
    return (
      <Image
        source={LOGO_MARK}
        style={{ width: spec.icon, height: spec.icon }}
        resizeMode="contain"
        accessibilityLabel="BBlind"
      />
    );
  }

  return (
    <View style={[styles.row, { gap: spec.gap }]}>
      <Image
        source={LOGO_MARK}
        style={{ width: spec.icon, height: spec.icon }}
        resizeMode="contain"
        accessibilityLabel="BBlind"
      />
      <Text
        style={[
          styles.wordmark,
          {
            color: fg,
            fontSize: spec.fontSize,
            letterSpacing: spec.letterSpacing,
            lineHeight: spec.fontSize * 1.05,
          },
        ]}
      >
        bblind
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    fontWeight: '900',
    includeFontPadding: false,
  },
});
