/**
 * CSS Minifier Module
 *
 * Minifies CSS files using `clean-css` while preserving functional equivalence.
 * Reports syntax errors with filename context for developer-friendly debugging.
 *
 * @module build/css-minifier
 * @see Requirements 5.1, 5.3, 5.5
 */

'use strict';

const CleanCSS = require('clean-css');
const fs = require('fs');
const path = require('path');

/**
 * Minify a CSS string.
 * @param {string} css - Raw CSS content
 * @param {string} filename - Source filename (for error reporting)
 * @returns {string} Minified CSS
 * @throws {Error} If CSS contains syntax errors
 */
function minifyCss(css, filename) {
  const cleanCss = new CleanCSS({
    level: 1,
    returnPromise: false
  });

  const result = cleanCss.minify(css);

  if (result.errors && result.errors.length > 0) {
    throw new Error(
      `CSS syntax error in ${filename}: ${result.errors.join('; ')}`
    );
  }

  // clean-css reports most syntax issues as warnings rather than errors.
  // Treat warnings that indicate broken/invalid CSS as errors.
  if (result.warnings && result.warnings.length > 0) {
    throw new Error(
      `CSS syntax error in ${filename}: ${result.warnings.join('; ')}`
    );
  }

  return result.styles;
}

/**
 * Minify all CSS files in a directory.
 * @param {string} srcDir - Source CSS directory
 * @param {string} distDir - Destination CSS directory
 * @returns {Promise<void>}
 */
async function minifyAllCss(srcDir, distDir) {
  // Create distDir if it doesn't exist
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  // Read all .css files from srcDir
  const files = fs.readdirSync(srcDir).filter(file => file.endsWith('.css'));

  for (const file of files) {
    const srcPath = path.join(srcDir, file);
    const distPath = path.join(distDir, file);

    const css = fs.readFileSync(srcPath, 'utf8');
    const minified = minifyCss(css, file);

    fs.writeFileSync(distPath, minified, 'utf8');
  }
}

module.exports = { minifyCss, minifyAllCss };
