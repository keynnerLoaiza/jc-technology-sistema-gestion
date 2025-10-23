// frontend/js/utils/security.js - Utilidades de seguridad frontend
class FrontendSecurity {
  static sanitizeHTML(input) {
    if (typeof input !== 'string') return input;
    
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
  }

  static validateInput(input, type) {
    const validators = {
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      username: /^[a-zA-Z0-9_]{3,50}$/,
      password: /^.{3,}$/,
      projectName: /^.{3,100}$/,
      numeric: /^\d+$/
    };

    return validators[type] ? validators[type].test(input) : false;
  }

  static createSecureElement(tag, content, attributes = {}) {
    const element = document.createElement(tag);
    
    if (content) {
      element.textContent = content;
    }
    
    for (const [key, value] of Object.entries(attributes)) {
      if (key.startsWith('on')) continue;
      element.setAttribute(key, this.sanitizeHTML(value));
    }
    
    return element;
  }

  static secureAjax(url, options = {}) {
    const secureOptions = {
      ...options,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...options.headers
      }
    };

    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    if (csrfToken && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(options.method?.toUpperCase())) {
      secureOptions.headers['X-CSRF-Token'] = csrfToken;
    }

    return fetch(url, secureOptions);
  }
}

window.FrontendSecurity = FrontendSecurity;