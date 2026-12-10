/** Taka Pathao design tokens — emerald palette. */
export const colors = {
  primary: '#059669',
  primaryDark: '#047857',
  primaryDeep: '#065F46',
  primarySoft: '#ECFDF5',
  primarySoft2: '#D1FAE5',

  bg: '#F5F6FA',
  card: '#FFFFFF',
  ink: '#1A1B25',
  inkSoft: '#4B4F5C',
  muted: '#8A8F9E',
  line: '#ECEDF2',

  green: '#10B981',
  greenSoft: '#ECFDF5',
  red: '#DC2626',
  redSoft: '#FDECEC',
  amber: '#D97706',
  amberSoft: '#FEF6E7',

  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(16, 17, 25, 0.55)',
};

export const gradients = {
  balance: ['#10B981', '#047857'] as const,
  auth: ['#10B981', '#065F46'] as const,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const font = {
  regular: undefined as string | undefined,
};

export const shadow = {
  card: {
    shadowColor: '#1A1B25',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  float: {
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 6,
  },
};
