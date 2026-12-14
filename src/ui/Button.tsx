import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { pressHaptic } from '@/lib/haptics';
import { Text, type TextVariant } from './Text';
import { colors, radii } from './theme';

type ButtonKind = 'primary' | 'outline' | 'gradient' | 'soft' | 'danger';

interface ButtonProps {
  title: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  labelVariant?: TextVariant;
  labelStyle?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

const AnimatedView = Animated.View;

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled = false,
  loading = false,
  style,
  compact = false,
  labelVariant = 'body',
  labelStyle,
  numberOfLines,
}: ButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const isDisabled = disabled || loading;
  const foreground = kind === 'outline' || kind === 'soft' ? colors.ink : '#FFFFFF';

  return (
    <AnimatedView style={[animatedStyle, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled }}
        disabled={isDisabled}
        onPress={() => {
          pressHaptic();
          onPress();
        }}
        onPressIn={() => {
          scale.set(withSpring(0.97, { damping: 16, stiffness: 260 }));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 16, stiffness: 260 }));
        }}
        style={[
          styles.button,
          compact && styles.compact,
          kind === 'primary' && styles.primary,
          kind === 'danger' && styles.danger,
          kind === 'outline' && styles.outline,
          kind === 'soft' && styles.soft,
          isDisabled && styles.disabled,
        ]}
      >
        {kind === 'gradient' ? (
          <LinearGradient
            colors={colors.brand}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {loading ? (
          <ActivityIndicator color={foreground} />
        ) : (
          <Text
            variant={labelVariant}
            numberOfLines={numberOfLines}
            color={foreground}
            style={[styles.label, labelStyle]}
          >
            {title}
          </Text>
        )}
      </Pressable>
    </AnimatedView>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: radii.pill,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexDirection: 'row',
  },
  compact: {
    minHeight: 46,
    paddingHorizontal: 18,
  },
  primary: {
    backgroundColor: colors.ink,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  outline: {
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderWidth: 1,
  },
  soft: {
    backgroundColor: colors.surface,
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    fontWeight: '700',
  },
});
