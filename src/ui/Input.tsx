import React from 'react';
import {
  StyleSheet,
  TextInput,
  type TextInputProps,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { colors, radii } from './theme';

interface InputProps extends TextInputProps {
  containerStyle?: StyleProp<TextStyle>;
}

export function Input({ style, containerStyle, ...props }: InputProps) {
  return (
    <TextInput
      placeholderTextColor="#9897A2"
      selectionColor={colors.ink}
      {...props}
      style={[styles.input, containerStyle, style]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 56,
    paddingHorizontal: 18,
    borderRadius: radii.input,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.ink,
    fontFamily: 'JakartaMedium',
    fontSize: 16,
  },
});
