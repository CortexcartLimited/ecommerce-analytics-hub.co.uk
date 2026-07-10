/**
 * Analytics Helper Module
 * Wrapper for GA4 event tracking with consent checks.
 * Only fires events if CookieConsent.hasConsented() === true.
 * Queues events fired before consent and replays them if consent is later granted.
 *
 * Requirements: 9.1, 9.2, 9.3
 */
var Analytics = (function () {
  'use strict';

  var _measurementId = 'G-G71F24LPGE';
  var _initialised = false;
  var _eventQueue = [];

  /**
   * Initialise GA4 with the given measurement ID.
   * Loads the gtag script if consent has already been granted.
   * Listens for the "cookieConsentGranted" custom event to replay queued events.
   * @param {string} measurementId - GA4 measurement ID (e.g. 'G-XXXXXXXXXX')
   */
  function init(measurementId) {
    if (measurementId) {
      _measurementId = measurementId;
    }

    // Listen for consent being granted later
    window.addEventListener('cookieConsentGranted', _onConsentGranted);

    // If consent is already granted, load GA4 immediately
    if (_hasConsent()) {
      _loadGA4();
    }

    _initialised = true;
  }

  /**
   * Track a custom event via GA4.
   * If consent is not yet granted, the event is queued for replay.
   * @param {string} eventName - The GA4 event name
   * @param {Object} [parameters] - Optional event parameters
   */
  function trackEvent(eventName, parameters) {
    var params = _buildParams(parameters);

    if (_hasConsent() && _isGA4Ready()) {
      window.gtag('event', eventName, params);
    } else {
      _eventQueue.push({ type: 'event', name: eventName, params: params });
    }
  }

  /**
   * Track a conversion event via GA4.
   * If consent is not yet granted, the conversion is queued for replay.
   * @param {string} conversionName - The GA4 conversion event name
   * @param {Object} [parameters] - Optional event parameters
   */
  function trackConversion(conversionName, parameters) {
    var params = _buildParams(parameters);

    if (_hasConsent() && _isGA4Ready()) {
      window.gtag('event', conversionName, params);
    } else {
      _eventQueue.push({ type: 'conversion', name: conversionName, params: params });
    }
  }

  /**
   * Check whether analytics tracking is currently enabled.
   * Returns true only if consent is granted and GA4 is loaded.
   * @returns {boolean}
   */
  function isEnabled() {
    return _hasConsent() && _isGA4Ready();
  }

  // --- Private helpers ---

  /**
   * Check if CookieConsent module reports consent granted.
   * @returns {boolean}
   */
  function _hasConsent() {
    return (
      typeof window.CookieConsent !== 'undefined' &&
      typeof window.CookieConsent.hasConsented === 'function' &&
      window.CookieConsent.hasConsented() === true
    );
  }

  /**
   * Check if the gtag function is available.
   * @returns {boolean}
   */
  function _isGA4Ready() {
    return typeof window.gtag === 'function';
  }

  /**
   * Load the GA4 script and initialise gtag.
   */
  function _loadGA4() {
    if (_isGA4Ready()) {
      return;
    }

    // Set up the dataLayer and gtag function
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', _measurementId);

    // Load the GA4 script tag
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + _measurementId;
    document.head.appendChild(script);
  }

  /**
   * Handler for the "cookieConsentGranted" custom event.
   * Loads GA4 and replays any queued events.
   */
  function _onConsentGranted() {
    _loadGA4();
    _replayQueue();
  }

  /**
   * Replay all queued events through gtag.
   */
  function _replayQueue() {
    if (!_isGA4Ready()) {
      return;
    }

    for (var i = 0; i < _eventQueue.length; i++) {
      var item = _eventQueue[i];
      window.gtag('event', item.name, item.params);
    }

    _eventQueue = [];
  }

  /**
   * Build a consistent parameter object, always including page_path.
   * @param {Object} [parameters] - Caller-provided parameters
   * @returns {Object} Merged parameters with page_path
   */
  function _buildParams(parameters) {
    var params = {};

    // Copy caller parameters
    if (parameters && typeof parameters === 'object') {
      for (var key in parameters) {
        if (parameters.hasOwnProperty(key)) {
          params[key] = parameters[key];
        }
      }
    }

    // Always include page_path
    params.page_path = window.location.pathname;

    return params;
  }

  // Public API
  return {
    init: init,
    trackEvent: trackEvent,
    trackConversion: trackConversion,
    isEnabled: isEnabled
  };
})();

// Auto-initialise when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    Analytics.init('G-G71F24LPGE');
  });
} else {
  Analytics.init('G-G71F24LPGE');
}
