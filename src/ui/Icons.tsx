import React from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'people'
  | 'shop'
  | 'profile'
  | 'back'
  | 'more'
  | 'send'
  | 'close'
  | 'shield'
  | 'photo'
  | 'sparkle'
  | 'plus'
  | 'lock'
  | 'heart'
  | 'search'
  | 'mic'
  | 'micOff'
  | 'eye'
  | 'next';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 22, color = '#111118', strokeWidth = 1.9 }: IconProps) {
  const common = {
    fill: 'none' as const,
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      {...(Platform.OS === 'web' ? {} : { accessibilityElementsHidden: true })}
    >
      {name === 'home' ? <Path {...common} d="M3.5 10.5 12 3l8.5 7.5V20a1 1 0 0 1-1 1h-5v-6h-5v6h-5a1 1 0 0 1-1-1z" /> : null}
      {name === 'people' ? (
        <>
          <Circle {...common} cx="9" cy="8" r="3.2" />
          <Path {...common} d="M3 20c.6-3.2 2.7-5 6-5s5.4 1.8 6 5M16 5.2a3.2 3.2 0 0 1 0 6.1m1.4 3.8c2.1.8 3.3 2.4 3.6 4.9" />
        </>
      ) : null}
      {name === 'shop' ? (
        <>
          <Path {...common} d="M4 9.5h16l-1.2 11H5.2zM3 9.5l2-6h14l2 6M9 9.5a3 3 0 0 0 6 0" />
        </>
      ) : null}
      {name === 'profile' ? (
        <>
          <Circle {...common} cx="12" cy="8" r="3.5" />
          <Path {...common} d="M4.5 21c.6-4.1 3.1-6.2 7.5-6.2s6.9 2.1 7.5 6.2" />
        </>
      ) : null}
      {name === 'back' ? <Path {...common} d="m15 18-6-6 6-6M9 12h11" /> : null}
      {name === 'more' ? (
        <>
          <Circle cx="5" cy="12" r="1.2" fill={color} />
          <Circle cx="12" cy="12" r="1.2" fill={color} />
          <Circle cx="19" cy="12" r="1.2" fill={color} />
        </>
      ) : null}
      {name === 'send' ? <Path {...common} d="m3 11 18-8-8 18-2-8zM11 13l4-4" /> : null}
      {name === 'close' ? <Path {...common} d="m6 6 12 12M18 6 6 18" /> : null}
      {name === 'shield' ? <Path {...common} d="M12 3 20 6v5c0 5-3.1 8.2-8 10-4.9-1.8-8-5-8-10V6zM9 12l2 2 4-4" /> : null}
      {name === 'photo' ? (
        <>
          <Rect {...common} x="3" y="4" width="18" height="16" rx="3" />
          <Circle {...common} cx="8.5" cy="9" r="1.5" />
          <Path {...common} d="m4 17 5-4 3 2 4-5 4 4" />
        </>
      ) : null}
      {name === 'sparkle' ? <Path {...common} d="m12 2 1.8 7.2L21 11l-7.2 1.8L12 20l-1.8-7.2L3 11l7.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /> : null}
      {name === 'plus' ? <Path {...common} d="M12 5v14M5 12h14" /> : null}
      {name === 'lock' ? <Path {...common} d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3" /> : null}
      {name === 'heart' ? <Path {...common} d="M20.8 8.8c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6z" /> : null}
      {name === 'search' ? <Path {...common} d="M10.8 18a7.2 7.2 0 1 1 0-14.4 7.2 7.2 0 0 1 0 14.4zM16 16l5 5" /> : null}
      {name === 'mic' || name === 'micOff' ? (
        <>
          <Rect {...common} x="9" y="3" width="6" height="12" rx="3" />
          <Path {...common} d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8" />
          {name === 'micOff' ? <Path {...common} d="m4 4 16 16" /> : null}
        </>
      ) : null}
      {name === 'eye' ? (
        <>
          <Path {...common} d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6z" />
          <Circle {...common} cx="12" cy="12" r="2.5" />
        </>
      ) : null}
      {name === 'next' ? <Path {...common} d="M4 12h14m-6-6 6 6-6 6M21 5v14" /> : null}
    </Svg>
  );
}
