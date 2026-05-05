export const designTokens = {
  colors: {
    background: '#080808',
    surface: '#0f0f0f',
    surfaceRaised: '#161616',
    border: 'rgba(255, 255, 255, 0.07)',
    primary: '#7c3aed',
    secondary: '#10b981',
    danger: '#ef4444',
    warning: '#f59e0b',
    textPrimary: 'rgba(255, 255, 255, 0.92)',
    textSecondary: 'rgba(255, 255, 255, 0.5)',
    textMuted: 'rgba(255, 255, 255, 0.25)',
  },
  typography: {
    fontFamily: 'Inter, system-ui, sans-serif',
    scale: {
      labels: '10px',
      body: '12px',
      default: '14px',
      headings: '16px',
      titles: '20px',
    },
    weights: {
      body: 400,
      labels: 500,
      headings: 700,
      display: 900,
    },
  },
  spacing: {
    baseUnit: '4px',
    scale: {
      xs: '8px',
      sm: '12px',
      md: '16px',
      lg: '24px',
      xl: '32px',
      xxl: '48px',
    },
  },
  radius: {
    sm: '6px',
    md: '10px',
    lg: '14px',
    xl: '20px',
  },
  shadows: {
    card: '0 1px 3px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.05)',
    elevated: '0 8px 32px rgba(0,0,0,0.5)',
    glowAccent: '0 0 20px rgba(124,58,237,0.25)',
    glowSuccess: '0 0 16px rgba(16,185,129,0.2)',
  },
} as const;
