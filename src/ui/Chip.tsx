import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from './Text';
import { colors, radii } from './theme';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
}

export function Chip({ label, active = false, onPress }: ChipProps) {
  const content = (
    <Text variant="caption" color={active ? '#FFFFFF' : colors.muted}>
      {label}
    </Text>
  );
  if (!onPress) return <Pressable style={[styles.chip, active && styles.active]}>{content}</Pressable>;
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.active]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 38,
    paddingHorizontal: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
  },
  active: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
});
