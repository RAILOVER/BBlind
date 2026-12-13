export const theme = {
  colors: {
    ink: '#0A0A0A',
    inkSoft: '#1C1B19',
    inkMuted: '#57544D',
    inkFaint: '#8E8A80',
    paper: '#F6F3EC',
    paperAlt: '#ECE7DC',
    white: '#FFFFFF',
    border: '#0A0A0A',
    borderLight: '#D5CFC2',
    danger: '#1A1A1A',
    overlay: 'rgba(10, 10, 10, 0.88)',
    // Subtle metallic tints strictly for tier badges while keeping B&W ink feel
    bronze: '#2B2621',
    silver: '#4A4A4A',
    gold: '#0A0A0A',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 14,
    lg: 20,
    xl: 28,
    xxl: 40,
  },
  radius: {
    sm: 6,
    md: 12,
    lg: 18,
    pill: 999,
  },
  borderWidth: {
    thin: 1.5,
    thick: 2.5,
    heavy: 3.5,
  },
  shadow: {
    // Graphic-novel hard ink shadow
    ink: {
      shadowColor: '#0A0A0A',
      shadowOffset: { width: 3, height: 3 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 4,
    },
    inkLg: {
      shadowColor: '#0A0A0A',
      shadowOffset: { width: 5, height: 5 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 6,
    },
  },
} as const;

export type Theme = typeof theme;
