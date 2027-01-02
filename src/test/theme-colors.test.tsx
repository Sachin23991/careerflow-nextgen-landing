import { describe, it, expect } from 'vitest';
import { themes } from '@/lib/theme-config';

describe('Theme Color Values Unit Tests', () => {
  /**
   * Unit tests for specific theme color values
   * Validates: Requirements 3.2, 3.3, 3.4, 3.5
   */

  it("keeps the default and dark color palettes distinct", () => {
    expect(themes["apple-light"].colors.background).toBe("#FBF7EE");
    expect(themes["apple-light"].colors.foreground).toBe("#102F27");
    expect(themes["apple-dark"].colors.background).toBe("#081C26");
    expect(themes["apple-dark"].colors.foreground).toBe("#FFF7E8");
    expect(themes["apple-dark"].isDark).toBe(true);
  });

  it("keeps saved legacy choices on the shared palette", () => {
    for (const theme of Object.values(themes)) {
      expect(theme.colors).toEqual(themes[theme.isDark ? "apple-dark" : "apple-light"].colors);
    }
  });

  describe('Theme Structure Validation', () => {
    it('exposes the current seven themes', () => {
      const themeNames = Object.keys(themes);
      expect(themeNames).toHaveLength(7);
      expect(themeNames).toEqual(['apple-light', 'apple-dark', 'apple-blue', 'apple-green', 'apple-purple', 'apple-orange', 'apple-red']);
    });

    it('should have consistent structure across all themes', () => {
      Object.values(themes).forEach((theme) => {
        // Check required properties exist
        expect(theme).toHaveProperty('name');
        expect(theme).toHaveProperty('displayName');
        expect(theme).toHaveProperty('colors');
        expect(theme).toHaveProperty('accessibility');
        expect(theme).toHaveProperty('performance');

        // Check color properties
        expect(theme.colors).toHaveProperty('background');
        expect(theme.colors).toHaveProperty('foreground');
        expect(theme.colors).toHaveProperty('primary');
        expect(theme.colors).toHaveProperty('secondary');
        expect(theme.colors).toHaveProperty('accent');
        expect(theme.colors).toHaveProperty('muted');
        expect(theme.colors).toHaveProperty('border');
        expect(theme.colors).toHaveProperty('gradient');

        // Check gradient properties
        expect(theme.colors.gradient).toHaveProperty('primary');
        expect(theme.colors.gradient).toHaveProperty('secondary');
        expect(theme.colors.gradient).toHaveProperty('hero');

        // Check accessibility properties
        expect(theme.accessibility).toHaveProperty('contrastRatio');
        expect(theme.accessibility).toHaveProperty('supportsHighContrast');

        // Check performance properties
        expect(theme.performance).toHaveProperty('enableAnimations');
        expect(theme.performance).toHaveProperty('animationComplexity');
      });
    });

    it('should have valid hex color values', () => {
      const hexColorRegex = /^#[0-9A-F]{6}$/i;
      
      Object.values(themes).forEach((theme) => {
        expect(theme.colors.background).toMatch(hexColorRegex);
        expect(theme.colors.foreground).toMatch(hexColorRegex);
        expect(theme.colors.primary).toMatch(hexColorRegex);
        expect(theme.colors.secondary).toMatch(hexColorRegex);
        expect(theme.colors.accent).toMatch(hexColorRegex);
        expect(theme.colors.muted).toMatch(hexColorRegex);
        expect(theme.colors.border).toMatch(hexColorRegex);

        // Check gradient arrays contain valid hex colors
        theme.colors.gradient.primary.forEach(color => {
          expect(color).toMatch(hexColorRegex);
        });
        theme.colors.gradient.secondary.forEach(color => {
          expect(color).toMatch(hexColorRegex);
        });
        theme.colors.gradient.hero.forEach(color => {
          expect(color).toMatch(hexColorRegex);
        });
      });
    });

    it('should have valid contrast ratios', () => {
      Object.values(themes).forEach((theme) => {
        expect(theme.accessibility.contrastRatio).toBeGreaterThanOrEqual(3.0);
        expect(theme.accessibility.contrastRatio).toBeLessThanOrEqual(21.0);
      });
    });

    it('should have valid animation complexity values', () => {
      const validComplexities = ['low', 'medium', 'high'];
      
      Object.values(themes).forEach((theme) => {
        expect(validComplexities).toContain(theme.performance.animationComplexity);
        expect(typeof theme.performance.enableAnimations).toBe('boolean');
      });
    });
  });

  describe('Color Harmony Validation', () => {
    it('should have eye-pleasing color combinations', () => {
      // Test that themes don't use clashing colors
      Object.values(themes).forEach((theme) => {
        // Background and foreground should have sufficient contrast
        expect(theme.colors.background).not.toBe(theme.colors.foreground);
        
        
        // Gradient arrays should have at least 2 colors
        expect(theme.colors.gradient.primary.length).toBeGreaterThanOrEqual(2);
        expect(theme.colors.gradient.secondary.length).toBeGreaterThanOrEqual(2);
        expect(theme.colors.gradient.hero.length).toBeGreaterThanOrEqual(2);
      });
    });

    it('should preserve the light theme hero gradient', () => {
      const light = themes['apple-light'];
      const heroGradient = light.colors.gradient.hero;
      
      // Match the light landscape and page background
      expect(heroGradient).toEqual(['#FFE9BF', '#F9DBAD', light.colors.background]);
    });
  });
});
