/**
 * Unit tests for Service Worker Generator
 * Validates: Requirements 6.1, 6.2, 6.5
 */

'use strict';

const { generateServiceWorker } = require('../service-worker-generator');

describe('Service Worker Generator', () => {
  const sampleAssets = ['/css/main.css', '/js/app.js', '/img/logo.webp'];
  const sampleVersion = '2024-01-15T12:00:00.000Z';

  describe('Valid JavaScript output (Requirement 6.1)', () => {
    test('generated content is a valid JavaScript string that can be evaluated without syntax errors', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(typeof content).toBe('string');
      expect(content.length).toBeGreaterThan(0);

      // Should not throw when parsed as JavaScript
      expect(() => {
        new Function(content);
      }).not.toThrow();
    });
  });

  describe('Cache version identifier', () => {
    test('generated content contains CACHE_NAME with the version string', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toContain('CACHE_NAME');
      expect(content).toContain(sampleVersion);
    });

    test('different versions produce different CACHE_NAME values', () => {
      const content1 = generateServiceWorker(sampleAssets, '2024-01-15T12:00:00.000Z');
      const content2 = generateServiceWorker(sampleAssets, '2024-02-20T08:30:00.000Z');

      expect(content1).toContain('2024-01-15T12:00:00.000Z');
      expect(content2).toContain('2024-02-20T08:30:00.000Z');
      expect(content1).not.toEqual(content2);
    });
  });

  describe('Stale-while-revalidate strategy (Requirement 6.2)', () => {
    test('generated content contains cache.match pattern for serving cached responses', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/cache\.match/);
    });

    test('generated content contains fetch call for background network update', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/fetch\(/);
    });

    test('generated content contains cache.put for updating cache after network response', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/cache\.put/);
    });
  });

  describe('Offline fallback logic (Requirement 6.5)', () => {
    test('generated content includes offline fallback with 503 status', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/503/);
    });

    test('generated content includes offline fallback HTML with offline messaging', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content.toLowerCase()).toMatch(/offline/);
    });

    test('generated content creates a Response object for the fallback', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/new Response/);
    });
  });

  describe('Precache manifest with provided asset paths', () => {
    test('generated content includes all provided asset paths in the precache manifest', () => {
      const assets = ['/css/style.css', '/js/main.js', '/img/hero.webp', '/index.html'];
      const content = generateServiceWorker(assets, sampleVersion);

      for (const asset of assets) {
        expect(content).toContain(asset);
      }
    });

    test('generated content handles empty asset array', () => {
      const content = generateServiceWorker([], sampleVersion);

      expect(typeof content).toBe('string');
      expect(() => {
        new Function(content);
      }).not.toThrow();
    });
  });

  describe('Install event listener', () => {
    test('generated content includes install event listener', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/addEventListener\(\s*['"]install['"]/);
    });

    test('install event precaches assets using caches.open and cache.addAll', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/caches\.open/);
      expect(content).toMatch(/cache\.addAll/);
    });
  });

  describe('Activate event that deletes old caches', () => {
    test('generated content includes activate event listener', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/addEventListener\(\s*['"]activate['"]/);
    });

    test('activate event deletes old caches using caches.keys and caches.delete', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/caches\.keys/);
      expect(content).toMatch(/caches\.delete/);
    });
  });

  describe('Fetch event listener', () => {
    test('generated content includes fetch event listener', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/addEventListener\(\s*['"]fetch['"]/);
    });
  });

  describe('Event listeners for install, activate, and fetch', () => {
    test('generated content registers all three required event listeners', () => {
      const content = generateServiceWorker(sampleAssets, sampleVersion);

      expect(content).toMatch(/addEventListener\(\s*['"]install['"]/);
      expect(content).toMatch(/addEventListener\(\s*['"]activate['"]/);
      expect(content).toMatch(/addEventListener\(\s*['"]fetch['"]/);
    });
  });
});
