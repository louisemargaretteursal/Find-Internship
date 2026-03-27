/**
 * ToledoTalent - Animation Utilities
 * Micro-interactions and visual enhancements
 */

// ========== NUMBER COUNTER ANIMATION ==========
function animateNumber(element, targetValue, duration = 1000, formatFn = null) {
  const startValue = 0;
  const startTime = performance.now();
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Easing function (ease-out cubic)
    const easedProgress = 1 - Math.pow(1 - progress, 3);
    const currentValue = Math.floor(startValue + (targetValue - startValue) * easedProgress);
    
    element.textContent = formatFn ? formatFn(currentValue) : currentValue;
    
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      element.textContent = formatFn ? formatFn(targetValue) : targetValue;
    }
  }
  
  requestAnimationFrame(update);
}

// Animate numbers when they come into view
function setupCounterAnimations() {
  const counters = document.querySelectorAll('[data-counter]');
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !entry.target.dataset.animated) {
        const target = parseInt(entry.target.dataset.counter);
        const format = entry.target.dataset.format;
        
        let formatter = null;
        if (format === 'percent') {
          formatter = (val) => val + '%';
        } else if (format === 'plus') {
          formatter = (val) => val + '+';
        }
        
        animateNumber(entry.target, target, 1500, formatter);
        entry.target.dataset.animated = 'true';
      }
    });
  }, { threshold: 0.5 });
  
  counters.forEach(counter => observer.observe(counter));
}

// ========== TOAST NOTIFICATIONS ==========
class ToastManager {
  constructor() {
    this.container = null;
    this.init();
  }
  
  init() {
    if (!document.querySelector('.toast-container')) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    } else {
      this.container = document.querySelector('.toast-container');
    }
  }
  
  show(message, type = 'info', duration = 4000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };
    
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || icons.info}</span>
      <div class="toast-content">
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" aria-label="Close">×</button>
    `;
    
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => this.dismiss(toast));
    
    this.container.appendChild(toast);
    
    if (duration > 0) {
      setTimeout(() => this.dismiss(toast), duration);
    }
    
    return toast;
  }
  
  dismiss(toast) {
    toast.classList.add('toast-exit');
    setTimeout(() => {
      if (toast.parentElement) {
        toast.parentElement.removeChild(toast);
      }
    }, 300);
  }
  
  success(message, duration) {
    return this.show(message, 'success', duration);
  }
  
  error(message, duration) {
    return this.show(message, 'error', duration);
  }
  
  warning(message, duration) {
    return this.show(message, 'warning', duration);
  }
  
  info(message, duration) {
    return this.show(message, 'info', duration);
  }
}

// Create global toast instance
window.toast = new ToastManager();

// ========== STAGGER ANIMATIONS ==========
function setupStaggerAnimations() {
  const staggerGroups = document.querySelectorAll('[data-stagger]');
  
  staggerGroups.forEach(group => {
    const children = Array.from(group.children);
    const delay = parseInt(group.dataset.staggerDelay) || 100;
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          children.forEach((child, index) => {
            setTimeout(() => {
              child.style.animation = 'slideUp 0.5s ease-out forwards';
              child.style.opacity = '0';
              setTimeout(() => {
                child.style.opacity = '1';
              }, 10);
            }, index * delay);
          });
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    
    observer.observe(group);
  });
}

// ========== SCROLL NAVBAR EFFECT ==========
function setupScrollNav() {
  const nav = document.querySelector('nav');
  if (!nav) return;
  
  let lastScroll = 0;
  
  window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll > 50) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
    
    lastScroll = currentScroll;
  });
}

// ========== RIPPLE EFFECT FOR BUTTONS ==========
function createRipple(event) {
  const button = event.currentTarget;
  
  // Don't add ripple if button is disabled
  if (button.disabled || button.classList.contains('no-ripple')) return;
  
  const circle = document.createElement('span');
  const diameter = Math.max(button.clientWidth, button.clientHeight);
  const radius = diameter / 2;
  
  const rect = button.getBoundingClientRect();
  circle.style.width = circle.style.height = `${diameter}px`;
  circle.style.left = `${event.clientX - rect.left - radius}px`;
  circle.style.top = `${event.clientY - rect.top - radius}px`;
  circle.classList.add('ripple');
  
  const ripple = button.getElementsByClassName('ripple')[0];
  if (ripple) {
    ripple.remove();
  }
  
  button.appendChild(circle);
}

function setupRippleEffect() {
  // Add ripple CSS if not exists
  if (!document.querySelector('#ripple-styles')) {
    const style = document.createElement('style');
    style.id = 'ripple-styles';
    style.textContent = `
      .btn, button, [role="button"] {
        position: relative;
        overflow: hidden;
      }
      
      .ripple {
        position: absolute;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.5);
        transform: scale(0);
        animation: ripple-animation 0.6s ease-out;
        pointer-events: none;
      }
      
      @keyframes ripple-animation {
        to {
          transform: scale(4);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);
  }
  
  // Add click listeners to all buttons
  const buttons = document.querySelectorAll('.btn, button:not([data-no-ripple]), [role="button"]');
  buttons.forEach(button => {
    button.addEventListener('click', createRipple);
  });
}

// ========== LOADING SKELETON ==========
function showSkeleton(container, count = 3) {
  container.innerHTML = Array(count).fill(0).map(() => `
    <div class="skeleton skeleton-card"></div>
  `).join('');
}

function showTextSkeleton(container, lines = 3) {
  container.innerHTML = Array(lines).fill(0).map((_, i) => {
    const widthClass = i === lines - 1 ? 'skeleton-text-short' : '';
    return `<div class="skeleton skeleton-text ${widthClass}"></div>`;
  }).join('');
}

// ========== ENHANCED LOADING STATES ==========
function setButtonLoading(button, loading = true) {
  if (loading) {
    button.dataset.originalText = button.textContent;
    button.classList.add('btn-loading');
    button.disabled = true;
  } else {
    button.classList.remove('btn-loading');
    button.disabled = false;
    if (button.dataset.originalText) {
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
  }
}

// ========== INITIALIZE ALL ANIMATIONS ==========
function initAnimations() {
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  
  function init() {
    setupCounterAnimations();
    setupStaggerAnimations();
    setupScrollNav();
    setupRippleEffect();
    
    console.log('✨ ToledoTalent animations initialized');
  }
}

// Auto-initialize
initAnimations();

// Export for use in other scripts
window.ToledoAnimations = {
  animateNumber,
  toast: window.toast,
  showSkeleton,
  showTextSkeleton,
  setButtonLoading,
  createRipple
};
