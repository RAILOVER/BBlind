export const colors = {
  background: '#FFFFFF',
  surface: '#F6F5F8',
  ink: '#111118',
  muted: '#6B6B76',
  line: '#ECEBF0',
  pink: '#FFE4EE',
  success: '#22C55E',
  danger: '#E5484D',
  partnerBubble: '#F1F0F4',
  brand: ['#FF5263', '#ED1876', '#AC0B9E'] as const,
};

export const radii = {
  card: 28,
  input: 20,
  pill: 999,
};

export const shadows = {
  card: {
    shadowColor: '#111118',
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
};

export const typography = {
  display: { fontSize: 40, lineHeight: 44, fontWeight: '800' as const, letterSpacing: -1.2 },
  title: { fontSize: 28, lineHeight: 32, fontWeight: '800' as const, letterSpacing: -0.6 },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '700' as const, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '500' as const },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '600' as const },
};

export const fontFamilies = {
  regular: 'JakartaRegular',
  medium: 'JakartaMedium',
  semibold: 'JakartaSemibold',
  bold: 'JakartaBold',
  extraBold: 'JakartaExtraBold',
};
