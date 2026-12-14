import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { COZY_HAIR_PALETTE, COZY_SKIN_PALETTE } from './manifest';
import type { AvatarSpec } from './types';

interface AvatarThumbProps {
  spec: AvatarSpec;
  size: number;
  style?: StyleProp<ViewStyle>;
}

const clothing = '#F2F0EE';

export function AvatarThumb({ spec, size, style }: AvatarThumbProps) {
  const skin = COZY_SKIN_PALETTE[spec.skin];
  const hair = COZY_HAIR_PALETTE[spec.hairColor];

  return (
    <View style={[styles.frame, { width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d="M13 100c2-23 15-34 37-34s35 11 37 34z" fill={clothing} />
        <Rect x="43" y="59" width="14" height="16" rx="5" fill={skin} />
        <Path d="M17 47c0-27 12-40 33-40s33 14 33 40v18H17z" fill={hair} />
        <Ellipse cx="50" cy="43" rx="26" ry="30" fill={skin} />
        <Path
          d={
            spec.hairStyle === 'bob'
              ? 'M24 42c0-21 10-32 26-32s27 12 26 33c-8-7-14-10-24-10-11 0-19 4-28 9zm1 5c-1 13 2 20 8 25l5-4-2-19zm50 0c1 13-2 20-8 25l-5-4 2-19z'
              : 'M23 42c0-22 11-32 27-32s27 12 27 33c-8-8-17-12-28-12-9 0-17 4-26 11zm1 5c-1 12 2 19 7 24l5-4-2-18z'
          }
          fill={hair}
        />
        <Ellipse cx="40" cy="45" rx="2.4" ry="4" fill="#28252B" />
        <Ellipse cx="60" cy="45" rx="2.4" ry="4" fill="#28252B" />
        {spec.eyes === 'starry' ? (
          <>
            <Path d="m40 42 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#FFFFFF" />
            <Path d="m60 42 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#FFFFFF" />
          </>
        ) : null}
        <Ellipse cx="33" cy="55" rx="4" ry="2.1" fill="#F29A9A" opacity={0.55} />
        <Ellipse cx="67" cy="55" rx="4" ry="2.1" fill="#F29A9A" opacity={0.55} />
        <Path d="M46 58q4 3 8 0" fill="none" stroke="#854B4A" strokeWidth="1.5" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export function AvatarPlaceholder({ size, style }: Omit<AvatarThumbProps, 'spec'>) {
  return (
    <View style={[styles.placeholder, { width: size, height: size }, style]}>
      <Svg width={size * 0.62} height={size * 0.72} viewBox="0 0 64 76">
        <Circle cx="32" cy="23" r="16" fill="#B8BAC2" />
        <Path d="M5 76c1-20 10-31 27-31s26 11 27 31z" fill="#B8BAC2" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#F5F2F7',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#EFEDF1',
  },
});
