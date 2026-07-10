/**
 * Unit tests for the Lazy Loader module.
 * Validates Requirements 1.1, 1.2, 1.3, 1.4
 */

'use strict';

const { addLazyLoadingAttributes } = require('../lazy-loader');

describe('addLazyLoadingAttributes', () => {
  describe('Requirement 1.1: Add loading="lazy" to images outside hero sections', () => {
    test('adds loading="lazy" to a plain img tag', () => {
      const html = '<div><img src="photo.jpg" alt="test"></div>';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('loading="lazy"');
    });

    test('adds loading="lazy" to multiple images outside hero sections', () => {
      const html = `
        <div>
          <img src="a.jpg" alt="a">
          <img src="b.jpg" alt="b">
        </div>
      `;
      const result = addLazyLoadingAttributes(html, new Map());
      const matches = result.match(/loading="lazy"/g);
      expect(matches).toHaveLength(2);
    });
  });

  describe('Requirement 1.2: Preserve existing loading attributes', () => {
    test('preserves loading="eager"', () => {
      const html = '<img src="hero.jpg" loading="eager" alt="hero">';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('loading="eager"');
      expect(result).not.toContain('loading="lazy"');
    });

    test('preserves loading="lazy" already set', () => {
      const html = '<img src="photo.jpg" loading="lazy" alt="photo">';
      const result = addLazyLoadingAttributes(html, new Map());
      // Should not duplicate loading attribute
      const loadingMatches = result.match(/loading=/g);
      expect(loadingMatches).toHaveLength(1);
    });
  });

  describe('Requirement 1.3: Add width and height from dimensions map', () => {
    test('adds width and height when missing', () => {
      const html = '<img src="photo.jpg" alt="test">';
      const dims = new Map([['photo.jpg', { width: 800, height: 600 }]]);
      const result = addLazyLoadingAttributes(html, dims);
      expect(result).toContain('width="800"');
      expect(result).toContain('height="600"');
    });

    test('does not override existing width', () => {
      const html = '<img src="photo.jpg" width="400" alt="test">';
      const dims = new Map([['photo.jpg', { width: 800, height: 600 }]]);
      const result = addLazyLoadingAttributes(html, dims);
      expect(result).toContain('width="400"');
      expect(result).not.toContain('width="800"');
      expect(result).toContain('height="600"');
    });

    test('does not override existing height', () => {
      const html = '<img src="photo.jpg" height="300" alt="test">';
      const dims = new Map([['photo.jpg', { width: 800, height: 600 }]]);
      const result = addLazyLoadingAttributes(html, dims);
      expect(result).toContain('height="300"');
      expect(result).not.toContain('height="600"');
      expect(result).toContain('width="800"');
    });

    test('does not add dimensions when src is not in map', () => {
      const html = '<img src="unknown.jpg" alt="test">';
      const dims = new Map([['photo.jpg', { width: 800, height: 600 }]]);
      const result = addLazyLoadingAttributes(html, dims);
      expect(result).not.toContain('width=');
      expect(result).not.toContain('height=');
    });
  });

  describe('Requirement 1.4: Add decoding="async" with loading="lazy"', () => {
    test('adds decoding="async" when adding loading="lazy"', () => {
      const html = '<img src="photo.jpg" alt="test">';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('decoding="async"');
    });

    test('adds decoding="async" to image with existing loading="lazy"', () => {
      const html = '<img src="photo.jpg" loading="lazy" alt="test">';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('decoding="async"');
    });

    test('does not add decoding="async" when loading="eager"', () => {
      const html = '<img src="hero.jpg" loading="eager" alt="hero">';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).not.toContain('decoding="async"');
    });
  });

  describe('Hero section handling', () => {
    test('does not modify images inside a hero-section class', () => {
      const html = `
        <section class="hero-section">
          <img src="hero.jpg" alt="hero">
        </section>
        <div>
          <img src="content.jpg" alt="content">
        </div>
      `;
      const result = addLazyLoadingAttributes(html, new Map());
      // The hero image should be unchanged
      expect(result).toContain('<img src="hero.jpg" alt="hero">');
      // The content image should have lazy loading
      expect(result).toMatch(/loading="lazy"[^>]*content\.jpg/);
    });

    test('does not modify images inside a div with hero class', () => {
      const html = `
        <div class="hero">
          <img src="banner.jpg" alt="banner">
        </div>
        <img src="footer.jpg" alt="footer">
      `;
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('<img src="banner.jpg" alt="banner">');
      expect(result).toMatch(/loading="lazy"[^>]*footer\.jpg/);
    });

    test('does not modify images inside nested hero sections', () => {
      const html = `
        <section class="site-hero-banner">
          <div class="container">
            <img src="hero-bg.jpg" alt="background">
          </div>
        </section>
        <section class="content">
          <img src="article.jpg" alt="article">
        </section>
      `;
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('<img src="hero-bg.jpg" alt="background">');
      expect(result).toMatch(/loading="lazy"[^>]*article\.jpg/);
    });
  });

  describe('Edge cases', () => {
    test('handles empty string', () => {
      expect(addLazyLoadingAttributes('', new Map())).toBe('');
    });

    test('handles null/undefined gracefully', () => {
      expect(addLazyLoadingAttributes(null, new Map())).toBeNull();
      expect(addLazyLoadingAttributes(undefined, new Map())).toBeUndefined();
    });

    test('handles HTML with no images', () => {
      const html = '<div><p>No images here</p></div>';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toBe(html);
    });

    test('handles self-closing img tags', () => {
      const html = '<img src="photo.jpg" alt="test" />';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('loading="lazy"');
    });

    test('handles empty dimensions map', () => {
      const html = '<img src="photo.jpg" alt="test">';
      const result = addLazyLoadingAttributes(html, new Map());
      expect(result).toContain('loading="lazy"');
      expect(result).not.toContain('width=');
    });
  });
});
