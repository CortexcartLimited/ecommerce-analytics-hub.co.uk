/**
 * Unit tests for the Performance Monitor module.
 * Validates Requirements 8.1, 8.4, 8.5, 8.6
 */

'use strict';

describe('Performance Monitor', () => {
  let monitor;

  beforeEach(() => {
    // Mock browser globals
    global.location = { href: 'https://ecommerce-analytics-hub.co.uk/test' };
    global.navigator = {
      connection: { effectiveType: '4g' },
      sendBeacon: jest.fn(() => true)
    };
    global.document = {
      createElement: jest.fn(() => ({
        async: false,
        src: '',
        onload: null,
        onerror: null
      })),
      head: { appendChild: jest.fn() },
      addEventListener: jest.fn(),
      visibilityState: 'visible'
    };
    global.window = {};
    global.XMLHttpRequest = jest.fn(() => ({
      open: jest.fn(),
      setRequestHeader: jest.fn(),
      send: jest.fn()
    }));
    global.Date.now = jest.fn(() => 1700000000000);

    jest.resetModules();
    monitor = require('../../src/js/performance-monitor');
  });

  afterEach(() => {
    delete global.location;
    delete global.navigator;
    delete global.document;
    delete global.window;
    delete global.XMLHttpRequest;
  });

  describe('Requirement 8.1: All 5 metric types are measured', () => {
    test('initPerformanceMonitor registers handlers for LCP, FID, CLS, INP, and TTFB', () => {
      // The script element's onload callback should invoke all 5 web-vitals functions
      const onLCP = jest.fn();
      const onFID = jest.fn();
      const onCLS = jest.fn();
      const onINP = jest.fn();
      const onTTFB = jest.fn();

      global.window.webVitals = { onLCP, onFID, onCLS, onINP, onTTFB };

      // Get the script element created during module load
      const scriptEl = global.document.createElement.mock.results[0].value;

      // Simulate the web-vitals library loading successfully
      scriptEl.onload();

      expect(onLCP).toHaveBeenCalledWith(monitor.handleMetric);
      expect(onFID).toHaveBeenCalledWith(monitor.handleMetric);
      expect(onCLS).toHaveBeenCalledWith(monitor.handleMetric);
      expect(onINP).toHaveBeenCalledWith(monitor.handleMetric);
      expect(onTTFB).toHaveBeenCalledWith(monitor.handleMetric);
    });

    test('handleMetric correctly enqueues each metric type', () => {
      const metricNames = ['LCP', 'FID', 'CLS', 'INP', 'TTFB'];

      metricNames.forEach((name, i) => {
        monitor.handleMetric({ name, value: i * 100, navigationType: 'navigate' });
      });

      const queue = monitor.getQueue();
      expect(queue).toHaveLength(5);

      metricNames.forEach((name, i) => {
        expect(queue[i].name).toBe(name);
        expect(queue[i].value).toBe(i * 100);
      });
    });
  });

  describe('Requirement 8.4: sendBeacon usage', () => {
    test('sendMetrics uses navigator.sendBeacon to dispatch the payload', () => {
      monitor.handleMetric({ name: 'LCP', value: 1500, navigationType: 'navigate' });
      monitor.sendMetrics();

      expect(global.navigator.sendBeacon).toHaveBeenCalledTimes(1);
      expect(global.navigator.sendBeacon).toHaveBeenCalledWith(
        monitor.ENDPOINT,
        expect.any(String)
      );
    });

    test('sendBeacon payload contains the queued metric data as JSON', () => {
      monitor.handleMetric({ name: 'CLS', value: 0.05, navigationType: 'navigate' });
      monitor.sendMetrics();

      const payload = JSON.parse(global.navigator.sendBeacon.mock.calls[0][1]);
      expect(payload).toHaveLength(1);
      expect(payload[0].name).toBe('CLS');
      expect(payload[0].value).toBe(0.05);
    });

    test('sendMetrics clears the queue after sending', () => {
      monitor.handleMetric({ name: 'TTFB', value: 200, navigationType: 'navigate' });
      monitor.sendMetrics();

      expect(monitor.getQueue()).toHaveLength(0);
    });

    test('sendMetrics does nothing when the queue is empty', () => {
      monitor.sendMetrics();
      expect(global.navigator.sendBeacon).not.toHaveBeenCalled();
    });

    test('sendMetrics falls back to XMLHttpRequest when sendBeacon is unavailable', () => {
      delete global.navigator.sendBeacon;

      const xhrMock = {
        open: jest.fn(),
        setRequestHeader: jest.fn(),
        send: jest.fn()
      };
      global.XMLHttpRequest = jest.fn(() => xhrMock);

      // Re-require with fresh module to pick up the navigator without sendBeacon
      jest.resetModules();
      const freshMonitor = require('../../src/js/performance-monitor');
      freshMonitor.handleMetric({ name: 'LCP', value: 1200, navigationType: 'navigate' });
      freshMonitor.sendMetrics();

      expect(xhrMock.open).toHaveBeenCalledWith('POST', freshMonitor.ENDPOINT, false);
      expect(xhrMock.setRequestHeader).toHaveBeenCalledWith('Content-Type', 'application/json');
      expect(xhrMock.send).toHaveBeenCalledWith(expect.any(String));
    });

    test('metrics are sent on visibilitychange to hidden', () => {
      // Verify that a visibilitychange listener is registered
      expect(global.document.addEventListener).toHaveBeenCalledWith(
        'visibilitychange',
        expect.any(Function)
      );

      // Enqueue a metric and simulate page becoming hidden
      monitor.handleMetric({ name: 'INP', value: 150, navigationType: 'navigate' });

      const visibilityHandler = global.document.addEventListener.mock.calls.find(
        call => call[0] === 'visibilitychange'
      )[1];

      global.document.visibilityState = 'hidden';
      visibilityHandler();

      expect(global.navigator.sendBeacon).toHaveBeenCalledTimes(1);
    });
  });

  describe('Requirement 8.5: Graceful degradation when web-vitals fails', () => {
    test('does not throw when script.onerror fires', () => {
      const scriptEl = global.document.createElement.mock.results[0].value;

      // Simulate the web-vitals library failing to load
      expect(() => {
        scriptEl.onerror();
      }).not.toThrow();
    });

    test('does not produce console errors when web-vitals fails', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error');

      const scriptEl = global.document.createElement.mock.results[0].value;
      scriptEl.onerror();

      expect(consoleErrorSpy).not.toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    test('does not throw when webVitals global is undefined on load', () => {
      global.window.webVitals = undefined;
      const scriptEl = global.document.createElement.mock.results[0].value;

      expect(() => {
        scriptEl.onload();
      }).not.toThrow();
    });

    test('does not throw when webVitals methods throw errors', () => {
      global.window.webVitals = {
        onLCP: () => { throw new Error('broken'); },
        onFID: jest.fn(),
        onCLS: jest.fn(),
        onINP: jest.fn(),
        onTTFB: jest.fn()
      };

      const scriptEl = global.document.createElement.mock.results[0].value;

      // The onload wraps everything in try-catch, so this shouldn't throw
      expect(() => {
        scriptEl.onload();
      }).not.toThrow();
    });
  });

  describe('Requirement 8.6: Connection type inclusion', () => {
    test('includes connectionType when Network Information API is available', () => {
      global.navigator.connection = { effectiveType: '4g' };
      monitor.handleMetric({ name: 'LCP', value: 1200, navigationType: 'navigate' });

      const queue = monitor.getQueue();
      expect(queue[0].connectionType).toBe('4g');
    });

    test('returns null when navigator.connection is undefined', () => {
      global.navigator.connection = undefined;

      jest.resetModules();
      const freshMonitor = require('../../src/js/performance-monitor');
      freshMonitor.handleMetric({ name: 'LCP', value: 1200, navigationType: 'navigate' });

      const queue = freshMonitor.getQueue();
      expect(queue[0].connectionType).toBeNull();
    });

    test('returns null when navigator.connection.effectiveType is missing', () => {
      global.navigator.connection = {};

      jest.resetModules();
      const freshMonitor = require('../../src/js/performance-monitor');
      freshMonitor.handleMetric({ name: 'LCP', value: 1200, navigationType: 'navigate' });

      const queue = freshMonitor.getQueue();
      expect(queue[0].connectionType).toBeNull();
    });

    test('handles mozConnection and webkitConnection variants', () => {
      // Test mozConnection
      delete global.navigator.connection;
      global.navigator.mozConnection = { effectiveType: '3g' };

      jest.resetModules();
      let freshMonitor = require('../../src/js/performance-monitor');
      freshMonitor.handleMetric({ name: 'FID', value: 50, navigationType: 'navigate' });
      expect(freshMonitor.getQueue()[0].connectionType).toBe('3g');

      // Test webkitConnection
      delete global.navigator.mozConnection;
      global.navigator.webkitConnection = { effectiveType: '2g' };

      jest.resetModules();
      freshMonitor = require('../../src/js/performance-monitor');
      freshMonitor.handleMetric({ name: 'FID', value: 50, navigationType: 'navigate' });
      expect(freshMonitor.getQueue()[0].connectionType).toBe('2g');
    });

    test('getConnectionType returns null when navigator throws', () => {
      // Simulate navigator.connection throwing (restrictive environment)
      Object.defineProperty(global.navigator, 'connection', {
        get() { throw new Error('SecurityError'); },
        configurable: true
      });

      jest.resetModules();
      const freshMonitor = require('../../src/js/performance-monitor');
      expect(freshMonitor.getConnectionType()).toBeNull();
    });
  });
});
