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
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { theme } from '@/theme';

/**
 * Subtle ambient blush/magenta glow backdrop — replaces old retro paper grain.
 */
export function PaperGrain({ dark = false }: { dark?: boolean }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient
            id={dark ? 'ambientDark' : 'ambientLight'}
            cx="50%"
            cy="0%"
            r="70%"
          >
            <Stop
              offset="0%"
              stopColor={dark ? '#ED1876' : '#FF5263'}
              stopOpacity={dark ? '0.22' : '0.09'}
            />
            <Stop
              offset="55%"
              stopColor={dark ? '#AC0B9E' : '#ED1876'}
              stopOpacity={dark ? '0.08' : '0.03'}
            />
            <Stop offset="100%" stopColor={dark ? '#11131A' : '#F8F7FA'} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect
          width="100%"
          height="100%"
          fill={`url(#${dark ? 'ambientDark' : 'ambientLight'})`}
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
        isPrimary && theme.shadow.accent,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'secondary' && theme.shadow.ink,
        isInverted && styles.buttonInverted,
        isGhost && styles.buttonGhost,
        pressed && !disabled && styles.buttonPressed,
        disabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={isPrimary ? theme.colors.white : theme.colors.accent}
          size="small"
        />
      ) : (
        <Text
          style={[
            styles.buttonText,
            compact && styles.buttonTextCompact,
            isPrimary && styles.buttonTextPrimary,
            variant === 'secondary' && styles.buttonTextDark,
            isInverted && styles.buttonTextInverted,
            isGhost && styles.buttonTextGhost,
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
    borderRadius: theme.radius.pill,
    paddingVertical: 15,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  buttonCompact: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    minHeight: 38,
  },
  buttonPrimary: {
    backgroundColor: theme.colors.accent,
  },
  buttonSecondary: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  buttonInverted: {
    backgroundColor: theme.colors.white,
  },
  buttonGhost: {
    backgroundColor: theme.colors.paperAlt,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  buttonDisabled: {
    opacity: 0.42,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  buttonTextCompact: {
    fontSize: 13,
    fontWeight: '700',
  },
  buttonTextPrimary: {
    color: theme.colors.white,
  },
  buttonTextDark: {
    color: theme.colors.ink,
  },
  buttonTextInverted: {
    color: theme.colors.accent,
  },
  buttonTextGhost: {
    color: theme.colors.inkSoft,
  },
  card: {
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
  },
  cardLight: {
    backgroundColor: theme.colors.white,
    borderColor: theme.colors.border,
  },
  cardDark: {
    backgroundColor: '#161722',
    borderColor: 'rgba(255,255,255,0.08)',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
    alignSelf: 'flex-start',
  },
  badgeDefault: {
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
  },
  badgeInverted: {
    backgroundColor: theme.colors.accent,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  badgeTextDefault: {
    color: theme.colors.accent,
  },
  badgeTextInverted: {
    color: theme.colors.white,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    width: '100%',
    marginVertical: theme.spacing.md,
  },
});
