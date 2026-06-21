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
 * Add lazy loading attributes to below-fold images.
 * @param {string} html - HTML content
 * @param {Map<string, ImageDimensions>} dimensionsMap - Map of image src to dimensions
 * @returns {string} HTML with lazy loading attributes added
 */
function addLazyLoadingAttributes(html, dimensionsMap) {
  // TODO: Implement in task 6.1
}

module.exports = { addLazyLoadingAttributes };
