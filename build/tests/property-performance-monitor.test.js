/**
 * Property-Based Tests: Performance Monitor
 *
 * Tests for performance metric payload completeness.
 */

'use strict';

const fc = require('fast-check');

/* Feature: core-web-vitals-optimisation, Property 12: Performance metric payload completeness */

// ─── Generators ──────────────────────────────────────────────────────────────

/**
 * Generate valid Core Web Vitals metric names.
 */
const metricNameArbitrary = fc.constantFrom('LCP', 'FID', 'CLS', 'INP', 'TTFB');

/**
 * Generate realistic metric values.
 * LCP/FID/TTFB are in milliseconds (positive), CLS is a score (0-1 range),
 * INP is milliseconds. We use a broad positive float range.
 */
const metricValueArbitrary = fc.double({ min: 0, max: 10000, noNaN: true });

/**
 * Generate valid navigation types as reported by web-vitals.
 */
const navigationTypeArbitrary = fc.constantFrom(
  'navigate', 'reload', 'back_forward', 'prerender'
);

/**
 * Generate connection types from the Network Information API.
 */
const connectionTypeArbitrary = fc.constantFrom('4g', '3g', '2g', 'slow-2g');

/**
 * Combine into a full metric input object.
 */
const metricArbitrary = fc.record({
  name: metricNameArbitrary,
  value: metricValueArbitrary,
  navigationType: navigationTypeArbitrary
});

// ─── Property Tests ──────────────────────────────────────────────────────────

/**
 * Validates: Requirements 8.2
 *
 * For any Core Web Vitals metric (with random name, value, and navigation type),
 * the Performance Monitor's report payload SHALL include the fields: name, value,
 * navigationType, url, and connectionType (when available).
 */
describe('Property 12: Performance metric payload completeness', () => {
  const seed = Date.now();
  console.log(`fast-check seed (Property 12): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  let handleMetric;
  let getQueue;

  beforeEach(() => {
    // Mock browser globals needed by performance-monitor.js
    global.location = { href: 'https://example.com/test' };
    global.navigator = {
      connection: { effectiveType: '4g' },
      sendBeacon: jest.fn()
    };
    global.document = {
      createElement: jest.fn(() => ({ async: false, onload: null, onerror: null })),
      head: { appendChild: jest.fn() },
      addEventListener: jest.fn()
    };
    global.window = {};

    // Clear module cache so we get a fresh performance-monitor instance per test
    jest.resetModules();

    const monitor = require('../../src/js/performance-monitor');
    handleMetric = monitor.handleMetric;
    getQueue = monitor.getQueue;
  });

  afterEach(() => {
    delete global.location;
    delete global.navigator;
    delete global.document;
    delete global.window;
  });

  test('Payload includes all required fields when connection info is available', () => {
    fc.assert(
      fc.property(metricArbitrary, connectionTypeArbitrary, (metric, connType) => {
        // Reset queue by clearing it
        const queue = getQueue();
        queue.length = 0;

        // Set up connection type
        global.navigator.connection = { effectiveType: connType };

        handleMetric(metric);

        const entries = getQueue();
        if (entries.length !== 1) {
          throw new Error(
            `Expected exactly 1 entry in queue, got ${entries.length}`
          );
        }

        const entry = entries[0];

        // Verify all required fields exist
        if (entry.name !== metric.name) {
          throw new Error(
            `Expected name "${metric.name}", got "${entry.name}"`
          );
        }

        if (entry.value !== metric.value) {
          throw new Error(
            `Expected value ${metric.value}, got ${entry.value}`
          );
        }

        if (entry.navigationType !== metric.navigationType) {
          throw new Error(
            `Expected navigationType "${metric.navigationType}", got "${entry.navigationType}"`
          );
        }

        if (typeof entry.url !== 'string' || entry.url.length === 0) {
          throw new Error(
            `Expected url to be a non-empty string, got "${entry.url}"`
          );
        }

        if (entry.connectionType !== connType) {
          throw new Error(
            `Expected connectionType "${connType}", got "${entry.connectionType}"`
          );
        }

        if (typeof entry.timestamp !== 'number' || entry.timestamp <= 0) {
          throw new Error(
            `Expected timestamp to be a positive number, got ${entry.timestamp}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('Payload includes connectionType as null when Network Information API is unavailable', () => {
    fc.assert(
      fc.property(metricArbitrary, (metric) => {
        // Reset queue
        const queue = getQueue();
        queue.length = 0;

        // Remove connection info
        global.navigator.connection = undefined;

        handleMetric(metric);

        const entries = getQueue();
        if (entries.length !== 1) {
          throw new Error(
            `Expected exactly 1 entry in queue, got ${entries.length}`
          );
        }

        const entry = entries[0];

        // All fields must still be present
        if (!('name' in entry)) {
          throw new Error('Missing "name" field in payload');
        }
        if (!('value' in entry)) {
          throw new Error('Missing "value" field in payload');
        }
        if (!('navigationType' in entry)) {
          throw new Error('Missing "navigationType" field in payload');
        }
        if (!('url' in entry)) {
          throw new Error('Missing "url" field in payload');
        }
        if (!('connectionType' in entry)) {
          throw new Error('Missing "connectionType" field in payload');
        }
        if (!('timestamp' in entry)) {
          throw new Error('Missing "timestamp" field in payload');
        }

        // connectionType should be null when API is unavailable
        if (entry.connectionType !== null) {
          throw new Error(
            `Expected connectionType to be null when unavailable, got "${entry.connectionType}"`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('Payload url field matches the current page URL', () => {
    fc.assert(
      fc.property(
        metricArbitrary,
        fc.webUrl(),
        (metric, url) => {
          // Reset queue
          const queue = getQueue();
          queue.length = 0;

          // Set page URL
          global.location.href = url;

          handleMetric(metric);

          const entries = getQueue();
          const entry = entries[0];

          if (entry.url !== url) {
            throw new Error(
              `Expected url "${url}", got "${entry.url}"`
            );
          }

          return true;
        }
      ),
      fcParams
    );
  });
});
