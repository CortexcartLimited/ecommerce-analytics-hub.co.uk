/**
 * Property-Based Tests: Service Worker Cache Versioning
 *
 * Tests that the service worker generator produces correct cache version
 * identifiers derived from build timestamps.
 */

'use strict';

const fc = require('fast-check');

/* Feature: core-web-vitals-optimisation, Property 11: Service worker cache versioning */

const { generateServiceWorker } = require('../service-worker-generator');

// ─── Generators ──────────────────────────────────────────────────────────────

/**
 * Generate random ISO timestamp strings.
 */
const isoTimestampArbitrary = fc.date({
  min: new Date('2020-01-01T00:00:00.000Z'),
  max: new Date('2030-12-31T23:59:59.999Z')
}).map(d => d.toISOString());

/**
 * Generate random unix timestamp strings.
 */
const unixTimestampArbitrary = fc.integer({
  min: 1577836800000, // 2020-01-01
  max: 1924991999000  // 2030-12-31
}).map(t => String(t));

/**
 * Combined timestamp arbitrary — either ISO or unix string.
 */
const timestampArbitrary = fc.oneof(isoTimestampArbitrary, unixTimestampArbitrary);

/**
 * Generate pairs of distinct timestamps (guaranteed different).
 */
const distinctTimestampPairArbitrary = fc.tuple(
  timestampArbitrary,
  timestampArbitrary
).filter(([a, b]) => a !== b);

// ─── Property Tests ──────────────────────────────────────────────────────────

/**
 * Validates: Requirements 6.6
 *
 * For any build timestamp string, the generated service worker content SHALL
 * contain a cache version identifier derived from that timestamp, and two
 * service workers generated with different timestamps SHALL have different
 * version identifiers.
 */
describe('Property 11: Service worker cache versioning', () => {
  const seed = Date.now();
  console.log(`fast-check seed: ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('Generated service worker contains cache version identifier derived from the timestamp', () => {
    fc.assert(
      fc.property(timestampArbitrary, (timestamp) => {
        const output = generateServiceWorker([], timestamp);

        // The service worker MUST contain a CACHE_NAME with the version derived from the timestamp
        const expectedPattern = `'v-' + '${timestamp}'`;
        if (!output.includes(expectedPattern)) {
          // Also check for the resolved value in case the template is evaluated
          const resolvedCacheName = `v-${timestamp}`;
          if (!output.includes(resolvedCacheName) && !output.includes(timestamp)) {
            throw new Error(
              `Generated service worker does not contain cache version identifier for timestamp "${timestamp}".\n` +
              `Looked for pattern: ${expectedPattern}\n` +
              `Or resolved: ${resolvedCacheName}\n` +
              `Output snippet: ${output.substring(0, 500)}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });

  test('Two service workers with different timestamps have different cache version identifiers', () => {
    fc.assert(
      fc.property(distinctTimestampPairArbitrary, ([timestampA, timestampB]) => {
        const outputA = generateServiceWorker([], timestampA);
        const outputB = generateServiceWorker([], timestampB);

        // Extract the CACHE_NAME value from each output
        const cacheNameRegex = /var CACHE_NAME = (.+);/;
        const matchA = outputA.match(cacheNameRegex);
        const matchB = outputB.match(cacheNameRegex);

        if (!matchA) {
          throw new Error(
            `Could not find CACHE_NAME in output for timestamp "${timestampA}".\n` +
            `Output snippet: ${outputA.substring(0, 500)}`
          );
        }

        if (!matchB) {
          throw new Error(
            `Could not find CACHE_NAME in output for timestamp "${timestampB}".\n` +
            `Output snippet: ${outputB.substring(0, 500)}`
          );
        }

        if (matchA[1] === matchB[1]) {
          throw new Error(
            `Two different timestamps produced the same CACHE_NAME.\n` +
            `Timestamp A: "${timestampA}" → CACHE_NAME: ${matchA[1]}\n` +
            `Timestamp B: "${timestampB}" → CACHE_NAME: ${matchB[1]}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('Cache version identifier follows the v- prefix convention', () => {
    fc.assert(
      fc.property(timestampArbitrary, (timestamp) => {
        const output = generateServiceWorker([], timestamp);

        // The CACHE_NAME should follow the 'v-' + timestamp pattern
        const cacheNameRegex = /var CACHE_NAME = (.+);/;
        const match = output.match(cacheNameRegex);

        if (!match) {
          throw new Error(
            `Could not find CACHE_NAME declaration in output for timestamp "${timestamp}".`
          );
        }

        // The value should be 'v-' + '${timestamp}'
        const expectedValue = `'v-' + '${timestamp}'`;
        if (match[1] !== expectedValue) {
          // Also accept the resolved form if template was evaluated
          const resolvedValue = `'v-${timestamp}'`;
          if (match[1] !== resolvedValue) {
            throw new Error(
              `CACHE_NAME does not follow v- prefix convention.\n` +
              `Expected: ${expectedValue} or ${resolvedValue}\n` +
              `Got: ${match[1]}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });
});
