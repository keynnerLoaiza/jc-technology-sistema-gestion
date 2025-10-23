// config.js - Optimized dynamic configuration
const CONFIG = {
  API_URL: "http://localhost:3001",
  APP_NAME: "J&C Technology",
  VERSION: "2.1.0",
  
  // Dynamic feature detection with error handling
  FEATURES: {
    REAL_TIME_NOTIFICATIONS: (() => {
      try {
        return typeof navigator !== 'undefined' ? navigator.onLine : false;
      } catch {
        return false;
      }
    })(),
    ADVANCED_PERMISSIONS: (() => {
      try {
        return localStorage.getItem('userRole') === 'admin';
      } catch {
        return false;
      }
    })(),
    FILE_UPLOAD: typeof window !== 'undefined' && 'File' in window && 'FileReader' in window,
    GEO_SECURITY: typeof navigator !== 'undefined' && 'geolocation' in navigator
  },
  
  // Responsive UI configuration with error handling
  UI: {
    THEME: (() => {
      try {
        return localStorage.getItem('theme') || 'default';
      } catch {
        return 'default';
      }
    })(),
    SIDEBAR_COLLAPSED: typeof window !== 'undefined' ? window.innerWidth < 768 : false,
    ITEMS_PER_PAGE: typeof window !== 'undefined' ? (window.innerWidth < 768 ? 5 : 10) : 10,
    ANIMATION_DURATION: (() => {
      try {
        return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion)').matches ? 0 : 300;
      } catch {
        return 300;
      }
    })()
  },
  
  // Dynamic upload settings with fallbacks
  UPLOAD: {
    MAX_FILE_SIZE: (() => {
      try {
        return typeof navigator !== 'undefined' && navigator.connection?.effectiveType === '4g' ? 
               50 * 1024 * 1024 : 10 * 1024 * 1024;
      } catch {
        return 10 * 1024 * 1024;
      }
    })(),
    ALLOWED_TYPES: ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif', 'txt', 'csv'],
    MAX_FILES: (() => {
      try {
        return typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 4 ? 10 : 5;
      } catch {
        return 5;
      }
    })()
  },
  
  // Performance settings
  PERFORMANCE: {
    DEBOUNCE_DELAY: 300,
    CACHE_DURATION: 5 * 60 * 1000, // 5 minutes
    RETRY_ATTEMPTS: 3
  }
};

// Dynamic configuration updates with error handling
if (typeof window !== 'undefined') {
  const updateUIConfig = () => {
    try {
      CONFIG.UI.SIDEBAR_COLLAPSED = window.innerWidth < 768;
      CONFIG.UI.ITEMS_PER_PAGE = window.innerWidth < 768 ? 5 : 10;
    } catch (error) {
      console.warn('Error updating UI config:', error);
    }
  };

  const updateNetworkConfig = (isOnline) => {
    try {
      CONFIG.FEATURES.REAL_TIME_NOTIFICATIONS = isOnline;
    } catch (error) {
      console.warn('Error updating network config:', error);
    }
  };

  window.addEventListener('resize', updateUIConfig);
  window.addEventListener('online', () => updateNetworkConfig(true));
  window.addEventListener('offline', () => updateNetworkConfig(false));
}
