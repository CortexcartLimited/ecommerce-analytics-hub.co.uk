/**
 * Cookie Consent Module
 * Manages cookie consent banner and conditionally loads GA4 tracking.
 * Compliant with UK ICO cookie regulations.
 *
 * Public API:
 *   CookieConsent.init(bannerSelector)
 *   CookieConsent.hasConsented() → boolean
 *   CookieConsent.accept()
 *   CookieConsent.reject()
 */
var CookieConsent = (function () {
  'use strict';

  var STORAGE_KEY = 'cookieConsent';
  var GA4_MEASUREMENT_ID = 'G-G71F24LPGE';

  var bannerEl = null;
  var acceptBtn = null;
  var rejectBtn = null;
  var initialised = false;

  /**
   * Initialise the cookie consent module.
   * @param {string} [bannerSelector] - CSS selector for the banner element (defaults to '#cookieConsentBanner')
   */
  function init(bannerSelector) {
    if (initialised) return;

    var selector = bannerSelector || '#cookieConsentBanner';
    bannerEl = document.querySelector(selector);

    if (!bannerEl) return;

    acceptBtn = document.getElementById('cookieAccept');
    rejectBtn = document.getElementById('cookieReject');

    var storedPreference = getStoredPreference();

    if (!storedPreference) {
      showBanner();
    } else if (storedPreference === 'accepted') {
      loadGA4();
    }

    if (acceptBtn) {
      acceptBtn.addEventListener('click', accept);
    }

    if (rejectBtn) {
      rejectBtn.addEventListener('click', reject);
    }

    initialised = true;
  }

  /**
   * Check whether the user has granted cookie consent.
   * @returns {boolean} True if consent was accepted, false otherwise.
   */
  function hasConsented() {
    return getStoredPreference() === 'accepted';
  }

  /**
   * Accept cookies programmatically.
   * Stores preference, hides banner, loads GA4, dispatches event.
   */
  function accept() {
    storePreference('accepted');
    hideBanner();
    loadGA4();
    dispatchEvent('cookieConsentGranted');
  }

  /**
   * Reject cookies programmatically.
   * Stores preference, hides banner, dispatches event.
   */
  function reject() {
    storePreference('rejected');
    hideBanner();
    dispatchEvent('cookieConsentRejected');
  }

  // --- Private helpers ---

  function getStoredPreference() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      // localStorage unavailable — treat as no preference
      return null;
    }
  }

  function storePreference(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (e) {
      // Silently fail if storage unavailable
    }
  }

  function showBanner() {
    if (bannerEl) {
      bannerEl.style.display = 'block';
    }
  }

  function hideBanner() {
    if (bannerEl) {
      bannerEl.style.display = 'none';
    }
  }

  function loadGA4() {
    // Prevent loading multiple times
    if (document.getElementById('ga4-script')) return;

    var script = document.createElement('script');
    script.id = 'ga4-script';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_MEASUREMENT_ID;
    document.head.appendChild(script);

    // Initialise gtag once the script loads
    script.onload = function () {
      window.dataLayer = window.dataLayer || [];
      function gtag() { window.dataLayer.push(arguments); }
      window.gtag = gtag;
      gtag('js', new Date());
      gtag('config', GA4_MEASUREMENT_ID);
    };
  }

  function dispatchEvent(eventName) {
    var event;
    if (typeof CustomEvent === 'function') {
      event = new CustomEvent(eventName, { bubbles: true });
    } else {
      // IE11 fallback
      event = document.createEvent('CustomEvent');
      event.initCustomEvent(eventName, true, false, null);
    }
    document.dispatchEvent(event);
  }

  // Public API
  return {
    init: init,
    hasConsented: hasConsented,
    accept: accept,
    reject: reject
  };
})();

// Auto-initialise when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    CookieConsent.init();
  });
} else {
  CookieConsent.init();
}
