// 🛠️ ToledoTalent Shared Utilities

/* ==================== NOTIFICATION DROPDOWN ==================== */
/**
 * Initialize notification dropdown toggle
 * Call this after DOM loads: initNotificationDropdown()
 */
export function initNotificationDropdown() {
  const notifBtn = document.querySelector('.notif-btn');
  const notifWrap = document.querySelector('.notif-wrap');

  if (notifBtn && notifWrap) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifWrap.classList.toggle('open');
    });

    // Close when clicking outside
    document.addEventListener('click', () => {
      notifWrap.classList.remove('open');
    });

    // Prevent closing when clicking inside dropdown
    const notifDropdown = notifWrap.querySelector('.notif-dropdown');
    if (notifDropdown) {
      notifDropdown.addEventListener('click', (e) => {
        e.stopPropagation();
      });
    }
  }
}

/* ==================== TAB SWITCHING ==================== */
/**
 * Initialize tab switching functionality
 * Usage: initTabs('.tab', '.tab-content')
 */
export function initTabs(tabSelector = '.tab', contentSelector = '.tab-content') {
  const tabs = document.querySelectorAll(tabSelector);
  const contents = document.querySelectorAll(contentSelector);

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      // Remove active from all
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));

      // Add active to clicked
      tab.classList.add('active');
      contents[index]?.classList.add('active');
    });
  });

  // Check URL params for initial tab (e.g., ?tab=signup)
  const urlParams = new URLSearchParams(window.location.search);
  const tabParam = urlParams.get('tab');
  
  if (tabParam) {
    const tabIndex = Array.from(tabs).findIndex(tab => 
      tab.textContent.toLowerCase().includes(tabParam.toLowerCase())
    );
    if (tabIndex !== -1) {
      tabs[tabIndex].click();
    }
  }
}

/* ==================== DATE FORMATTING ==================== */
/**
 * Format date to readable string
 * @param {string|Date} date - Date to format
 * @param {boolean} includeTime - Whether to include time
 * @returns {string} Formatted date
 */
export function formatDate(date, includeTime = false) {
  const d = new Date(date);
  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  };

  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }

  return d.toLocaleDateString('en-PH', options);
}

/**
 * Get relative time (e.g., "2 hours ago")
 * @param {string|Date} date - Date to compare
 * @returns {string} Relative time string
 */
export function getRelativeTime(date) {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now - past;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  
  return formatDate(date);
}

/* ==================== STATUS BADGE HELPER ==================== */
/**
 * Generate status badge HTML
 * @param {string} status - Status text
 * @returns {string} HTML string for badge
 */
export function statusBadge(status) {
  return `<span class="status-badge status-${status.toLowerCase()}">${status}</span>`;
}

/* ==================== FORM VALIDATION ==================== */
/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Whether email is valid
 */
export function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Validate password strength
 * @param {string} password - Password to validate
 * @returns {object} {valid: boolean, message: string}
 */
export function validatePassword(password) {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  return { valid: true, message: 'Password is strong' };
}

/* ==================== LOCAL STORAGE HELPERS ==================== */
/**
 * Save data to localStorage with error handling
 * @param {string} key - Storage key
 * @param {any} value - Value to store (will be JSON stringified)
 */
export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Storage save error:', error);
  }
}

/**
 * Get data from localStorage with error handling
 * @param {string} key - Storage key
 * @param {any} defaultValue - Default value if not found
 * @returns {any} Parsed value or default
 */
export function getFromStorage(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Storage get error:', error);
    return defaultValue;
  }
}

/* ==================== URL HELPERS ==================== */
/**
 * Get URL parameter value
 * @param {string} param - Parameter name
 * @returns {string|null} Parameter value
 */
export function getUrlParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}

/**
 * Update URL without page reload
 * @param {Object} params - Object with param key-value pairs
 */
export function updateUrlParams(params) {
  const url = new URL(window.location);
  Object.entries(params).forEach(([key, value]) => {
    if (value === null) {
      url.searchParams.delete(key);
    } else {
      url.searchParams.set(key, value);
    }
  });
  window.history.pushState({}, '', url);
}

/* ==================== ERROR DISPLAY ==================== */
/**
 * Show error message to user
 * @param {string} message - Error message
 * @param {HTMLElement} container - Container element (optional)
 */
export function showError(message, container = null) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.style.cssText = `
    background: #fee;
    color: #c00;
    padding: 1rem;
    border-radius: 8px;
    margin-bottom: 1rem;
    border: 1px solid #fcc;
  `;
  errorDiv.textContent = message;

  if (container) {
    container.insertBefore(errorDiv, container.firstChild);
  } else {
    document.body.insertBefore(errorDiv, document.body.firstChild);
  }

  // Auto-remove after 5 seconds
  setTimeout(() => errorDiv.remove(), 5000);
}

/**
 * Show success message to user
 * @param {string} message - Success message
 * @param {HTMLElement} container - Container element (optional)
 */
export function showSuccess(message, container = null) {
  const successDiv = document.createElement('div');
  successDiv.className = 'success-message';
  successDiv.style.cssText = `
    background: #f0fde0;
    color: #3a7a00;
    padding: 1rem;
    border-radius: 8px;
    margin-bottom: 1rem;
    border: 1px solid #c8f135;
  `;
  successDiv.textContent = message;

  if (container) {
    container.insertBefore(successDiv, container.firstChild);
  } else {
    document.body.insertBefore(successDiv, document.body.firstChild);
  }

  // Auto-remove after 5 seconds
  setTimeout(() => successDiv.remove(), 5000);
}

/* ==================== DEBOUNCE ==================== */
/**
 * Debounce function to limit execution rate
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/* ==================== ARRAY HELPERS ==================== */
/**
 * Remove duplicates from array
 * @param {Array} array - Array to deduplicate
 * @returns {Array} Array without duplicates
 */
export function removeDuplicates(array) {
  return [...new Set(array)];
}

/**
 * Chunk array into smaller arrays
 * @param {Array} array - Array to chunk
 * @param {number} size - Chunk size
 * @returns {Array} Array of chunks
 */
export function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/* ==================== STRING HELPERS ==================== */
/**
 * Truncate string to max length
 * @param {string} str - String to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated string
 */
export function truncate(str, maxLength = 50) {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength) + '...';
}

/**
 * Capitalize first letter of string
 * @param {string} str - String to capitalize
 * @returns {string} Capitalized string
 */
export function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/* ==================== LOADING INDICATOR ==================== */
/**
 * Show loading spinner
 * @param {HTMLElement} element - Element to show spinner in
 */
export function showLoading(element) {
  const spinner = document.createElement('div');
  spinner.className = 'loading-spinner';
  spinner.style.cssText = `
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 2rem;
  `;
  spinner.innerHTML = `
    <div style="
      border: 3px solid #f3f3f3;
      border-top: 3px solid #c8f135;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
    "></div>
  `;
  
  // Add spin animation if not exists
  if (!document.getElementById('spin-animation')) {
    const style = document.createElement('style');
    style.id = 'spin-animation';
    style.textContent = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
  }

  element.innerHTML = '';
  element.appendChild(spinner);
}

/**
 * Hide loading spinner
 * @param {HTMLElement} element - Element containing spinner
 */
export function hideLoading(element) {
  const spinner = element.querySelector('.loading-spinner');
  if (spinner) spinner.remove();
}
