export const colors = {
    background: '#0A0A0F',
    surface: '#12121C',
    card: '#1A1A2E',
    cardElevated: '#222238',
    accent: '#7B5EA7',
    accentLight: '#A77BCA',
    accentDark: '#5C3F85',
    accentGlow: 'rgba(123,94,167,0.35)',
    accentSubtle: 'rgba(123,94,167,0.12)',
    text: '#F0EDF5',
    textSecondary: '#9A95A8',
    textMuted: '#6B6580',
    border: '#2A2A3E',
    borderLight: '#353550',
    success: '#4CAF80',
    successSubtle: 'rgba(76,175,128,0.15)',
    danger: '#E05C5C',
    dangerSubtle: 'rgba(224,92,92,0.15)',
    warning: '#E0A05C',
    overlay: 'rgba(0,0,0,0.65)',
    overlayLight: 'rgba(0,0,0,0.35)',
    checkmark: '#FFFFFF',
    videoBadge: 'rgba(0,0,0,0.6)',
    movBadge: '#D4764E',
};

export const spacing = {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
};

export const radius = {
    sm: 6,
    md: 12,
    lg: 18,
    xl: 24,
    full: 999,
};

export const typography = {
    h1: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
    h2: { fontSize: 20, fontWeight: '700', color: colors.text },
    h3: { fontSize: 17, fontWeight: '600', color: colors.text },
    body: { fontSize: 15, fontWeight: '400', color: colors.text },
    caption: { fontSize: 12, fontWeight: '400', color: colors.textSecondary },
    label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
    small: { fontSize: 11, fontWeight: '500', color: colors.textMuted },
};

export const shadow = {
    card: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 4,
    },
    elevated: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
        elevation: 8,
    },
    glow: {
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 6,
    },
};
