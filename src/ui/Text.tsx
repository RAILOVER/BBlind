import React from 'react';
import { Text as NativeText, type TextProps, type TextStyle } from 'react-native';
import { fontFamilies, typography } from './theme';

export type TextVariant = keyof typeof typography;

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
}

export function Text({
  variant = 'body',
  color = '#111118',
  align,
  style,
  ...props
}: AppTextProps) {
  const family =
    variant === 'display'
      ? fontFamilies.extraBold
      : variant === 'title'
        ? fontFamilies.extraBold
        : variant === 'heading'
          ? fontFamilies.bold
          : variant === 'caption'
            ? fontFamilies.semibold
            : fontFamilies.medium;

  return (
    <NativeText
      {...props}
      style={[typography[variant], { color, fontFamily: family, textAlign: align }, style]}
    />
  );
}
