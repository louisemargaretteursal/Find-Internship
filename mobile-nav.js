/**
 * Mobile Navigation JavaScript
 * Handles mobile menu drawer and navigation
 */

document.addEventListener('DOMContentLoaded', function() {
  // Initialize mobile drawer
  initMobileDrawer();
  
  // Set active nav item based on current page
  setActiveNavItem();
});

function initMobileDrawer() {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  const drawerClose = document.getElementById('mobile-drawer-close');
  const drawerOverlay = document.getElementById('mobile-drawer');
  
  if (!menuBtn || !drawer) return;
  
  // Open drawer
  menuBtn.addEventListener('click', function() {
    drawer.classList.add('active');
    document.body.classList.add('drawer-open');
  });
  
  // Close drawer
  if (drawerClose) {
    drawerClose.addEventListener('click', function() {
      closeDrawer();
    });
  }
  
  // Close on overlay click
  drawerOverlay.addEventListener('click', function(e) {
    if (e.target === drawerOverlay) {
      closeDrawer();
    }
  });
  
  // Close on escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && drawer.classList.contains('active')) {
      closeDrawer();
    }
  });
  
  function closeDrawer() {
    drawer.classList.remove('active');
    document.body.classList.remove('drawer-open');
  }
}

function setActiveNavItem() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  
  // Mobile bottom nav
  const mobileNavItems = document.querySelectorAll('.mobile-nav-item');
  mobileNavItems.forEach(item => {
    const href = item.getAttribute('href');
    if (href && (href === currentPage || (currentPage === '' && href === 'index.html'))) {
      item.classList.add('active');
    }
  });
  
  // Mobile drawer menu
  const drawerItems = document.querySelectorAll('.mobile-drawer-menu a');
  drawerItems.forEach(item => {
    const href = item.getAttribute('href');
    if (href && (href === currentPage || (currentPage === '' && href === 'index.html'))) {
      item.classList.add('active');
    }
  });
}

// Update notification badge
function updateMobileNotificationBadge(count) {
  const badge = document.getElementById('mobile-notif-badge');
  if (badge) {
    if (count > 0) {
      badge.textContent = count > 99 ? '99+' : count;
      badge.style.display = 'block';
    } else {
      badge.style.display = 'none';
    }
  }
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
  window.updateMobileNotificationBadge = updateMobileNotificationBadge;
}
