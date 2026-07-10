/**
 * Lazy Loader Module
 *
 * Adds `loading="lazy"`, `decoding="async"`, and explicit dimension attributes
 * to below-fold images in HTML documents. Preserves existing attributes and
 * leaves hero section images unchanged.
 *
 * @module build/lazy-loader
 * @see Requirements 1.1, 1.2, 1.3, 1.4
 */

'use strict';

/**
 * @typedef {Object} ImageDimensions
 * @property {number} width
 * @property {number} height
 */

/**
 * Determine whether a given position in the HTML is inside a hero section.
 * A hero section is any element whose opening tag contains a class with "hero"
 * (e.g., class="hero-section", class="hero", class="site-hero").
 *
 * @param {string} html - Full HTML content
 * @param {number} position - Character index of the img tag
 * @returns {boolean} True if the position is inside a hero section
 */
function isInsideHeroSection(html, position) {
  // Find all hero section open/close boundaries
  // Match opening tags that have a class containing "hero"
  const heroOpenRegex = /<(section|div|header|article|aside|main)[^>]*\bclass\s*=\s*["'][^"']*\bhero[^"']*["'][^>]*>/gi;
  let match;
  const heroRanges = [];

  while ((match = heroOpenRegex.exec(html)) !== null) {
    const tagName = match[1];
    const openStart = match.index;
    const openEnd = match.index + match[0].length;

    // Find the matching closing tag, accounting for nesting
    const closeIndex = findClosingTag(html, tagName, openEnd);
    if (closeIndex !== -1) {
      heroRanges.push({ start: openStart, end: closeIndex });
    }
  }

  return heroRanges.some(range => position >= range.start && position <= range.end);
}

/**
 * Find the matching closing tag for a given element, handling nesting.
 *
 * @param {string} html - Full HTML content
 * @param {string} tagName - The tag name to find the closing tag for
 * @param {number} startAfter - Start searching after this position
 * @returns {number} Position of the end of the closing tag, or -1 if not found
 */
function findClosingTag(html, tagName, startAfter) {
  const openPattern = new RegExp(`<${tagName}[\\s>]`, 'gi');
  const closePattern = new RegExp(`</${tagName}\\s*>`, 'gi');

  let depth = 1;
  let pos = startAfter;

  while (depth > 0 && pos < html.length) {
    openPattern.lastIndex = pos;
    closePattern.lastIndex = pos;

    const nextOpen = openPattern.exec(html);
    const nextClose = closePattern.exec(html);

    if (!nextClose) {
      return -1; // No closing tag found
    }

    if (nextOpen && nextOpen.index < nextClose.index) {
      depth++;
      pos = nextOpen.index + nextOpen[0].length;
    } else {
      depth--;
      if (depth === 0) {
        return nextClose.index + nextClose[0].length;
      }
      pos = nextClose.index + nextClose[0].length;
    }
  }

  return -1;
}

/**
 * Add lazy loading attributes to below-fold images.
 * @param {string} html - HTML content
 * @param {Map<string, ImageDimensions>} dimensionsMap - Map of image src to dimensions
 * @returns {string} HTML with lazy loading attributes added
 */
function addLazyLoadingAttributes(html, dimensionsMap) {
  if (!html) return html;

  const imgRegex = /<img\b[^>]*\/?>/gi;

  return html.replace(imgRegex, (imgTag, offset) => {
    // Leave images inside hero sections unchanged (Requirement 1.4 context)
    if (isInsideHeroSection(html, offset)) {
      return imgTag;
    }

    let result = imgTag;

    // Check if the image already has a loading attribute (Requirement 1.2)
    const hasLoading = /\bloading\s*=/i.test(result);

    if (!hasLoading) {
      // Add loading="lazy" (Requirement 1.1)
      result = result.replace(/(<img\b)/, '$1 loading="lazy"');
      // Add decoding="async" if not already present (Requirement 1.4)
      if (!/\bdecoding\s*=/i.test(result)) {
        result = result.replace(/(<img\b)/, '$1 decoding="async"');
      }
    } else {
      // If image already has loading="lazy" but not decoding="async", add it (Requirement 1.4)
      const loadingValue = result.match(/\bloading\s*=\s*["']([^"']*)["']/i);
      if (loadingValue && loadingValue[1] === 'lazy' && !/\bdecoding\s*=/i.test(result)) {
        result = result.replace(/(<img\b)/, '$1 decoding="async"');
      }
    }

    // Add width and height from dimensions map if missing (Requirement 1.3)
    if (dimensionsMap && dimensionsMap.size > 0) {
      const srcMatch = result.match(/\bsrc\s*=\s*["']([^"']*)["']/i);
      if (srcMatch) {
        const src = srcMatch[1];
        const dimensions = dimensionsMap.get(src);
        if (dimensions) {
          const hasWidth = /\bwidth\s*=/i.test(result);
          const hasHeight = /\bheight\s*=/i.test(result);

          if (!hasWidth) {
            result = result.replace(/(<img\b)/, `$1 width="${dimensions.width}"`);
          }
          if (!hasHeight) {
            result = result.replace(/(<img\b)/, `$1 height="${dimensions.height}"`);
          }
        }
      }
    }

    return result;
  });
}

module.exports = { addLazyLoadingAttributes };
