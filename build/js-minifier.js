/**
 * JS Minifier Module
 *
 * Minifies JavaScript files using `terser` while preserving functional equivalence.
 * Removes all comments and reports syntax errors with filename context.
 *
 * @module build/js-minifier
 * @see Requirements 5.2, 5.4, 5.5
 */

'use strict';

const { minify } = require('terser');
const fs = require('fs');
const path = require('path');

/**
 * Minify a JavaScript string.
 * @param {string} js - Raw JavaScript content
 * @param {string} filename - Source filename (for error reporting)
 * @returns {Promise<string>} Minified JavaScript
 * @throws {Error} If JS contains syntax errors
 */
async function minifyJs(js, filename) {
  try {
    const result = await minify(js, {
      compress: true,
      mangle: true,
      output: {
        comments: false
      }
    });
    return result.code;
  } catch (err) {
    throw new Error(`Syntax error in ${filename}: ${err.message}`);
  }
}

/**
 * Minify all JS files in a directory.
 * @param {string} srcDir - Source JS directory
 * @param {string} distDir - Destination JS directory
 * @returns {Promise<void>}
 */
async function minifyAllJs(srcDir, distDir) {
  // Create output directory if it doesn't exist
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.js'));

  for (const file of files) {
    const srcPath = path.join(srcDir, file);
    const distPath = path.join(distDir, file);
    const content = fs.readFileSync(srcPath, 'utf8');
    const minified = await minifyJs(content, file);
    fs.writeFileSync(distPath, minified, 'utf8');
  }
}

module.exports = { minifyJs, minifyAllJs };
