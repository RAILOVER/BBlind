import React from 'react';
import { View } from 'react-native';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { theme } from '@/theme';

interface BBlindLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  iconOnly?: boolean;
}

const SIZES = {
  sm: { width: 112, height: 48 },
  md: { width: 176, height: 76 },
  lg: { width: 240, height: 104 },
};

/**
 * Logo BBlind :
 * Grand "B" à gauche, "lind" en petit en haut à droite,
 * au-dessus d'un "b" couché formant des lunettes de soleil.
 */
export function BBlindLogo({
  variant = 'dark',
  size = 'md',
  iconOnly = false,
}: BBlindLogoProps) {
  const fg = variant === 'dark' ? theme.colors.ink : theme.colors.paper;
  const bg = variant === 'dark' ? theme.colors.paper : theme.colors.ink;
  const dims = iconOnly
    ? { width: SIZES[size].height, height: SIZES[size].height }
    : SIZES[size];

  if (iconOnly) {
    return (
      <View style={{ width: dims.width, height: dims.height }}>
        <Svg width={dims.width} height={dims.height} viewBox="0 0 120 120">
          <Rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="24"
            fill={fg}
          />
          {/* Big B */}
          <Path
            d="M24 22 H54 C67 22 74 29 74 40 C74 48 69 53 62 56 C71 58 77 65 77 75 C77 88 68 96 53 96 H24 Z M41 36 V50 H52 C57 50 60 47 60 43 C60 39 57 36 52 36 Z M41 63 V82 H53 C59 82 62 79 62 72.5 C62 66 59 63 53 63 Z"
            fill={bg}
          />
          {/* Lying 'b' sunglasses badge */}
          <G transform="translate(56, 62)">
            <Line
              x1="0"
              y1="6"
              x2="46"
              y2="6"
              stroke={bg}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <Path
              d="M6 6 H22 C22 18 18 24 14 24 C10 24 6 18 6 6 Z"
              fill={bg}
            />
            <Path
              d="M28 6 H44 C44 18 40 24 36 24 C32 24 28 18 28 6 Z"
              fill={bg}
            />
            <Line x1="10" y1="11" x2="14" y2="17" stroke={fg} strokeWidth="2.2" strokeLinecap="round" />
            <Line x1="32" y1="11" x2="36" y2="17" stroke={fg} strokeWidth="2.2" strokeLinecap="round" />
          </G>
        </Svg>
      </View>
    );
  }

  return (
    <View style={{ width: dims.width, height: dims.height }}>
      <Svg width={dims.width} height={dims.height} viewBox="0 0 240 104">
        {/* Grand "B" style gravure encre */}
        <Path
          d="M12 10 H58 C76 10 86 19 86 34 C86 44 80 51 70 54 C82 57 90 66 90 79 C90 95 78 100 58 100 H12 Z M34 26 V46 H54 C61 46 65 42 65 36 C65 30 61 26 54 26 Z M34 62 V84 H56 C64 84 68 80 68 73 C68 66 64 62 56 62 Z"
          fill={fg}
        />

        {/* "lind" en petit en haut à droite */}
        <SvgText
          x="100"
          y="46"
          fill={fg}
          fontSize="40"
          fontWeight="900"
          letterSpacing="1.5"
          fontFamily="System"
        >
          lind
        </SvgText>

        {/* "b" couché formant des lunettes de soleil sous "lind" */}
        <G transform="translate(96, 56)">
          {/* Barre horizontale (hampe du "b" couché + monture des lunettes) */}
          <Path
            d="M4 10 H126 C130 10 132 13 132 16 C132 19 130 20 126 20 H116"
            stroke={fg}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          {/* Verre gauche (panse du "b" couché) */}
          <Path
            d="M18 11 H62 C62 32 52 42 40 42 C28 42 18 32 18 11 Z"
            fill={fg}
          />
          {/* Pont nasal */}
          <Path
            d="M60 15 Q70 8 80 15"
            stroke={fg}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Verre droit (double lentille lunettes) */}
          <Path
            d="M78 11 H122 C122 32 112 42 100 42 C88 42 78 32 78 11 Z"
            fill={fg}
          />
          {/* Reflets blancs d'encre sur les lunettes */}
          <Line
            x1="28"
            y1="19"
            x2="37"
            y2="31"
            stroke={bg}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Line
            x1="39"
            y1="18"
            x2="44"
            y2="25"
            stroke={bg}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <Line
            x1="88"
            y1="19"
            x2="97"
            y2="31"
            stroke={bg}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <Line
            x1="99"
            y1="18"
            x2="104"
            y2="25"
            stroke={bg}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </G>
      </Svg>
    </View>
  );
}
