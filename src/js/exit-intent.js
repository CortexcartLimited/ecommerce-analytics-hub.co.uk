/**
 * Exit-Intent Module
 * Detects when a visitor moves their cursor toward the top of the viewport (exit intent)
 * and displays a Bootstrap 5 modal with a value offer.
 *
 * Behaviour:
 * - Only activates on desktop devices (hover-capable)
 * - Delays listener activation for 5 seconds after page load
 * - Triggers at most once per page load and once per session
 * - Fires an analytics event on display
 *
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */
var ExitIntent = (function () {
  'use strict';

  var STORAGE_KEY = 'exitIntentShown';
  var ACTIVATION_DELAY = 5000; // 5 seconds

  var modalElement = null;
  var modalInstance = null;
  var triggered = false;
  var listenerActive = false;

  /**
   * Check if the device supports hover (i.e. is not a touch-only mobile device).
   * @returns {boolean} true if hover is NOT supported (mobile/touch device)
   */
  function isMobileDevice() {
    return window.matchMedia('(hover: none)').matches;
  }

  /**
   * Check if the exit-intent popup has already been shown this session.
   * @returns {boolean}
   */
  function hasBeenShown() {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === 'true';
    } catch (e) {
      // sessionStorage may be unavailable (private browsing, etc.)
      return false;
    }
  }

  /**
   * Mark the exit-intent as shown for this session.
   */
  function markAsShown() {
    try {
      sessionStorage.setItem(STORAGE_KEY, 'true');
    } catch (e) {
      // Silently fail if sessionStorage is unavailable
    }
  }

  /**
   * Handle the mouseout event to detect exit intent.
   * @param {MouseEvent} e
   */
  function handleMouseOut(e) {
    // Only trigger if cursor leaves through the top of the viewport
    if (e.clientY < 0 && !triggered) {
      showModal();
    }
  }

  /**
   * Show the exit-intent modal and fire the analytics event.
   */
  function showModal() {
    if (triggered || hasBeenShown() || !modalElement) {
      return;
    }

    triggered = true;
    markAsShown();
    removeListener();

    // Create and show the Bootstrap modal
    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
      modalInstance = new bootstrap.Modal(modalElement);
      modalInstance.show();
    }

    // Fire analytics event
    if (typeof Analytics !== 'undefined' && Analytics.trackEvent) {
      Analytics.trackEvent('exit_intent_shown', {});
    }
  }

  /**
   * Dismiss the modal programmatically.
   */
  function dismiss() {
    if (modalInstance) {
      modalInstance.hide();
    }
  }

  /**
   * Attach the mouseout listener to the document.
   */
  function attachListener() {
    if (!listenerActive) {
      document.addEventListener('mouseout', handleMouseOut);
      listenerActive = true;
    }
  }

  /**
   * Remove the mouseout listener from the document.
   */
  function removeListener() {
    if (listenerActive) {
      document.removeEventListener('mouseout', handleMouseOut);
      listenerActive = false;
    }
  }

  /**
   * Initialise the exit-intent module.
   * @param {string} [modalSelector] - CSS selector for the modal element. Defaults to '#exitIntentModal'.
   * @param {object} [options] - Optional configuration.
   * @param {number} [options.delay] - Activation delay in ms. Defaults to 5000.
   */
  function init(modalSelector, options) {
    var selector = modalSelector || '#exitIntentModal';
    var opts = options || {};
    var delay = typeof opts.delay === 'number' ? opts.delay : ACTIVATION_DELAY;

    // Do not activate on mobile/touch devices
    if (isMobileDevice()) {
      return;
    }

    // Do not activate if already shown this session
    if (hasBeenShown()) {
      return;
    }

    modalElement = document.querySelector(selector);

    if (!modalElement) {
      return;
    }

    // Delay activation to avoid accidental triggers on page load
    setTimeout(function () {
      // Re-check in case conditions changed during the delay
      if (!triggered && !hasBeenShown()) {
        attachListener();
      }
    }, delay);
  }

  // Public API
  return {
    init: init,
    hasBeenShown: hasBeenShown,
    dismiss: dismiss
  };
})();

// Auto-initialise when the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    ExitIntent.init();
  });
} else {
  ExitIntent.init();
}
