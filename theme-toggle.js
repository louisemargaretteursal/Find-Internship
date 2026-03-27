/**
 * ToledoTalent - Theme Toggle
 * Dark mode / Light mode switcher
 */

class ThemeToggle {
  constructor() {
    this.themeKey = 'toledo-talent-theme';
    this.currentTheme = this.getStoredTheme() || 'light';
    this.init();
  }
  
  init() {
    // Set initial theme
    this.applyTheme(this.currentTheme);
    
    // Create toggle button if it doesn't exist
    if (!document.querySelector('.theme-toggle-btn')) {
      this.createToggleButton();
    }
  }
  
  getStoredTheme() {
    return localStorage.getItem(this.themeKey);
  }
  
  setStoredTheme(theme) {
    localStorage.setItem(this.themeKey, theme);
  }
  
  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.currentTheme = theme;
    this.setStoredTheme(theme);
    
    // Update button icon if it exists
    const btn = document.querySelector('.theme-toggle-btn');
    if (btn) {
      btn.innerHTML = this.getIcon(theme);
      btn.setAttribute('aria-label', `Switch to ${theme === 'light' ? 'dark' : 'light'} mode`);
    }
  }
  
  toggle() {
    const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.applyTheme(newTheme);
    
    // Show toast notification
    if (window.toast) {
      window.toast.info(`${newTheme === 'dark' ? '🌙' : '☀️'} Switched to ${newTheme} mode`, 2000);
    }
  }
  
  getIcon(theme) {
    if (theme === 'light') {
      // Moon icon for dark mode
      return `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
        </svg>
      `;
    } else {
      // Sun icon for light mode
      return `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="12" r="5"/>
          <line x1="12" y1="1" x2="12" y2="3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="12" y1="21" x2="12" y2="23" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="1" y1="12" x2="3" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="21" y1="12" x2="23" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    }
  }
  
  createToggleButton() {
    const btn = document.createElement('button');
    btn.className = 'theme-toggle-btn';
    btn.setAttribute('aria-label', `Switch to ${this.currentTheme === 'light' ? 'dark' : 'light'} mode`);
    btn.innerHTML = this.getIcon(this.currentTheme);
    
    // Add styles
    if (!document.querySelector('#theme-toggle-styles')) {
      const style = document.createElement('style');
      style.id = 'theme-toggle-styles';
      style.textContent = `
        .theme-toggle-btn {
          position: fixed;
          bottom: 2rem;
          right: 2rem;
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: var(--primary);
          border: none;
          box-shadow: var(--shadow-xl);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: var(--transition-smooth);
          z-index: var(--z-fixed);
          color: var(--gray-900);
        }
        
        .theme-toggle-btn:hover {
          transform: scale(1.1) rotate(15deg);
          box-shadow: var(--shadow-brand);
        }
        
        .theme-toggle-btn:active {
          transform: scale(0.95);
        }
        
        .theme-toggle-btn svg {
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
        }
        
        @media (max-width: 768px) {
          .theme-toggle-btn {
            bottom: 5rem;
            width: 48px;
            height: 48px;
          }
        }
      `;
      document.head.appendChild(style);
    }
    
    btn.addEventListener('click', () => this.toggle());
    
    // Add to page
    document.body.appendChild(btn);
  }
}

// Initialize theme toggle
let themeToggle;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    themeToggle = new ThemeToggle();
  });
} else {
  themeToggle = new ThemeToggle();
}

// Export for external use
window.ThemeToggle = ThemeToggle;
window.themeToggle = themeToggle;
