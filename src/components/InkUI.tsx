import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
  ActivityIndicator,
} from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { theme } from '@/theme';

export function PaperGrain({ dark = false }: { dark?: boolean }) {
  const dotColor = dark ? 'rgba(246, 243, 236, 0.08)' : 'rgba(10, 10, 10, 0.06)';
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id={dark ? 'grainDark' : 'grainLight'}
            width="16"
            height="16"
            patternUnits="userSpaceOnUse"
          >
            <Circle cx="2" cy="3" r="0.8" fill={dotColor} />
            <Circle cx="10" cy="7" r="0.6" fill={dotColor} />
            <Circle cx="6" cy="13" r="0.9" fill={dotColor} />
            <Circle cx="14" cy="14" r="0.5" fill={dotColor} />
          </Pattern>
        </Defs>
        <Rect
          width="100%"
          height="100%"
          fill={`url(#${dark ? 'grainDark' : 'grainLight'})`}
        />
      </Svg>
    </View>
  );
}

interface InkButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'inverted';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  compact?: boolean;
}

export function InkButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  compact = false,
}: InkButtonProps) {
  const isPrimary = variant === 'primary';
  const isInverted = variant === 'inverted';
  const isGhost = variant === 'ghost';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.buttonBase,
        compact && styles.buttonCompact,
        isPrimary && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        isInverted && styles.buttonInverted,
        isGhost && styles.buttonGhost,
        !isGhost && theme.shadow.ink,
        pressed && !disabled && styles.buttonPressed,
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={isPrimary ? theme.colors.paper : theme.colors.ink}
          size="small"
        />
      ) : (
        <Text
          style={[
            styles.buttonText,
            compact && styles.buttonTextCompact,
            isPrimary && styles.buttonTextPrimary,
            (variant === 'secondary' || isGhost || isInverted) &&
              styles.buttonTextDark,
            textStyle,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function InkCard({
  children,
  style,
  dark = false,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  dark?: boolean;
}) {
  return (
    <View
      style={[
        styles.card,
        dark ? styles.cardDark : styles.cardLight,
        theme.shadow.ink,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function InkBadge({
  label,
  inverted = false,
  style,
}: {
  label: string;
  inverted?: boolean;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        styles.badge,
        inverted ? styles.badgeInverted : styles.badgeDefault,
        style,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          inverted ? styles.badgeTextInverted : styles.badgeTextDefault,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function InkDivider({ style }: { style?: ViewStyle }) {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  buttonBase: {
    borderWidth: theme.borderWidth.thick,
    borderColor: theme.colors.ink,
    borderRadius: theme.radius.md,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonCompact: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    minHeight: 38,
  },
  buttonPrimary: {
    backgroundColor: theme.colors.ink,
  },
  buttonSecondary: {
    backgroundColor: theme.colors.paper,
  },
  buttonInverted: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.white,
  },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: theme.colors.borderLight,
  },
  buttonPressed: {
    transform: [{ translateX: 2 }, { translateY: 2 }],
    shadowOffset: { width: 1, height: 1 },
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  buttonTextCompact: {
    fontSize: 12,
    letterSpacing: 0.6,
  },
  buttonTextPrimary: {
    color: theme.colors.paper,
  },
  buttonTextDark: {
    color: theme.colors.ink,
  },
  card: {
    borderWidth: theme.borderWidth.thick,
    borderColor: theme.colors.ink,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
  },
  cardLight: {
    backgroundColor: theme.colors.white,
  },
  cardDark: {
    backgroundColor: theme.colors.ink,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    borderWidth: 1.5,
    borderColor: theme.colors.ink,
    alignSelf: 'flex-start',
  },
  badgeDefault: {
    backgroundColor: theme.colors.paperAlt,
  },
  badgeInverted: {
    backgroundColor: theme.colors.ink,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  badgeTextDefault: {
    color: theme.colors.ink,
  },
  badgeTextInverted: {
    color: theme.colors.paper,
  },
  divider: {
    height: 2,
    backgroundColor: theme.colors.ink,
    width: '100%',
    marginVertical: theme.spacing.md,
  },
});
