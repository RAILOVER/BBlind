import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import type { AvatarSpec } from './types';

interface AvatarThumbProps {
  spec: AvatarSpec;
  size: number;
  style?: StyleProp<ViewStyle>;
}

const skinColors: Record<AvatarSpec['skin'], string> = {
  porcelain: '#F4D8CF',
  light: '#E8B99B',
  warm: '#D8946F',
  tan: '#B87759',
  brown: '#85533D',
  deep: '#563629',
};

const hairColors: Record<AvatarSpec['hairColor'], string> = {
  black: '#28252B',
  dark_brown: '#42302B',
  brown: '#684537',
  ginger: '#B95F3D',
  blonde: '#D4AE68',
  pink: '#D975A6',
  lilac: '#8C6CB8',
  blue: '#4775AE',
};

const clothingColors: Record<AvatarSpec['topColor'], string> = {
  white: '#FFFDFB',
  cream: '#F4E9D3',
  black: '#28252B',
  navy: '#344B69',
  sage: '#8BA78B',
  sky: '#75A9D1',
  coral: '#E77673',
  magenta: '#D94D91',
  lilac: '#8C6CB8',
  mustard: '#D0A343',
};

export function AvatarThumb({ spec, size, style }: AvatarThumbProps) {
  const skin = skinColors[spec.skin];
  const hair = hairColors[spec.hairColor];
  const clothing = clothingColors[spec.topColor];
  const longHair = ['long', 'wavy_long', 'ponytail', 'pigtails'].includes(spec.hairStyle);
  const bob = spec.hairStyle === 'bob';
  const hasSideHair = longHair || bob || spec.hairStyle === 'curls' || spec.hairStyle === 'bun';

  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: size / 2 }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Avatar">
        <Circle cx="50" cy="50" r="50" fill="#F5F2F7" />
        <Path d="M10 105c2-22 17-34 40-34s38 12 40 34" fill={clothing} />
        <Path d="M42 69h16v12c-5 5-11 5-16 0z" fill={skin} />
        {hasSideHair ? (
          <Path
            d={
              longHair
                ? 'M20 47c0-22 11-35 30-35s30 14 30 36v47H67V53H33v42H20z'
                : bob
                  ? 'M20 46c0-22 11-34 30-34s30 13 30 34v23c-8 9-18 12-30 12S28 78 20 69z'
                  : 'M22 45c0-21 10-33 28-33s28 12 28 33v22H22z'
            }
            fill={hair}
          />
        ) : null}
        {spec.hairStyle === 'ponytail' ? (
          <Path d="M72 27c17 8 17 24 8 36l-8-3c5-13 1-19-7-24z" fill={hair} />
        ) : null}
        {spec.hairStyle === 'pigtails' ? (
          <>
            <Circle cx="19" cy="37" r="10" fill={hair} />
            <Circle cx="81" cy="37" r="10" fill={hair} />
          </>
        ) : null}
        {spec.hairStyle === 'bun' ? <Circle cx="60" cy="14" r="11" fill={hair} /> : null}
        <Ellipse cx="50" cy="45" rx="27" ry="31" fill={skin} />
        {spec.hairStyle === 'curls' ? (
          <>
            <Circle cx="28" cy="24" r="8" fill={hair} />
            <Circle cx="39" cy="16" r="8" fill={hair} />
            <Circle cx="51" cy="14" r="8" fill={hair} />
            <Circle cx="63" cy="17" r="8" fill={hair} />
            <Circle cx="73" cy="27" r="8" fill={hair} />
            <Circle cx="24" cy="36" r="7" fill={hair} />
            <Circle cx="76" cy="36" r="7" fill={hair} />
          </>
        ) : (
          <Path
            d={
              spec.hairStyle === 'spiky'
                ? 'M23 40l2-22 10 13 7-20 9 18 10-18 3 22 12-9-2 22c-9-8-16-10-24-10-10 0-18 4-27 9z'
                : spec.hairStyle === 'buzz'
                  ? 'M24 41c1-19 10-29 26-29s25 10 26 29c-9-6-17-8-26-8s-17 2-26 8z'
                  : 'M23 42c-1-20 10-31 27-31s28 12 27 32c-8-9-15-11-23-11-11 0-19 4-31 10z'
            }
            fill={hair}
          />
        )}
        {spec.hairStyle === 'long' || spec.hairStyle === 'wavy_long' ? (
          <Path d="M23 48c0 13 4 25 9 32l5-2-3-28zM77 48c0 13-4 25-9 32l-5-2 3-28z" fill={hair} />
        ) : null}
        {spec.hairStyle === 'bob' ? (
          <Path d="M21 47c1 12 5 19 11 24l3-6-2-18zM79 47c-1 12-5 19-11 24l-3-6 2-18z" fill={hair} />
        ) : null}
        <Ellipse cx="39" cy="47" rx="4.2" ry={spec.eyes === 'sleepy' ? 2.4 : 5.1} fill="#26222A" />
        <Ellipse cx="61" cy="47" rx="4.2" ry={spec.eyes === 'sleepy' ? 2.4 : 5.1} fill="#26222A" />
        <Circle cx="37.5" cy="45" r="1.5" fill="#FFFFFF" />
        <Circle cx="59.5" cy="45" r="1.5" fill="#FFFFFF" />
        {spec.eyes === 'sparkle' ? (
          <>
            <Circle cx="41" cy="49" r="1.1" fill="#FFFFFF" />
            <Circle cx="63" cy="49" r="1.1" fill="#FFFFFF" />
          </>
        ) : null}
        {spec.eyes === 'lashes' ? (
          <>
            <Path d="M43 45l3-4M57 45l-3-4" stroke="#26222A" strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : null}
        <Ellipse cx="31.5" cy="58" rx="5.7" ry="2.8" fill="#F18792" opacity="0.5" />
        <Ellipse cx="68.5" cy="58" rx="5.7" ry="2.8" fill="#F18792" opacity="0.5" />
        <Path d="M45 61q5 5 10 0" fill="none" stroke="#854B4A" strokeWidth="1.8" strokeLinecap="round" />
        {spec.glasses === 'round' ? (
          <>
            <Circle cx="39" cy="47" r="8" fill="none" stroke="#352D32" strokeWidth="2" />
            <Circle cx="61" cy="47" r="8" fill="none" stroke="#352D32" strokeWidth="2" />
            <Path d="M47 47h6" stroke="#352D32" strokeWidth="2" />
          </>
        ) : null}
        {spec.glasses === 'square' ? (
          <>
            <Rect x="30" y="39" width="18" height="16" rx="4" fill="none" stroke="#352D32" strokeWidth="2" />
            <Rect x="52" y="39" width="18" height="16" rx="4" fill="none" stroke="#352D32" strokeWidth="2" />
            <Path d="M48 46h4" stroke="#352D32" strokeWidth="2" />
          </>
        ) : null}
        {spec.glasses === 'sunglasses' ? (
          <>
            <Rect x="30" y="40" width="18" height="14" rx="5" fill="#3B3440" />
            <Rect x="52" y="40" width="18" height="14" rx="5" fill="#3B3440" />
            <Path d="M48 46h4" stroke="#352D32" strokeWidth="2" />
          </>
        ) : null}
        {spec.hat === 'bucket' ? (
          <>
            <Path d="M27 31c1-17 10-25 23-25s22 8 23 25H27z" fill={clothing} />
            <Path d="M22 29h56l-4 8H26z" fill={clothing} stroke="#D7C9B5" strokeWidth="1" />
          </>
        ) : null}
        {spec.hat === 'beanie' ? (
          <>
            <Path d="M24 32c1-17 10-25 26-25s25 8 26 25H24z" fill={clothing} />
            <Path d="M24 29h52v7H24z" fill="#E5D6C3" />
            <Circle cx="50" cy="7" r="4" fill="#E5D6C3" />
          </>
        ) : null}
        {spec.hat === 'cap_front' || spec.hat === 'cap_back' ? (
          <>
            <Path d="M24 31c2-16 12-24 26-24s24 8 26 24H24z" fill={clothing} />
            <Path
              d={spec.hat === 'cap_front' ? 'M49 29q21-2 31 6-14 4-31 1z' : 'M51 29q-21-2-31 6 14 4 31 1z'}
              fill={clothing}
              stroke="#D7C9B5"
              strokeWidth="1"
            />
          </>
        ) : null}
        {spec.hat === 'beret' ? (
          <>
            <Ellipse cx="51" cy="17" rx="28" ry="9" fill={clothing} transform="rotate(-8 51 17)" />
            <Circle cx="64" cy="11" r="3" fill="#E5D6C3" />
          </>
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: '#F5F2F7',
  },
});
