// Theme configuration for the landing page visual redesign - Apple-inspired
export type ThemeName = 'apple-light' | 'apple-dark' | 'apple-blue' | 'apple-green' | 'apple-purple' | 'apple-orange' | 'apple-red';

export interface ThemeColors {
  background: string;
  foreground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  muted: string;
  border: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  destructive: string;
  destructiveForeground: string;
  input: string;
  ring: string;
  gradient: {
    primary: string[];
    secondary: string[];
    hero: string[];
    mesh: string[];
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
    glow: string;
    glowStrong: string;
  };
}

export interface ThemeConfig {
  name: ThemeName;
  displayName: string;
  description: string;
  isDark: boolean;
  colors: ThemeColors;
  accessibility: {
    contrastRatio: number;
    supportsHighContrast: boolean;
  };
  performance: {
    enableAnimations: boolean;
    animationComplexity: 'low' | 'medium' | 'high';
    reducedMotion: boolean;
  };
  typography: {
    fontFamily: string;
    fontFamilyMono: string;
    scale: {
      xs: string;
      sm: string;
      base: string;
      lg: string;
      xl: string;
      '2xl': string;
      '3xl': string;
      '4xl': string;
      '5xl': string;
      '6xl': string;
      '7xl': string;
    };
    weight: {
      light: number;
      normal: number;
      medium: number;
      semibold: number;
      bold: number;
    };
    lineHeight: {
      tight: number;
      normal: number;
      relaxed: number;
    };
    letterSpacing: {
      tight: string;
      normal: string;
      wide: string;
    };
  };
  spacing: {
    base: number;
    scale: number[];
  };
  borderRadius: {
    none: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    '2xl': string;
    full: string;
  };
  transitions: {
    fast: string;
    normal: string;
    slow: string;
    spring: string;
    bounce: string;
  };
  zIndex: {
    dropdown: number;
    sticky: number;
    modal: number;
    popover: number;
    tooltip: number;
    toast: number;
  };
}

// Apple-inspired color palette
const appleColors = {
  // Light mode base
  light: {
    background: '#FFFFFF',
    foreground: '#1D1D1F',
    secondary: '#F5F5F7',
    secondaryForeground: '#1D1D1F',
    muted: '#86868B',
    border: '#D2D2D7',
    card: '#FFFFFF',
    cardForeground: '#1D1D1F',
    popover: '#FFFFFF',
    popoverForeground: '#1D1D1F',
    destructive: '#FF3B30',
    destructiveForeground: '#FFFFFF',
    input: '#D2D2D7',
    ring: '#0071E3',
  },
  // Dark mode base
  dark: {
    background: '#000000',
    foreground: '#F5F5F7',
    secondary: '#1D1D1F',
    secondaryForeground: '#F5F5F7',
    muted: '#86868B',
    border: '#3A3A3C',
    card: '#1D1D1F',
    cardForeground: '#F5F5F7',
    popover: '#1D1D1F',
    popoverForeground: '#F5F5F7',
    destructive: '#FF453A',
    destructiveForeground: '#FFFFFF',
    input: '#3A3A3C',
    ring: '#0A84FF',
  },
  // Accent colors (Apple's official palette)
  accents: {
    blue: {
      light: { primary: '#0071E3', primaryForeground: '#FFFFFF', accent: '#0077ED', accentForeground: '#FFFFFF', ring: '#0071E3' },
      dark: { primary: '#0A84FF', primaryForeground: '#FFFFFF', accent: '#0A84FF', accentForeground: '#FFFFFF', ring: '#0A84FF' },
    },
    green: {
      light: { primary: '#34C759', primaryForeground: '#FFFFFF', accent: '#30D158', accentForeground: '#FFFFFF', ring: '#34C759' },
      dark: { primary: '#30D158', primaryForeground: '#000000', accent: '#30D158', accentForeground: '#000000', ring: '#30D158' },
    },
    purple: {
      light: { primary: '#AF52DE', primaryForeground: '#FFFFFF', accent: '#BF5AF2', accentForeground: '#FFFFFF', ring: '#AF52DE' },
      dark: { primary: '#BF5AF2', primaryForeground: '#FFFFFF', accent: '#BF5AF2', accentForeground: '#FFFFFF', ring: '#BF5AF2' },
    },
    orange: {
      light: { primary: '#FF9F0A', primaryForeground: '#000000', accent: '#FF9F0A', accentForeground: '#000000', ring: '#FF9F0A' },
      dark: { primary: '#FF9F0A', primaryForeground: '#000000', accent: '#FF9F0A', accentForeground: '#000000', ring: '#FF9F0A' },
    },
    red: {
      light: { primary: '#FF3B30', primaryForeground: '#FFFFFF', accent: '#FF453A', accentForeground: '#FFFFFF', ring: '#FF3B30' },
      dark: { primary: '#FF453A', primaryForeground: '#FFFFFF', accent: '#FF453A', accentForeground: '#FFFFFF', ring: '#FF453A' },
    },
  },
};

// Helper to create theme
const createTheme = (
  name: ThemeName,
  displayName: string,
  description: string,
  isDark: boolean,
  accentKey: keyof typeof appleColors.accents
): ThemeConfig => {
  const base = isDark ? appleColors.dark : appleColors.light;
  const accent = isDark ? appleColors.accents[accentKey].dark : appleColors.accents[accentKey].light;
  
  const gradients = {
    blue: {
      light: {
        primary: ['#FFFFFF', '#F0F7FF', '#FFFFFF'],
        secondary: ['#F5F5F7', '#E8F0FE', '#F5F5F7'],
        hero: ['#FFFFFF', '#F0F7FF', '#E8F0FE'],
        mesh: ['#0071E3', '#0077ED', '#34C759'],
      },
      dark: {
        primary: ['#000000', '#0A1A2E', '#000000'],
        secondary: ['#1D1D1F', '#1A2A3A', '#1D1D1F'],
        hero: ['#000000', '#0A1A2E', '#1A2A3A'],
        mesh: ['#0A84FF', '#0A84FF', '#30D158'],
      },
    },
    green: {
      light: {
        primary: ['#FFFFFF', '#F0FFF4', '#FFFFFF'],
        secondary: ['#F5F5F7', '#E8F5E9', '#F5F5F7'],
        hero: ['#FFFFFF', '#F0FFF4', '#E8F5E9'],
        mesh: ['#34C759', '#30D158', '#0071E3'],
      },
      dark: {
        primary: ['#000000', '#0A1A0A', '#000000'],
        secondary: ['#1D1D1F', '#1A2A1A', '#1D1D1F'],
        hero: ['#000000', '#0A1A0A', '#1A2A1A'],
        mesh: ['#30D158', '#30D158', '#0A84FF'],
      },
    },
    purple: {
      light: {
        primary: ['#FFFFFF', '#F8F0FF', '#FFFFFF'],
        secondary: ['#F5F5F7', '#F3E8FE', '#F5F5F7'],
        hero: ['#FFFFFF', '#F8F0FF', '#F3E8FE'],
        mesh: ['#AF52DE', '#BF5AF2', '#FF9F0A'],
      },
      dark: {
        primary: ['#000000', '#1A0A1A', '#000000'],
        secondary: ['#1D1D1F', '#2A1A2A', '#1D1D1F'],
        hero: ['#000000', '#1A0A1A', '#2A1A2A'],
        mesh: ['#BF5AF2', '#BF5AF2', '#FF9F0A'],
      },
    },
    orange: {
      light: {
        primary: ['#FFFFFF', '#FFF8F0', '#FFFFFF'],
        secondary: ['#F5F5F7', '#FEF3E8', '#F5F5F7'],
        hero: ['#FFFFFF', '#FFF8F0', '#FEF3E8'],
        mesh: ['#FF9F0A', '#FF9F0A', '#FF3B30'],
      },
      dark: {
        primary: ['#000000', '#1A1000', '#000000'],
        secondary: ['#1D1D1F', '#2A1A0A', '#1D1D1F'],
        hero: ['#000000', '#1A1000', '#2A1A0A'],
        mesh: ['#FF9F0A', '#FF9F0A', '#FF453A'],
      },
    },
    red: {
      light: {
        primary: ['#FFFFFF', '#FFF0F0', '#FFFFFF'],
        secondary: ['#F5F5F7', '#FEE8E8', '#F5F5F7'],
        hero: ['#FFFFFF', '#FFF0F0', '#FEE8E8'],
        mesh: ['#FF3B30', '#FF453A', '#AF52DE'],
      },
      dark: {
        primary: ['#000000', '#1A0A0A', '#000000'],
        secondary: ['#1D1D1F', '#2A0A0A', '#1D1D1F'],
        hero: ['#000000', '#1A0A0A', '#2A0A0A'],
        mesh: ['#FF453A', '#FF453A', '#BF5AF2'],
      },
    },
  };

  const gradient = isDark ? gradients[accentKey].dark : gradients[accentKey].light;

  return {
    name,
    displayName,
    description,
    isDark,
    colors: {
      ...base,
      ...accent,
      gradient,
      shadows: {
        sm: isDark 
          ? '0 1px 2px rgba(0, 0, 0, 0.3)' 
          : '0 1px 2px rgba(0, 0, 0, 0.04)',
        md: isDark 
          ? '0 4px 8px rgba(0, 0, 0, 0.4)' 
          : '0 4px 8px rgba(0, 0, 0, 0.06)',
        lg: isDark 
          ? '0 12px 24px rgba(0, 0, 0, 0.5)' 
          : '0 12px 24px rgba(0, 0, 0, 0.08)',
        xl: isDark 
          ? '0 24px 48px rgba(0, 0, 0, 0.6)' 
          : '0 24px 48px rgba(0, 0, 0, 0.10)',
        glow: isDark
          ? `0 0 40px ${accent.primary}40`
          : `0 0 40px ${accent.primary}20`,
        glowStrong: isDark
          ? `0 0 80px ${accent.primary}60`
          : `0 0 80px ${accent.primary}30`,
      },
    },
    accessibility: {
      contrastRatio: isDark ? 7 : 4.5,
      supportsHighContrast: true,
    },
    performance: {
      enableAnimations: true,
      animationComplexity: 'high',
      reducedMotion: false,
    },
    typography: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif',
      fontFamilyMono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, monospace',
      scale: {
        xs: '0.75rem',    // 12px
        sm: '0.875rem',   // 14px
        base: '1rem',     // 16px
        lg: '1.125rem',   // 18px
        xl: '1.25rem',    // 20px
        '2xl': '1.5rem',  // 24px
        '3xl': '1.875rem', // 30px
        '4xl': '2.25rem', // 36px
        '5xl': '3rem',    // 48px
        '6xl': '3.75rem', // 60px
        '7xl': '4.5rem',  // 72px
      },
      weight: {
        light: 300,
        normal: 400,
        medium: 500,
        semibold: 600,
        bold: 700,
      },
      lineHeight: {
        tight: 1.1,
        normal: 1.5,
        relaxed: 1.625,
      },
      letterSpacing: {
        tight: '-0.02em',
        normal: '0',
        wide: '0.02em',
      },
    },
    spacing: {
      base: 4,
      scale: [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128, 160, 192, 224, 256],
    },
    borderRadius: {
      none: '0',
      sm: '0.25rem',   // 4px
      md: '0.5rem',    // 8px
      lg: '0.75rem',   // 12px
      xl: '1rem',      // 16px
      '2xl': '1.5rem', // 24px
      full: '9999px',
    },
    transitions: {
      fast: '120ms cubic-bezier(0.4, 0, 0.2, 1)',
      normal: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
      slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
      spring: '400ms cubic-bezier(0.16, 1, 0.3, 1)',
      bounce: '500ms cubic-bezier(0.34, 1.56, 0.64, 1)',
    },
    zIndex: {
      dropdown: 100,
      sticky: 200,
      modal: 300,
      popover: 400,
      tooltip: 500,
      toast: 600,
    },
  };
};

// Theme configurations - Apple-inspired
export const themes: Record<ThemeName, ThemeConfig> = {
  'apple-light': createTheme('apple-light', 'Apple Light', 'Clean, minimal light theme with Apple Blue accent', false, 'blue'),
  'apple-dark': createTheme('apple-dark', 'Apple Dark', 'Elegant dark theme with Apple Blue accent', true, 'blue'),
  'apple-blue': createTheme('apple-blue', 'Apple Blue', 'Professional blue theme (Light)', false, 'blue'),
  'apple-green': createTheme('apple-green', 'Apple Green', 'Fresh green theme for growth & success', false, 'green'),
  'apple-purple': createTheme('apple-purple', 'Apple Purple', 'Creative purple theme for innovation', false, 'purple'),
  'apple-orange': createTheme('apple-orange', 'Apple Orange', 'Energetic orange theme for action', false, 'orange'),
  'apple-red': createTheme('apple-red', 'Apple Red', 'Bold red theme for impact', false, 'red'),
};

export const defaultTheme: ThemeName = 'apple-light';