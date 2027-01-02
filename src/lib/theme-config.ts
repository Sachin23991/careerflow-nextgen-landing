// Keep historical storage keys for existing accounts.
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
  mutedForeground: string;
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

function createTheme(name: ThemeName): ThemeConfig {
  const isDark = name === "apple-dark";
  const base = isDark ? {
    background: "#081C26", foreground: "#FFF7E8", card: "#102A35", popover: "#163540",
    primary: "#FFDD9F", primaryForeground: "#102C31", secondary: "#1B3943",
    mutedForeground: "#B9CDD0", border: "#33505A", destructive: "#FCA89A",
    destructiveForeground: "#32100C",
  } : {
    background: "#FBF7EE", foreground: "#102F27", card: "#FFFEF9", popover: "#FFFFFF",
    primary: "#113D32", primaryForeground: "#FFFDF6", secondary: "#E6EEE3",
    mutedForeground: "#4C635B", border: "#D6DED3", destructive: "#A83228",
    destructiveForeground: "#FFFFFF",
  };
  const gradient = {
    primary: [base.primary, isDark ? "#F4BF79" : "#205741"],
    secondary: [base.card, base.secondary],
    hero: isDark ? ["#081C26", "#0F3240", "#164450"] : ["#FFE9BF", "#F9DBAD", "#FBF7EE"],
    mesh: [base.primary, base.secondary, base.background],
  };
  return {
    name,
    displayName: isDark ? "Moonlight" : "Daylight",
    description: isDark ? "Deep teal with warm gold" : "Ivory with pine green",
    isDark,
    colors: {
      ...base,
      cardForeground: base.foreground,
      popoverForeground: base.foreground,
      secondaryForeground: base.foreground,
      accent: base.secondary,
      accentForeground: base.foreground,
      muted: base.secondary,
      input: base.border,
      ring: base.primary,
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
          ? `0 0 40px ${base.primary}40`
          : `0 0 40px ${base.primary}20`,
        glowStrong: isDark
          ? `0 0 80px ${base.primary}60`
          : `0 0 80px ${base.primary}30`,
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

export const themes: Record<ThemeName, ThemeConfig> = {
  'apple-light': createTheme('apple-light'),
  'apple-dark': createTheme('apple-dark'),
  'apple-blue': createTheme('apple-blue'),
  'apple-green': createTheme('apple-green'),
  'apple-purple': createTheme('apple-purple'),
  'apple-orange': createTheme('apple-orange'),
  'apple-red': createTheme('apple-red'),
};

export const defaultTheme: ThemeName = 'apple-light';
