import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { AvatarSpec, DEFAULT_AVATAR } from './types';

interface AvatarThumbProps {
  spec: AvatarSpec;
  size: number;
  style?: StyleProp<ViewStyle>;
}

const skin: Record<AvatarSpec['skin'], string> = {
  porcelain: '#F6D9CF',
  peach: '#EEB99E',
  tan: '#C98762',
  bronze: '#9A5B41',
  deep: '#60392F',
};

const hair: Record<AvatarSpec['hairColor'], string> = {
  black: '#25232B',
  brown: '#674539',
  blonde: '#E7BD68',
  ginger: '#C86443',
  pink: '#E276A3',
  blue: '#5683D5',
};

const top: Record<AvatarSpec['topColor'], string> = {
  ink: '#28263B',
  coral: '#F06B68',
  magenta: '#D73B83',
  cream: '#F1E4D1',
  sky: '#67B6DF',
  mint: '#64C7A9',
};

export function AvatarThumb({ spec, size, style }: AvatarThumbProps) {
  const avatar = { ...DEFAULT_AVATAR, ...spec };
  const hairColor = hair[avatar.hairColor];
  const skinColor = skin[avatar.skin];
  const clothing = top[avatar.topColor];

  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: size / 2 }, style]}>
      <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Avatar">
        <Circle cx="50" cy="50" r="50" fill="#F5F2F7" />
        <Path d="M10 105c2-22 17-34 40-34s38 12 40 34" fill={clothing} />
        {avatar.top === 'varsity' ? (
          <>
            <Path d="M30 76l20 8 20-8-5 9H35z" fill="#F4EDF0" />
            <Path d="M49 78v22h3V78z" fill="#4D3658" />
            <Circle cx="39" cy="86" r="5" fill="#4D3658" />
          </>
        ) : null}
        <Rect x="44" y="61" width="12" height="17" rx="6" fill={skinColor} />
        {avatar.hair === 'long' || avatar.hair === 'bob' ? (
          <Path
            d={avatar.hair === 'long' ? 'M22 47c0-20 9-32 28-32s28 13 28 34v31H64V53H36v27H22z' : 'M22 45c0-20 10-31 28-31s28 12 28 31v15c-9 8-18 11-28 11S31 68 22 60z'}
            fill={hairColor}
          />
        ) : null}
        <Ellipse cx="50" cy="43" rx="27" ry="30" fill={skinColor} />
        {avatar.hair === 'curls' ? (
          <>
            <Circle cx="29" cy="25" r="9" fill={hairColor} />
            <Circle cx="41" cy="17" r="9" fill={hairColor} />
            <Circle cx="54" cy="16" r="9" fill={hairColor} />
            <Circle cx="67" cy="23" r="9" fill={hairColor} />
            <Circle cx="26" cy="35" r="8" fill={hairColor} />
            <Circle cx="74" cy="35" r="8" fill={hairColor} />
          </>
        ) : avatar.hair === 'bun' ? (
          <>
            <Path d="M23 43c0-20 10-30 27-30s27 10 27 30v3H23z" fill={hairColor} />
            <Circle cx="61" cy="12" r="10" fill={hairColor} />
          </>
        ) : avatar.hair !== 'long' && avatar.hair !== 'bob' ? (
          <Path d="M23 42c-1-20 9-31 27-31s28 12 27 31c-8-8-15-10-23-10-10 0-18 4-31 10z" fill={hairColor} />
        ) : (
          <Path d="M23 42c-1-20 9-31 27-31s28 12 27 31c-7-8-15-10-23-10-10 0-18 4-31 10z" fill={hairColor} />
        )}
        {avatar.hair === 'crop' ? (
          <>
            <Circle cx="34" cy="22" r="7" fill={hairColor} />
            <Circle cx="47" cy="17" r="7" fill={hairColor} />
            <Circle cx="60" cy="20" r="7" fill={hairColor} />
          </>
        ) : null}
        {avatar.hair === 'buzz' ? <Path d="M24 39c1-17 10-26 26-26s25 9 26 26c-10-6-17-7-26-7s-16 1-26 7z" fill={hairColor} /> : null}
        <Ellipse cx="40" cy="45" rx="2.2" ry="2.8" fill="#342D35" />
        <Ellipse cx="60" cy="45" rx="2.2" ry="2.8" fill="#342D35" />
        <Path d="M44 58q6 5 12 0" fill="none" stroke="#854B4A" strokeWidth="2" strokeLinecap="round" />
        {avatar.eyewear === 'round' ? (
          <>
            <Circle cx="40" cy="45" r="8" fill="none" stroke="#34313B" strokeWidth="2" />
            <Circle cx="60" cy="45" r="8" fill="none" stroke="#34313B" strokeWidth="2" />
            <Path d="M48 45h4" stroke="#34313B" strokeWidth="2" />
          </>
        ) : null}
        {avatar.eyewear === 'shades' ? (
          <>
            <Rect x="31" y="39" width="18" height="13" rx="5" fill="#34313B" />
            <Rect x="51" y="39" width="18" height="13" rx="5" fill="#34313B" />
            <Path d="M49 44h3" stroke="#34313B" strokeWidth="2" />
          </>
        ) : null}
        {avatar.eyewear === 'visor' ? (
          <Path d="M25 40q25 10 50 0l-4 8q-21 8-42 0z" fill="#8CC7E7" stroke="#443C51" strokeWidth="2" />
        ) : null}
        {avatar.eyewear === 'heart' ? (
          <>
            <Path d="M40 50l-8-7c-4-5 2-10 8-4 6-6 12-1 8 4z" fill="#FFB3C7" stroke="#E94C76" strokeWidth="2" />
            <Path d="M60 50l-8-7c-4-5 2-10 8-4 6-6 12-1 8 4z" fill="#FFB3C7" stroke="#E94C76" strokeWidth="2" />
            <Path d="M48 44h4" stroke="#E94C76" strokeWidth="2" />
          </>
        ) : null}
        {avatar.headwear === 'beanie' ? (
          <>
            <Path d="M23 31c1-17 11-25 27-25s26 8 27 25z" fill="#40374D" />
            <Path d="M24 30h52v7H24z" fill={clothing} />
          </>
        ) : null}
        {avatar.headwear === 'cap' ? (
          <>
            <Path d="M24 30c2-15 12-23 26-23s24 8 26 23z" fill="#ED786E" />
            <Path d="M48 29q21-2 31 6-14 4-31 1z" fill="#ED786E" />
          </>
        ) : null}
        {avatar.headwear === 'headphones' ? (
          <>
            <Path d="M24 41V31a26 26 0 0 1 52 0v10" fill="none" stroke="#4D465D" strokeWidth="6" />
            <Rect x="19" y="35" width="10" height="18" rx="4" fill="#4D465D" />
            <Rect x="71" y="35" width="10" height="18" rx="4" fill="#4D465D" />
          </>
        ) : null}
        {avatar.headwear === 'halo' ? (
          <Ellipse cx="50" cy="10" rx="18" ry="6" fill="none" stroke="#F4C973" strokeWidth="3" />
        ) : null}
        {avatar.headwear === 'crown' ? (
          <Path d="M28 27l4-15 12 9 6-15 7 15 12-9 4 15z" fill="#F2C75C" stroke="#D69D31" strokeWidth="2" />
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
