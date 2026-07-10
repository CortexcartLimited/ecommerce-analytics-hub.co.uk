/**
 * Performance Monitor
 *
 * Client-side script that collects Core Web Vitals (LCP, FID, CLS, INP, TTFB)
 * using the web-vitals library and reports metrics via navigator.sendBeacon.
 *
 * Design constraints:
 * - Total compressed size < 2KB
 * - Loads web-vitals library asynchronously
 * - Degrades silently if web-vitals fails to load
 * - Falls back to XMLHttpRequest if sendBeacon is unavailable
 * - Includes connection type when Network Information API is available
 *
 * @module src/js/performance-monitor
 * @see Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
 */

(function () {
  'use strict';

  var ENDPOINT = '/api/metrics';
  var CDN_URL = 'https://unpkg.com/web-vitals@4/dist/web-vitals.attribution.iife.global.js';
  var queue = [];

  function getConnectionType() {
    try {
      var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      return conn ? conn.effectiveType || null : null;
    } catch (e) {
      return null;
    }
  }

  function handleMetric(metric) {
    queue.push({
      name: metric.name,
      value: metric.value,
      navigationType: metric.navigationType || 'navigate',
      url: location.href,
      connectionType: getConnectionType(),
      timestamp: Date.now()
    });
  }

  function sendMetrics() {
    if (!queue.length) return;
    var payload = JSON.stringify(queue);
    queue = [];
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, payload);
      } else {
        var xhr = new XMLHttpRequest();
        xhr.open('POST', ENDPOINT, false);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.send(payload);
      }
    } catch (e) {
      // Silent degradation
    }
  }

  function initPerformanceMonitor() {
    try {
      var script = document.createElement('script');
      script.src = CDN_URL;
      script.async = true;
      script.onload = function () {
        try {
          var wv = window.webVitals;
          if (!wv) return;
          wv.onLCP(handleMetric);
          wv.onFID(handleMetric);
          wv.onCLS(handleMetric);
          wv.onINP(handleMetric);
          wv.onTTFB(handleMetric);
        } catch (e) {
          // Silent degradation
        }
      };
      script.onerror = function () {
        // Silent degradation — web-vitals failed to load
      };
      document.head.appendChild(script);

      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          sendMetrics();
        }
      });
    } catch (e) {
      // Silent degradation
    }
  }

  initPerformanceMonitor();

  // Export for testing in Node environment
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      initPerformanceMonitor: initPerformanceMonitor,
      handleMetric: handleMetric,
      sendMetrics: sendMetrics,
      getQueue: function () { return queue; },
      getConnectionType: getConnectionType,
      ENDPOINT: ENDPOINT
    };
  }
})();
