import React from 'react';

/**
 * 統一感のあるUI生成用テンプレートエンジンクラス
 */
class TemplateEngine {
  constructor() {
    this.templates = new Map();
    this.components = new Map();
    
    // デザインシステム
    this.theme = {
      colors: {
        primary: '#1976d2',
        secondary: '#dc004e', 
        success: '#2e7d32',
        warning: '#ed6c02',
        error: '#d32f2f',
        info: '#0288d1',
        background: '#fafafa',
        surface: '#ffffff',
        divider: '#e0e0e0',
        text: {
          primary: 'rgba(0, 0, 0, 0.87)',
          secondary: 'rgba(0, 0, 0, 0.6)',
          disabled: 'rgba(0, 0, 0, 0.38)'
        }
      },
      spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
        xxl: 48
      },
      typography: {
        h1: { fontSize: '2.5rem', fontWeight: 500, lineHeight: 1.2 },
        h2: { fontSize: '2rem', fontWeight: 500, lineHeight: 1.3 },
        h3: { fontSize: '1.75rem', fontWeight: 500, lineHeight: 1.4 },
        h4: { fontSize: '1.5rem', fontWeight: 500, lineHeight: 1.4 },
        h5: { fontSize: '1.25rem', fontWeight: 500, lineHeight: 1.5 },
        h6: { fontSize: '1.1rem', fontWeight: 500, lineHeight: 1.5 },
        body1: { fontSize: '1rem', fontWeight: 400, lineHeight: 1.6 },
        body2: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.5 },
        caption: { fontSize: '0.75rem', fontWeight: 400, lineHeight: 1.4 }
      },
      shadows: {
        xs: '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)',
        sm: '0 3px 6px rgba(0,0,0,0.16), 0 3px 6px rgba(0,0,0,0.23)',
        md: '0 10px 20px rgba(0,0,0,0.19), 0 6px 6px rgba(0,0,0,0.23)',
        lg: '0 14px 28px rgba(0,0,0,0.25), 0 10px 10px rgba(0,0,0,0.22)',
        xl: '0 19px 38px rgba(0,0,0,0.30), 0 15px 12px rgba(0,0,0,0.22)'
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        round: '50%'
      }
    };

    // 階層レベル別のスタイル設定
    this.hierarchyStyles = this.generateHierarchyStyles();
  }

  /**
   * 階層レベル別のスタイル生成（無制限対応）
   */
  generateHierarchyStyles() {
    const styles = {};
    const baseColors = [
      '#1976d2', '#7b1fa2', '#388e3c', '#f57c00', 
      '#d32f2f', '#455a64', '#5d4037', '#616161'
    ];

    // 動的に色を生成（レベル8以降も対応）
    for (let level = 0; level < 50; level++) {
      const colorIndex = level % baseColors.length;
      const opacity = Math.max(0.1, 1 - (Math.floor(level / baseColors.length) * 0.1));
      
      styles[level] = {
        primaryColor: baseColors[colorIndex],
        backgroundColor: this.hexToRgba(baseColors[colorIndex], 0.05),
        borderColor: this.hexToRgba(baseColors[colorIndex], 0.2),
        indentSize: level * 16,
        iconColor: baseColors[colorIndex],
        opacity: opacity
      };
    }

    return styles;
  }

  /**
   * Hex色をRGBAに変換
   */
  hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * レイアウトテンプレート
   */
  getLayoutTemplate(type = 'default') {
    const layouts = {
      default: {
        container: {
          display: 'flex',
          minHeight: '100vh',
          backgroundColor: this.theme.colors.background
        },
        header: {
          height: '64px',
          backgroundColor: this.theme.colors.surface,
          borderBottom: `1px solid ${this.theme.colors.divider}`,
          display: 'flex',
          alignItems: 'center',
          padding: `0 ${this.theme.spacing.lg}px`,
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 1100,
          boxShadow: this.theme.shadows.xs
        },
        sidebar: {
          width: '280px',
          backgroundColor: this.theme.colors.surface,
          borderRight: `1px solid ${this.theme.colors.divider}`,
          height: 'calc(100vh - 64px)',
          marginTop: '64px',
          position: 'fixed',
          overflowY: 'auto'
        },
        content: {
          flex: 1,
          marginLeft: '280px',
          marginTop: '64px',
          padding: this.theme.spacing.lg,
          minHeight: 'calc(100vh - 64px)'
        }
      },
      hierarchical: {
        container: {
          display: 'flex',
          flexDirection: 'column',
          height: '100vh'
        },
        breadcrumb: {
          padding: this.theme.spacing.md,
          backgroundColor: this.theme.colors.surface,
          borderBottom: `1px solid ${this.theme.colors.divider}`
        },
        content: {
          flex: 1,
          overflow: 'auto',
          padding: this.theme.spacing.lg
        }
      }
    };

    return layouts[type] || layouts.default;
  }

  /**
   * 階層カードテンプレート
   */
  getHierarchyCardTemplate(level = 0, variant = 'default') {
    const levelStyle = this.hierarchyStyles[level] || this.hierarchyStyles[0];
    
    const baseCard = {
      backgroundColor: this.theme.colors.surface,
      borderRadius: this.theme.borderRadius.md,
      boxShadow: this.theme.shadows.xs,
      marginBottom: this.theme.spacing.md,
      border: `1px solid ${levelStyle.borderColor}`,
      position: 'relative',
      transition: 'all 0.2s ease-in-out'
    };

    const variants = {
      default: {
        ...baseCard,
        padding: this.theme.spacing.md,
        marginLeft: levelStyle.indentSize
      },
      compact: {
        ...baseCard,
        padding: this.theme.spacing.sm,
        marginLeft: levelStyle.indentSize / 2
      },
      expanded: {
        ...baseCard,
        padding: this.theme.spacing.lg,
        marginLeft: levelStyle.indentSize,
        boxShadow: this.theme.shadows.sm
      },
      minimal: {
        backgroundColor: 'transparent',
        border: 'none',
        boxShadow: 'none',
        padding: this.theme.spacing.sm,
        marginLeft: levelStyle.indentSize,
        borderLeft: `3px solid ${levelStyle.primaryColor}`
      }
    };

    return {
      ...variants[variant],
      '&:hover': {
        boxShadow: this.theme.shadows.sm,
        transform: 'translateY(-1px)'
      },
      '&::before': {
        content: '""',
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: '4px',
        backgroundColor: levelStyle.primaryColor,
        borderRadius: `${this.theme.borderRadius.sm} 0 0 ${this.theme.borderRadius.sm}`
      }
    };
  }

  /**
   * ナビゲーションテンプレート
   */
  getNavigationTemplate(type = 'hierarchical') {
    const templates = {
      hierarchical: {
        container: {
          padding: this.theme.spacing.sm
        },
        item: {
          padding: `${this.theme.spacing.sm}px ${this.theme.spacing.md}px`,
          margin: `${this.theme.spacing.xs}px 0`,
          borderRadius: this.theme.borderRadius.sm,
          cursor: 'pointer',
          transition: 'all 0.2s ease-in-out',
          display: 'flex',
          alignItems: 'center',
          fontSize: this.theme.typography.body2.fontSize
        },
        activeItem: {
          backgroundColor: this.theme.colors.primary,
          color: '#ffffff',
          fontWeight: 500
        },
        inactiveItem: {
          color: this.theme.colors.text.primary,
          '&:hover': {
            backgroundColor: this.hexToRgba(this.theme.colors.primary, 0.08)
          }
        }
      },
      breadcrumb: {
        container: {
          display: 'flex',
          alignItems: 'center',
          padding: `${this.theme.spacing.sm}px 0`,
          fontSize: this.theme.typography.body2.fontSize
        },
        item: {
          color: this.theme.colors.text.secondary,
          textDecoration: 'none',
          '&:hover': {
            color: this.theme.colors.primary
          }
        },
        activeItem: {
          color: this.theme.colors.text.primary,
          fontWeight: 500
        },
        separator: {
          margin: `0 ${this.theme.spacing.sm}px`,
          color: this.theme.colors.text.disabled
        }
      }
    };

    return templates[type] || templates.hierarchical;
  }

  /**
   * フォームテンプレート
   */
  getFormTemplate(layout = 'vertical') {
    const templates = {
      vertical: {
        container: {
          display: 'flex',
          flexDirection: 'column',
          gap: this.theme.spacing.md
        },
        field: {
          display: 'flex',
          flexDirection: 'column',
          gap: this.theme.spacing.xs
        },
        label: {
          fontSize: this.theme.typography.body2.fontSize,
          fontWeight: 500,
          color: this.theme.colors.text.primary
        },
        input: {
          padding: `${this.theme.spacing.sm}px ${this.theme.spacing.md}px`,
          border: `1px solid ${this.theme.colors.divider}`,
          borderRadius: this.theme.borderRadius.sm,
          fontSize: this.theme.typography.body1.fontSize,
          '&:focus': {
            outline: 'none',
            borderColor: this.theme.colors.primary,
            boxShadow: `0 0 0 2px ${this.hexToRgba(this.theme.colors.primary, 0.2)}`
          }
        }
      },
      horizontal: {
        container: {
          display: 'grid',
          gridTemplateColumns: '1fr 2fr',
          gap: this.theme.spacing.md,
          alignItems: 'center'
        },
        field: {
          display: 'contents'
        }
      }
    };

    return templates[layout];
  }

  /**
   * ボタンテンプレート
   */
  getButtonTemplate(variant = 'contained', size = 'medium', color = 'primary') {
    const sizes = {
      small: {
        padding: `${this.theme.spacing.xs}px ${this.theme.spacing.sm}px`,
        fontSize: this.theme.typography.caption.fontSize
      },
      medium: {
        padding: `${this.theme.spacing.sm}px ${this.theme.spacing.md}px`,
        fontSize: this.theme.typography.body2.fontSize
      },
      large: {
        padding: `${this.theme.spacing.md}px ${this.theme.spacing.lg}px`,
        fontSize: this.theme.typography.body1.fontSize
      }
    };

    const variants = {
      contained: {
        backgroundColor: this.theme.colors[color],
        color: '#ffffff',
        border: 'none',
        '&:hover': {
          backgroundColor: this.darkenColor(this.theme.colors[color], 0.1)
        }
      },
      outlined: {
        backgroundColor: 'transparent',
        color: this.theme.colors[color],
        border: `1px solid ${this.theme.colors[color]}`,
        '&:hover': {
          backgroundColor: this.hexToRgba(this.theme.colors[color], 0.08)
        }
      },
      text: {
        backgroundColor: 'transparent',
        color: this.theme.colors[color],
        border: 'none',
        '&:hover': {
          backgroundColor: this.hexToRgba(this.theme.colors[color], 0.08)
        }
      }
    };

    return {
      ...sizes[size],
      ...variants[variant],
      borderRadius: this.theme.borderRadius.sm,
      cursor: 'pointer',
      fontWeight: 500,
      transition: 'all 0.2s ease-in-out',
      '&:disabled': {
        opacity: 0.5,
        cursor: 'not-allowed'
      }
    };
  }

  /**
   * 色を暗くする
   */
  darkenColor(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent * 100);
    const R = (num >> 16) - amt;
    const G = (num >> 8 & 0x00FF) - amt;
    const B = (num & 0x0000FF) - amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }

  /**
   * アニメーションテンプレート
   */
  getAnimationTemplate(type = 'fadeIn') {
    const animations = {
      fadeIn: {
        opacity: 0,
        animation: 'fadeIn 0.3s ease-in-out forwards',
        '@keyframes fadeIn': {
          to: { opacity: 1 }
        }
      },
      slideIn: {
        transform: 'translateY(20px)',
        opacity: 0,
        animation: 'slideIn 0.3s ease-out forwards',
        '@keyframes slideIn': {
          to: { transform: 'translateY(0)', opacity: 1 }
        }
      },
      scaleIn: {
        transform: 'scale(0.95)',
        opacity: 0,
        animation: 'scaleIn 0.2s ease-out forwards',
        '@keyframes scaleIn': {
          to: { transform: 'scale(1)', opacity: 1 }
        }
      },
      hierarchyExpand: {
        maxHeight: 0,
        overflow: 'hidden',
        transition: 'max-height 0.3s ease-in-out',
        '&.expanded': {
          maxHeight: '1000px'
        }
      }
    };

    return animations[type];
  }

  /**
   * レスポンシブヘルパー
   */
  getResponsiveTemplate() {
    return {
      mobile: '@media (max-width: 768px)',
      tablet: '@media (min-width: 769px) and (max-width: 1024px)',
      desktop: '@media (min-width: 1025px)',
      mobileStyles: {
        sidebar: { display: 'none' },
        content: { marginLeft: 0 },
        hideOnMobile: { display: 'none' }
      }
    };
  }
}

// シングルトンインスタンス
export const templateEngine = new TemplateEngine();

// React Hooks
import { useMemo } from 'react';

export const useTemplate = (templateType, ...args) => {
  return useMemo(() => {
    const method = `get${templateType.charAt(0).toUpperCase() + templateType.slice(1)}Template`;
    if (typeof templateEngine[method] === 'function') {
      return templateEngine[method](...args);
    }
    return null;
  }, [templateType, JSON.stringify(args)]);
};

export const useTheme = () => {
  return useMemo(() => templateEngine.theme, []);
};

export const useHierarchyStyles = (level) => {
  return useMemo(() => {
    return templateEngine.hierarchyStyles[level] || templateEngine.hierarchyStyles[0];
  }, [level]);
};

export default TemplateEngine;