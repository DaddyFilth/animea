export const colors = {
  bg: '#07070A',
  surface: '#0E0E13',
  surface2: '#14141B',
  surface3: '#1C1C25',
  line: '#242430',
  lineSoft: '#191922',
  text: '#F7F3EA',
  textDim: '#A6A3AE',
  textFaint: '#6B6874',
  gold: '#E9B44C',
  goldSoft: '#F5D79A',
  goldDeep: '#B8842A',
  ember: '#C9553D',
  teal: '#54A8A5',
  success: '#6FBF8B',
  danger: '#D9634F',
  white: '#FFFFFF',
  black: '#000000',
};

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 32,
  pill: 999,
};

export const fonts = {
  display: 'PlayfairDisplay_800ExtraBold',
  displayBold: 'PlayfairDisplay_700Bold',
  displayMedium: 'PlayfairDisplay_500Medium',
  displayItalic: 'PlayfairDisplay_500Medium_Italic',
  body: 'Inter_400Regular',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  } as const,
  soft: {
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  } as const,
};

export const letterSp = {
  wide: 3.2,
  wider: 5,
};
