import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '@/lib/theme-context';
import { themes, ThemeName } from '@/lib/theme-config';
import { Palette, X, Check } from 'lucide-react';

interface ThemeSelectorProps {
  position?: 'header' | 'footer' | 'floating';
  showLabels?: boolean;
}

const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  position = 'floating',
  showLabels = false
}) => {
  const { currentTheme, setTheme, isTransitioning, isDark: isDarkTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);

  const containerClasses = {
    header: 'flex items-center gap-2',
    footer: 'flex items-center justify-center gap-2',
    floating: 'fixed bottom-6 right-6 z-50'
  };

  // Theme-aware styles for the panel
  const panelBg = isDarkTheme
    ? 'bg-slate-800/95 border-slate-700'
    : 'bg-white/95 border-gray-200';
  const panelText = isDarkTheme ? 'text-white' : 'text-gray-900';
  const panelTextMuted = isDarkTheme ? 'text-slate-400' : 'text-gray-500';
  const panelBorder = isDarkTheme ? 'border-slate-700' : 'border-gray-100';
  const buttonBg = isDarkTheme
    ? 'bg-slate-900/80 border-slate-700'
    : 'bg-white/90 border-gray-200';
  const buttonIcon = isDarkTheme ? 'text-slate-300' : 'text-gray-600';
  const itemHover = isDarkTheme ? 'hover:bg-slate-700/50' : 'hover:bg-gray-50/80';

  // Close panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const ThemeButton: React.FC<{ themeName: ThemeName }> = ({ themeName }) => {
    const theme = themes[themeName];
    const isActive = currentTheme === themeName;

    return (
      <button
        onClick={() => {
          setTheme(themeName);
          setIsOpen(false);
        }}
        disabled={isTransitioning}
        className={`
          relative flex items-center gap-3 p-3 rounded-xl transition-all duration-200 w-full text-left
          ${isActive
            ? `${isDarkTheme ? 'bg-sky-500/20 ring-2 ring-sky-500/30' : 'bg-primary/10 ring-2 ring-primary/30'} shadow-md`
            : itemHover
          }
          disabled:opacity-50 disabled:cursor-not-allowed
        `}
        style={{ 
          transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        aria-label={`Switch to ${theme.displayName} theme`}
      >
        {/* Theme preview circle */}
        <div
          className="w-6 h-6 rounded-full border-2 border-white/50 shadow-md flex-shrink-0 relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${theme.colors.primary}, ${theme.colors.accent})`
          }}
        />

        <div className="flex flex-col flex-1">
          <span className={`text-sm font-semibold ${panelText}`}>
            {theme.displayName}
          </span>
          {isActive && (
            <span
              className={`text-xs ${isDarkTheme ? 'text-sky-400' : 'text-primary'} font-medium`}
              style={{
                opacity: 1,
                transform: 'translateY(0)',
                transition: 'opacity 200ms cubic-bezier(0.4, 0, 0.2, 1), transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              Current theme
            </span>
          )}
        </div>

        {/* Active indicator */}
        {isActive && (
          <div
            className={`flex items-center justify-center w-5 h-5 rounded-full ${isDarkTheme ? 'bg-sky-500' : 'bg-primary'} text-white`}
            style={{
              opacity: 1,
              transform: 'scale(1)',
              transition: 'opacity 200ms cubic-bezier(0.4, 0, 0.2, 1), transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
            <Check className="w-3 h-3" />
          </div>
        )}
      </button>
    );
  };

  if (position === 'floating') {
    return (
      <div className={containerClasses[position]}>
        {/* Floating Action Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-12 h-12 ${buttonBg} backdrop-blur-md rounded-full shadow-lg border flex items-center justify-center transition-all duration-300 group`}
          style={{ 
            transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          aria-label="Open theme selector"
        >
          {isOpen ? (
            <X className={`w-5 h-5 ${buttonIcon}`} style={{ 
              transform: 'rotate(0deg)',
              opacity: 1,
              transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            }} />
          ) : (
            <Palette className={`w-5 h-5 ${buttonIcon}`} style={{ 
              transform: 'rotate(0deg)',
              opacity: 1,
              transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)',
            }} />
          )}
        </button>

        {/* Theme Options Panel */}
        {isOpen && (
          <div
            ref={panelRef}
            className={`absolute bottom-14 right-0 w-64 ${panelBg} backdrop-blur-xl rounded-2xl shadow-2xl border p-5`}
            style={{
              opacity: 1,
              transform: 'translateY(0) scale(1)',
              transition: 'opacity 200ms cubic-bezier(0.25, 0.1, 0.25, 1), transform 200ms cubic-bezier(0.25, 0.1, 0.25, 1)',
            }}
          >
            {/* Header */}
            <div className={`flex items-center gap-3 mb-4 pb-3 border-b ${panelBorder}`}>
              <div className={`w-8 h-8 rounded-lg ${isDarkTheme ? 'bg-sky-500' : 'bg-primary'} flex items-center justify-center`}>
                <Palette className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className={`text-sm font-bold ${panelText}`}>Choose Theme</span>
                <p className={`text-xs ${panelTextMuted}`}>Customize your experience</p>
              </div>
            </div>

            {/* Theme Options */}
            <div className="space-y-2">
              {Object.keys(themes).map((themeName) => (
                <ThemeButton key={themeName} themeName={themeName as ThemeName} />
              ))}
            </div>

            {/* Transition Status */}
            {isTransitioning && (
              <div
                className={`text-xs ${panelTextMuted} mt-4 pt-3 border-t ${panelBorder} text-center flex items-center justify-center gap-2`}
                style={{
                  opacity: 1,
                  transition: 'opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              >
                <div
                  className={`w-2 h-2 rounded-full ${isDarkTheme ? 'bg-sky-500' : 'bg-primary'}`}
                  style={{
                    animation: 'pulse-dot 0.8s ease-in-out infinite',
                  }}
                />
                Applying theme...
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Header/Footer layout
  return (
    <div className={containerClasses[position]}>
      {showLabels && (
        <span className="text-sm font-medium flex items-center gap-2">
          <Palette className="w-4 h-4" />
          Theme:
        </span>
      )}

      <div className="flex gap-2">
        {Object.keys(themes).map((themeName) => {
          const theme = themes[themeName as ThemeName];
          const isActive = currentTheme === themeName;

          return (
            <button
              key={themeName}
              onClick={() => setTheme(themeName as ThemeName)}
              disabled={isTransitioning}
              className={`
                w-8 h-8 rounded-full border-2 transition-all duration-200
                ${isActive ? 'border-white shadow-lg scale-110' : 'border-gray-300 hover:border-white hover:scale-105'}
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
              style={{
                background: `linear-gradient(135deg, ${theme.colors.primary}, ${theme.colors.accent})`,
                transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              aria-label={`Switch to ${theme.displayName} theme`}
            />
          );
        })}
      </div>
    </div>
  );
};

export default ThemeSelector;