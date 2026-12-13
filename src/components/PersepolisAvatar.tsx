import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import { AvatarConfig, AvatarReaction } from '@/types';
import { theme } from '@/theme';

interface PersepolisAvatarProps {
  config: AvatarConfig;
  size?: number;
  reaction?: AvatarReaction;
  animated?: boolean;
  showFrame?: boolean;
  label?: string;
}

const REACTION_BADGES: Record<Exclude<AvatarReaction, 'idle'>, string> = {
  laugh: 'HAHA!',
  love: '♥',
  shock: '?!',
  cool: 'COOL',
  wave: 'HEY!',
};

export function PersepolisAvatar({
  config,
  size = 140,
  reaction = 'idle',
  animated = true,
  showFrame = true,
  label,
}: PersepolisAvatarProps) {
  const bob = useRef(new Animated.Value(0)).current;
  const reactScale = useRef(new Animated.Value(1)).current;
  const reactTilt = useRef(new Animated.Value(0)).current;

  // Idle breathing / floating animation
  useEffect(() => {
    if (!animated) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: -4,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animated, bob]);

  // Reaction burst animation
  useEffect(() => {
    if (reaction === 'idle') return;
    Animated.sequence([
      Animated.parallel([
        Animated.spring(reactScale, {
          toValue: 1.09,
          friction: 4,
          useNativeDriver: true,
        }),
        Animated.timing(reactTilt, {
          toValue: reaction === 'laugh' || reaction === 'wave' ? 1 : -1,
          duration: 160,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(reactScale, {
          toValue: 1,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.timing(reactTilt, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [reaction, reactScale, reactTilt]);

  const ink = config.background === 'noir_eclipse' ? '#F6F3EC' : '#0A0A0A';
  const paper = config.background === 'noir_eclipse' ? '#0A0A0A' : '#F6F3EC';
  const skinFill = '#F6F3EC';
  const strokeInk = '#0A0A0A';

  const rotate = reactTilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-6deg', '0deg', '6deg'],
  });

  return (
    <View style={[styles.wrap, { width: size }]}>
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: size * 0.16,
            borderWidth: showFrame ? 2.5 : 0,
          },
          showFrame && theme.shadow.ink,
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <ClipPath id="avatarClip">
              <Rect x="0" y="0" width="200" height="200" rx="28" />
            </ClipPath>
          </Defs>

          <G clipPath="url(#avatarClip)">
            {/* BACKGROUND */}
            <Rect x="0" y="0" width="200" height="200" fill={paper} />
            {config.background === 'halftone' && (
              <G opacity={0.18}>
                {[20, 45, 70, 95, 120, 145, 170].map((y) =>
                  [20, 50, 80, 110, 140, 170].map((x) => (
                    <Circle key={`${x}-${y}`} cx={x} cy={y} r={3.2} fill={ink} />
                  ))
                )}
              </G>
            )}
            {config.background === 'stripes' && (
              <G opacity={0.14}>
                {[-40, -10, 20, 50, 80, 110, 140, 170, 200].map((x) => (
                  <Line
                    key={x}
                    x1={x}
                    y1={0}
                    x2={x - 60}
                    y2={200}
                    stroke={ink}
                    strokeWidth={8}
                  />
                ))}
              </G>
            )}
            {config.background === 'starburst' && (
              <G opacity={0.14}>
                {[0, 30, 60, 90, 120, 150].map((deg) => (
                  <Line
                    key={deg}
                    x1="100"
                    y1="100"
                    x2={100 + Math.cos((deg * Math.PI) / 180) * 140}
                    y2={100 + Math.sin((deg * Math.PI) / 180) * 140}
                    stroke={ink}
                    strokeWidth="6"
                  />
                ))}
              </G>
            )}
            {config.background === 'ink_moon' && (
              <G>
                <Rect x="0" y="0" width="200" height="200" fill="#141414" />
                <Circle cx="152" cy="46" r="24" fill="#F6F3EC" />
                <Circle cx="162" cy="40" r="20" fill="#141414" />
                <Circle cx="36" cy="40" r="2.5" fill="#F6F3EC" />
                <Circle cx="62" cy="24" r="2" fill="#F6F3EC" />
                <Circle cx="172" cy="88" r="2" fill="#F6F3EC" />
              </G>
            )}
            {config.background === 'noir_eclipse' && (
              <G>
                <Circle cx="100" cy="94" r="72" fill="none" stroke="#F6F3EC" strokeWidth="3" strokeDasharray="6 6" />
                <Circle cx="100" cy="94" r="58" fill="#1C1B19" />
              </G>
            )}

            {/* BACK HAIR LAYER (for long wavy / ponytail / curls) */}
            {config.hair === 'long_wavy' && (
              <Path
                d="M44 82 C36 120 34 156 46 184 H154 C166 156 164 120 156 82 C152 44 132 30 100 30 C68 30 48 44 44 82 Z"
                fill={strokeInk}
              />
            )}
            {config.hair === 'ponytail' && (
              <Path
                d="M142 54 C168 50 184 74 178 112 C174 128 164 134 156 124 C162 104 156 84 140 76 Z"
                fill={strokeInk}
              />
            )}
            {config.hair === 'curls' && (
              <G fill={strokeInk}>
                <Circle cx="50" cy="86" r="20" />
                <Circle cx="150" cy="86" r="20" />
                <Circle cx="52" cy="116" r="18" />
                <Circle cx="148" cy="116" r="18" />
                <Circle cx="64" cy="56" r="20" />
                <Circle cx="136" cy="56" r="20" />
                <Circle cx="100" cy="44" r="24" />
              </G>
            )}
          </G>
        </Svg>

        {/* ANIMATED CHARACTER FOREGROUND */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateY: bob }, { scale: reactScale }, { rotate }],
            },
          ]}
        >
          <Svg width={size} height={size} viewBox="0 0 200 200">
            {/* OUTFIT / SHOULDERS */}
            <G>
              {config.outfit === 'turtleneck' && (
                <G>
                  <Path
                    d="M36 202 C40 158 66 146 100 146 C134 146 160 158 164 202 Z"
                    fill={strokeInk}
                  />
                  <Rect x="82" y="136" width="36" height="22" rx="6" fill={strokeInk} />
                  <Line x1="88" y1="146" x2="112" y2="146" stroke={skinFill} strokeWidth="2" />
                </G>
              )}
              {config.outfit === 'hoodie' && (
                <G>
                  <Path
                    d="M32 202 C38 156 64 146 100 146 C136 146 162 156 168 202 Z"
                    fill={skinFill}
                    stroke={strokeInk}
                    strokeWidth="5"
                  />
                  <Path
                    d="M72 150 Q100 172 128 150"
                    fill="none"
                    stroke={strokeInk}
                    strokeWidth="4.5"
                  />
                  <Line x1="88" y1="162" x2="88" y2="184" stroke={strokeInk} strokeWidth="3.5" strokeLinecap="round" />
                  <Line x1="112" y1="162" x2="112" y2="184" stroke={strokeInk} strokeWidth="3.5" strokeLinecap="round" />
                </G>
              )}
              {config.outfit === 'jacket' && (
                <G>
                  <Path
                    d="M30 202 C36 154 64 146 100 146 C136 146 164 154 170 202 Z"
                    fill={strokeInk}
                  />
                  <Polygon points="100,148 80,192 100,202 120,192" fill={skinFill} />
                  <Path d="M74 150 L92 178 L78 182 Z" fill={skinFill} />
                  <Path d="M126 150 L108 178 L122 182 Z" fill={skinFill} />
                </G>
              )}
              {config.outfit === 'striped' && (
                <G>
                  <Path
                    d="M36 202 C40 158 66 146 100 146 C134 146 160 158 164 202 Z"
                    fill={skinFill}
                    stroke={strokeInk}
                    strokeWidth="5"
                  />
                  <Line x1="56" y1="164" x2="144" y2="164" stroke={strokeInk} strokeWidth="6" />
                  <Line x1="46" y1="180" x2="154" y2="180" stroke={strokeInk} strokeWidth="6" />
                  <Line x1="40" y1="195" x2="160" y2="195" stroke={strokeInk} strokeWidth="6" />
                </G>
              )}
              {config.outfit === 'trench_silver' && (
                <G>
                  <Path
                    d="M28 202 C34 152 62 144 100 144 C138 144 166 152 172 202 Z"
                    fill="#3B3A36"
                    stroke={strokeInk}
                    strokeWidth="5"
                  />
                  <Path d="M68 144 L96 172 L78 186 L58 158 Z" fill={skinFill} stroke={strokeInk} strokeWidth="3.5" />
                  <Path d="M132 144 L104 172 L122 186 L142 158 Z" fill={skinFill} stroke={strokeInk} strokeWidth="3.5" />
                  <Circle cx="86" cy="184" r="3.5" fill={skinFill} />
                  <Circle cx="114" cy="184" r="3.5" fill={skinFill} />
                </G>
              )}
              {config.outfit === 'cape_gold' && (
                <G>
                  <Path
                    d="M22 202 C28 148 60 140 100 140 C140 140 172 148 178 202 Z"
                    fill={strokeInk}
                  />
                  <Path
                    d="M72 144 Q100 166 128 144"
                    fill="none"
                    stroke={skinFill}
                    strokeWidth="4"
                  />
                  <Circle cx="100" cy="156" r="6" fill={skinFill} stroke={strokeInk} strokeWidth="2.5" />
                </G>
              )}
            </G>

            {/* NECK */}
            <Rect
              x="88"
              y="130"
              width="24"
              height="22"
              rx="8"
              fill={skinFill}
              stroke={strokeInk}
              strokeWidth="4"
            />

            {/* EARS */}
            <Circle cx="52" cy="96" r="10" fill={skinFill} stroke={strokeInk} strokeWidth="4" />
            <Circle cx="148" cy="96" r="10" fill={skinFill} stroke={strokeInk} strokeWidth="4" />

            {/* FACE SHAPE (big expressive Focus-Plane-inspired chibi head, Persepolis ink outline) */}
            {config.face === 'round' && (
              <Ellipse
                cx="100"
                cy="94"
                rx="48"
                ry="45"
                fill={skinFill}
                stroke={strokeInk}
                strokeWidth="4.5"
              />
            )}
            {config.face === 'oval' && (
              <Ellipse
                cx="100"
                cy="94"
                rx="43"
                ry="48"
                fill={skinFill}
                stroke={strokeInk}
                strokeWidth="4.5"
              />
            )}
            {config.face === 'square' && (
              <Rect
                x="54"
                y="48"
                width="92"
                height="90"
                rx="26"
                fill={skinFill}
                stroke={strokeInk}
                strokeWidth="4.5"
              />
            )}
            {config.face === 'pointed' && (
              <Path
                d="M54 88 C54 56 74 46 100 46 C126 46 146 56 146 88 C146 116 122 138 100 142 C78 138 54 116 54 88 Z"
                fill={skinFill}
                stroke={strokeInk}
                strokeWidth="4.5"
              />
            )}

            {/* INK BLUSH STROKES */}
            <Line x1="66" y1="108" x2="72" y2="104" stroke={strokeInk} strokeWidth="2.2" strokeLinecap="round" opacity={0.45} />
            <Line x1="72" y1="109" x2="78" y2="105" stroke={strokeInk} strokeWidth="2.2" strokeLinecap="round" opacity={0.45} />
            <Line x1="122" y1="105" x2="128" y2="109" stroke={strokeInk} strokeWidth="2.2" strokeLinecap="round" opacity={0.45} />
            <Line x1="128" y1="104" x2="134" y2="108" stroke={strokeInk} strokeWidth="2.2" strokeLinecap="round" opacity={0.45} />

            {/* EYES */}
            <G>
              {config.eyes === 'classic' && (
                <G>
                  <Circle cx="81" cy="94" r="6.5" fill={strokeInk} />
                  <Circle cx="79" cy="91.5" r="2.2" fill={skinFill} />
                  <Circle cx="119" cy="94" r="6.5" fill={strokeInk} />
                  <Circle cx="117" cy="91.5" r="2.2" fill={skinFill} />
                  <Path d="M72 82 Q81 78 90 82" stroke={strokeInk} strokeWidth="3.2" fill="none" strokeLinecap="round" />
                  <Path d="M110 82 Q119 78 128 82" stroke={strokeInk} strokeWidth="3.2" fill="none" strokeLinecap="round" />
                </G>
              )}
              {config.eyes === 'happy' && (
                <G>
                  <Path d="M72 96 Q81 84 90 96" stroke={strokeInk} strokeWidth="4.5" fill="none" strokeLinecap="round" />
                  <Path d="M110 96 Q119 84 128 96" stroke={strokeInk} strokeWidth="4.5" fill="none" strokeLinecap="round" />
                </G>
              )}
              {config.eyes === 'wink' && (
                <G>
                  <Circle cx="81" cy="94" r="6.5" fill={strokeInk} />
                  <Circle cx="79" cy="91.5" r="2.2" fill={skinFill} />
                  <Path d="M110 95 Q119 86 128 95" stroke={strokeInk} strokeWidth="4.5" fill="none" strokeLinecap="round" />
                </G>
              )}
              {config.eyes === 'intense' && (
                <G>
                  <Path d="M71 84 L91 88" stroke={strokeInk} strokeWidth="4" strokeLinecap="round" />
                  <Path d="M129 84 L109 88" stroke={strokeInk} strokeWidth="4" strokeLinecap="round" />
                  <Ellipse cx="81" cy="95" rx="7" ry="5" fill={strokeInk} />
                  <Ellipse cx="119" cy="95" rx="7" ry="5" fill={strokeInk} />
                  <Circle cx="80" cy="94" r="2" fill={skinFill} />
                  <Circle cx="118" cy="94" r="2" fill={skinFill} />
                </G>
              )}
              {config.eyes === 'sleepy' && (
                <G>
                  <Line x1="72" y1="92" x2="90" y2="92" stroke={strokeInk} strokeWidth="4" strokeLinecap="round" />
                  <Path d="M74 92 A7 7 0 0 0 88 92 Z" fill={strokeInk} />
                  <Line x1="110" y1="92" x2="128" y2="92" stroke={strokeInk} strokeWidth="4" strokeLinecap="round" />
                  <Path d="M112 92 A7 7 0 0 0 126 92 Z" fill={strokeInk} />
                </G>
              )}
            </G>

            {/* SMALL INK NOSE */}
            <Path d="M100 98 L97 105 L102 106" stroke={strokeInk} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />

            {/* MOUTH */}
            <G>
              {config.mouth === 'smile' && (
                <Path d="M86 115 Q100 127 114 115" stroke={strokeInk} strokeWidth="4" fill="none" strokeLinecap="round" />
              )}
              {config.mouth === 'smirk' && (
                <Path d="M88 118 Q104 122 116 112" stroke={strokeInk} strokeWidth="4" fill="none" strokeLinecap="round" />
              )}
              {config.mouth === 'grin' && (
                <G>
                  <Path d="M82 113 Q100 132 118 113 Z" fill={strokeInk} />
                  <Path d="M87 115 L93 121 L99 115 L105 121 L111 115" stroke={skinFill} strokeWidth="2.6" fill="none" strokeLinejoin="round" />
                </G>
              )}
              {config.mouth === 'cat' && (
                <Path d="M86 116 Q93 123 100 116 Q107 123 114 116" stroke={strokeInk} strokeWidth="3.8" fill="none" strokeLinecap="round" />
              )}
              {config.mouth === 'neutral' && (
                <Line x1="89" y1="118" x2="111" y2="118" stroke={strokeInk} strokeWidth="4" strokeLinecap="round" />
              )}
            </G>

            {/* FRONT HAIR */}
            <G>
              {config.hair === 'bob' && (
                <Path
                  d="M46 98 C44 56 66 36 100 36 C134 36 156 56 154 98 C154 114 146 122 140 118 C142 96 140 76 132 68 C118 76 82 76 68 68 C60 76 58 96 60 118 C54 122 46 114 46 98 Z"
                  fill={strokeInk}
                />
              )}
              {config.hair === 'spiky' && (
                <Path
                  d="M50 86 C48 58 64 42 74 36 L82 48 L96 26 L106 46 L124 30 L128 50 L146 44 C152 60 152 74 150 86 C140 68 122 62 100 64 C78 62 60 68 50 86 Z"
                  fill={strokeInk}
                />
              )}
              {config.hair === 'long_wavy' && (
                <Path
                  d="M50 84 C52 46 72 34 100 34 C128 34 148 46 150 84 C138 68 118 64 100 66 C82 64 62 68 50 84 Z"
                  fill={strokeInk}
                />
              )}
              {config.hair === 'bangs' && (
                <Path
                  d="M48 92 C48 48 70 36 100 36 C130 36 152 48 152 92 L144 76 H56 Z"
                  fill={strokeInk}
                />
              )}
              {config.hair === 'ponytail' && (
                <Path
                  d="M50 86 C52 48 72 36 100 36 C128 36 148 48 150 86 C134 66 118 62 100 64 C82 62 66 66 50 86 Z"
                  fill={strokeInk}
                />
              )}
              {config.hair === 'curls' && (
                <G fill={strokeInk}>
                  <Circle cx="74" cy="54" r="14" />
                  <Circle cx="100" cy="48" r="16" />
                  <Circle cx="126" cy="54" r="14" />
                </G>
              )}
              {config.hair === 'buzz' && (
                <Path
                  d="M54 78 C58 48 76 40 100 40 C124 40 142 48 146 78 C134 62 118 58 100 58 C82 58 66 62 54 78 Z"
                  fill={strokeInk}
                />
              )}
            </G>

            {/* GLASSES */}
            <G>
              {config.glasses === 'bblind_shades' && (
                <G>
                  <Line x1="52" y1="88" x2="148" y2="88" stroke={strokeInk} strokeWidth="5.5" strokeLinecap="round" />
                  <Path d="M60 88 H94 C94 105 86 112 77 112 C68 112 60 105 60 88 Z" fill={strokeInk} />
                  <Path d="M106 88 H140 C140 105 132 112 123 112 C114 112 106 105 106 88 Z" fill={strokeInk} />
                  <Line x1="69" y1="94" x2="75" y2="103" stroke={skinFill} strokeWidth="2.8" strokeLinecap="round" />
                  <Line x1="115" y1="94" x2="121" y2="103" stroke={skinFill} strokeWidth="2.8" strokeLinecap="round" />
                </G>
              )}
              {config.glasses === 'round_ink' && (
                <G>
                  <Circle cx="80" cy="95" r="14" fill="none" stroke={strokeInk} strokeWidth="4" />
                  <Circle cx="120" cy="95" r="14" fill="none" stroke={strokeInk} strokeWidth="4" />
                  <Line x1="94" y1="95" x2="106" y2="95" stroke={strokeInk} strokeWidth="4" />
                  <Line x1="54" y1="92" x2="66" y2="94" stroke={strokeInk} strokeWidth="3.5" />
                  <Line x1="134" y1="94" x2="146" y2="92" stroke={strokeInk} strokeWidth="3.5" />
                </G>
              )}
              {config.glasses === 'cat_eye' && (
                <G>
                  <Path d="M56 85 L94 90 C94 104 86 110 75 110 C64 110 58 100 56 85 Z" fill={strokeInk} />
                  <Path d="M144 85 L106 90 C106 104 114 110 125 110 C136 110 142 100 144 85 Z" fill={strokeInk} />
                  <Line x1="92" y1="92" x2="108" y2="92" stroke={strokeInk} strokeWidth="4" />
                  <Line x1="66" y1="93" x2="72" y2="101" stroke={skinFill} strokeWidth="2.5" strokeLinecap="round" />
                  <Line x1="126" y1="93" x2="132" y2="101" stroke={skinFill} strokeWidth="2.5" strokeLinecap="round" />
                </G>
              )}
              {config.glasses === 'monocle_bronze' && (
                <G>
                  <Circle cx="119" cy="95" r="15" fill="rgba(10,10,10,0.12)" stroke={strokeInk} strokeWidth="4.2" />
                  <Circle cx="119" cy="95" r="11" fill="none" stroke={strokeInk} strokeWidth="1.4" strokeDasharray="3 3" />
                  <Path d="M134 98 Q144 122 138 148" fill="none" stroke={strokeInk} strokeWidth="2.5" strokeDasharray="4 3" />
                </G>
              )}
              {config.glasses === 'visor_gold' && (
                <G>
                  <Rect x="56" y="84" width="88" height="22" rx="11" fill={strokeInk} />
                  <Line x1="68" y1="95" x2="132" y2="95" stroke={skinFill} strokeWidth="3" strokeLinecap="round" />
                </G>
              )}
            </G>

            {/* ACCESSORIES / HATS */}
            <G>
              {config.accessory === 'bucket_hat' && (
                <G>
                  <Path d="M56 56 C58 26 76 20 100 20 C124 20 142 26 144 56 Z" fill={skinFill} stroke={strokeInk} strokeWidth="4.5" />
                  <Path d="M36 62 Q100 48 164 62 Q100 72 36 62 Z" fill={skinFill} stroke={strokeInk} strokeWidth="4.5" />
                  <Line x1="58" y1="48" x2="142" y2="48" stroke={strokeInk} strokeWidth="4" />
                </G>
              )}
              {config.accessory === 'beret' && (
                <G>
                  <Path d="M46 56 C46 28 84 18 122 24 C150 28 160 44 150 56 C120 48 76 50 46 56 Z" fill={strokeInk} />
                  <Line x1="100" y1="22" x2="104" y2="12" stroke={strokeInk} strokeWidth="4.5" strokeLinecap="round" />
                </G>
              )}
              {config.accessory === 'beanie' && (
                <G>
                  <Path d="M54 58 C56 26 74 20 100 20 C126 20 144 26 146 58 Z" fill={strokeInk} />
                  <Rect x="50" y="50" width="100" height="14" rx="7" fill={skinFill} stroke={strokeInk} strokeWidth="4" />
                </G>
              )}
              {config.accessory === 'headphones' && (
                <G>
                  <Path d="M48 92 C48 34 152 34 152 92" fill="none" stroke={strokeInk} strokeWidth="7" strokeLinecap="round" />
                  <Rect x="38" y="80" width="16" height="30" rx="8" fill={strokeInk} />
                  <Rect x="146" y="80" width="16" height="30" rx="8" fill={strokeInk} />
                </G>
              )}
              {config.accessory === 'crown_gold' && (
                <Polygon
                  points="64,50 70,22 86,38 100,16 114,38 130,22 136,50"
                  fill={skinFill}
                  stroke={strokeInk}
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
              )}
              {config.accessory === 'halo_silver' && (
                <Ellipse
                  cx="100"
                  cy="20"
                  rx="36"
                  ry="8"
                  fill="none"
                  stroke={ink}
                  strokeWidth="4.5"
                />
              )}
            </G>

            {/* EFFECTS */}
            {config.effect === 'ink_sparks' && (
              <G fill={ink}>
                <Polygon points="28,36 31,44 39,47 31,50 28,58 25,50 17,47 25,44" />
                <Polygon points="172,54 174,60 180,62 174,64 172,70 170,64 164,62 170,60" />
                <Circle cx="30" cy="144" r="3.5" />
                <Circle cx="174" cy="134" r="4" />
              </G>
            )}
            {config.effect === 'floating_stars' && (
              <G stroke={ink} strokeWidth="2.5" fill={paper}>
                <Circle cx="28" cy="48" r="6" />
                <Circle cx="170" cy="44" r="5" />
                <Circle cx="172" cy="126" r="7" />
              </G>
            )}
            {config.effect === 'noir_aura' && (
              <G fill="none" stroke={ink} strokeWidth="2.5" strokeDasharray="6 6">
                <Circle cx="100" cy="96" r="82" />
                <Circle cx="100" cy="96" r="90" opacity={0.45} />
              </G>
            )}
          </Svg>
        </Animated.View>

        {/* REACTION SPEECH BUBBLE */}
        {reaction !== 'idle' && (
          <View style={styles.reactionBubble}>
            <Text style={styles.reactionText}>{REACTION_BADGES[reaction]}</Text>
          </View>
        )}
      </View>

      {label ? (
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  frame: {
    borderColor: theme.colors.ink,
    backgroundColor: theme.colors.paper,
    overflow: 'hidden',
    position: 'relative',
  },
  reactionBubble: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: theme.colors.ink,
    borderWidth: 2,
    borderColor: theme.colors.paper,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reactionText: {
    color: theme.colors.paper,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  label: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.ink,
    letterSpacing: 0.4,
  },
});
