#!/usr/bin/env node

/**
 * Build script for ecommerce-analytics-hub.co.uk
 *
 * Processes HTML source files into optimised static output:
 * 1. Replaces <!-- include:filename.html --> directives with partial content
 * 2. Inlines critical.css into <style> tags in <head>
 * 3. Adds preconnect hints for external CDN resources
 * 4. Defers non-critical CSS using media="print" onload pattern
 * 5. Adds defer attribute to script tags (no render-blocking JS)
 * 6. Adds loading="lazy" to below-fold images (outside hero sections)
 * 7. Minifies HTML output
 * 8. Copies assets (CSS, JS, images, data) to dist/
 * 9. Generates sitemap.xml with all page URLs
 */

const path = require('path');
const fs = require('fs-extra');
const zlib = require('zlib');
const { minify } = require('html-minifier');
const { processAllImages } = require('./image-processor');
const { minifyAllCss } = require('./css-minifier');
const { minifyAllJs } = require('./js-minifier');
const { injectResourceHints } = require('./resource-preloader');
const { addLazyLoadingAttributes } = require('./lazy-loader');
const { generateServiceWorker } = require('./service-worker-generator');

const DOMAIN = 'https://ecommerce-analytics-hub.co.uk';
const SRC_DIR = path.resolve(__dirname, '..', 'src');
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const INCLUDES_DIR = path.join(SRC_DIR, 'includes');

/**
 * Recursively find all HTML files in a directory, excluding the includes folder.
 */
function findHtmlFiles(dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    // Skip the includes directory — those are partials, not pages
    if (entry.isDirectory() && entry.name === 'includes') continue;
    // Skip asset directories
    if (entry.isDirectory() && ['css', 'js', 'img', 'data'].includes(entry.name)) continue;

    if (entry.isDirectory()) {
      results.push(...findHtmlFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      results.push(fullPath);
    }
  }

  return results;
}

/**
 * Replace <!-- include:filename.html --> directives with content from src/includes/.
 */
function processIncludes(html) {
  const includeRegex = /<!--\s*include:(\S+)\s*-->/g;

  return html.replace(includeRegex, (match, filename) => {
    const includePath = path.join(INCLUDES_DIR, filename);

    if (!fs.existsSync(includePath)) {
      console.error(`Error: Include file "${filename}" not found at ${includePath}`);
      process.exit(1);
    }

    return fs.readFileSync(includePath, 'utf-8');
  });
}

/**
 * Inline critical CSS content into a <style> tag in the <head>.
 * Also removes any existing <link> references to critical.css since the content
 * is now inlined.
 *
 * @param {string} html - HTML content to transform
 * @param {string} criticalCssContent - CSS content to inline
 * @returns {string} HTML with critical CSS inlined and link removed
 */
function inlineCriticalCss(html, criticalCssContent) {
  if (!criticalCssContent || !criticalCssContent.trim()) return html;

  const trimmedCss = criticalCssContent.trim();
  const styleTag = `<style>${trimmedCss}</style>`;

  // Remove any existing link to critical.css (it's now inlined)
  html = html.replace(/<link[^>]*href="[^"]*critical\.css"[^>]*>\s*/gi, '');

  // Insert before </head>
  if (html.includes('</head>')) {
    return html.replace('</head>', `${styleTag}\n</head>`);
  }

  return html;
}

/**
 * Add preconnect hints for external resources in the <head>.
 */
function addPreconnectHints(html) {
  // Only add if not already present
  if (html.includes('rel="preconnect"') || html.includes("rel='preconnect'")) {
    return html;
  }

  const preconnectTags = `<link rel="preconnect" href="https://cdn.jsdelivr.net">\n    <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>`;

  // Insert after <meta name="viewport"...> or after <meta charset...> or before first <link>
  if (html.includes('<meta name="viewport"')) {
    return html.replace(
      /(<meta name="viewport"[^>]*>)/i,
      `$1\n    ${preconnectTags}`
    );
  }

  return html;
}

/**
 * Defer non-critical CSS (main.css and comparison-tables.css) using the
 * rel="preload" as="style" pattern with onload handler and <noscript> fallback.
 * Critical CSS is already inlined, so these stylesheets can load asynchronously.
 *
 * @param {string} html - HTML content to transform
 * @returns {string} HTML with non-critical stylesheets deferred
 */
function deferNonCriticalCss(html) {
  // Match non-critical stylesheet links (main.css and comparison-tables.css)
  // Handles absolute (/css/), relative (css/), and parent-relative (../css/) paths
  // Skip links that already have media="print" onload (already deferred)
  const nonCriticalCssRegex = /<link\s+[^>]*rel="stylesheet"[^>]*href="((?:\.\.\/|\/)?css\/(?:main|comparison-tables)\.css)"[^>]*>|<link\s+[^>]*href="((?:\.\.\/|\/)?css\/(?:main|comparison-tables)\.css)"[^>]*rel="stylesheet"[^>]*>/gi;

  return html.replace(nonCriticalCssRegex, (match, href1, href2) => {
    const href = href1 || href2;

    // Skip if this link is already deferred (has onload or media=print or rel=preload)
    if (/onload|media\s*=\s*["']print|rel\s*=\s*["']preload/i.test(match)) return match;

    return `<link rel="preload" href="${href}" as="style" onload="this.onload=null;this.rel='stylesheet'">\n<noscript><link rel="stylesheet" href="${href}"></noscript>`;
  });
}

/**
 * Check if the critical CSS content exceeds 14KB when gzipped and log a warning.
 *
 * @param {string} criticalCssContent - The CSS content to check
 * @returns {void}
 */
function warnIfCriticalCssExceedsLimit(criticalCssContent) {
  if (!criticalCssContent) return;

  const MAX_GZIP_BYTES = 14 * 1024; // 14KB
  const gzipped = zlib.gzipSync(Buffer.from(criticalCssContent, 'utf-8'));

  if (gzipped.length > MAX_GZIP_BYTES) {
    console.warn(
      `Warning: Inlined critical CSS exceeds 14KB gzipped (${(gzipped.length / 1024).toFixed(2)}KB). ` +
      `Consider reducing critical.css to improve first-paint performance.`
    );
  }
}

/**
 * Add defer attribute to script tags that don't already have it.
 * Inline scripts and scripts with type="application/ld+json" are excluded.
 */
function addDeferToScripts(html) {
  // Match script tags with src attribute that don't already have defer or async
  const scriptRegex = /<script\b([^>]*\bsrc\b[^>]*)>/gi;

  return html.replace(scriptRegex, (match, attrs) => {
    // Skip if already has defer or async
    if (/\b(defer|async)\b/i.test(attrs)) return match;
    // Skip JSON-LD scripts
    if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) return match;

    return `<script defer${attrs}>`;
  });
}

/**
 * Add loading="lazy" to images that are below the fold.
 * Images inside elements with class "hero" or within a hero section are considered
 * above the fold and are not modified.
 */
function addLazyLoading(html) {
  // We consider images inside a hero section as above-fold.
  // Strategy: split by hero section markers, only add lazy to images outside hero.
  const heroRegex = /(<[^>]*class="[^"]*hero[^"]*"[^>]*>[\s\S]*?<\/[^>]+>)/gi;

  // Extract hero sections and their positions
  const heroSections = [];
  let heroMatch;
  while ((heroMatch = heroRegex.exec(html)) !== null) {
    heroSections.push({
      start: heroMatch.index,
      end: heroMatch.index + heroMatch[0].length
    });
  }

  // Process all <img> tags
  const imgRegex = /<img\b([^>]*)>/gi;

  return html.replace(imgRegex, (match, attrs, offset) => {
    // Check if this image is inside a hero section
    const isInHero = heroSections.some(
      (section) => offset >= section.start && offset <= section.end
    );

    if (isInHero) return match;

    // Skip if already has loading attribute
    if (/loading\s*=/i.test(attrs)) return match;

    // Add loading="lazy"
    return `<img loading="lazy"${attrs}>`;
  });
}

/**
 * Minify HTML content.
 */
function minifyHtml(html) {
  return minify(html, {
    collapseWhitespace: true,
    removeComments: true,
    removeRedundantAttributes: true,
    removeEmptyAttributes: true,
    minifyCSS: true,
    minifyJS: true
  });
}

/**
 * Generate sitemap.xml from all HTML page paths.
 */
function generateSitemap(htmlFiles) {
  const urls = htmlFiles.map((file) => {
    const relativePath = path.relative(SRC_DIR, file);
    // Convert file path to URL path
    let urlPath = relativePath.replace(/\\/g, '/');

    // index.html at root becomes /
    if (urlPath === 'index.html') {
      urlPath = '/';
    } else if (urlPath.endsWith('/index.html')) {
      // directory/index.html becomes /directory/
      urlPath = '/' + urlPath.replace(/index\.html$/, '');
    } else {
      // other .html files
      urlPath = '/' + urlPath;
    }

    return urlPath;
  });

  const today = new Date().toISOString().split('T')[0];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${DOMAIN}${url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${url === '/' ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return xml;
}

/**
 * Copy static asset directories to dist/.
 * Skips css/, js/, and img/ since they are already handled by their
 * respective processors (css-minifier, js-minifier, image-processor).
 */
async function copyAssets() {
  const assetDirs = ['data'];

  for (const dir of assetDirs) {
    const srcPath = path.join(SRC_DIR, dir);
    const destPath = path.join(DIST_DIR, dir);

    if (await fs.pathExists(srcPath)) {
      await fs.copy(srcPath, destPath, {
        filter: (src) => !src.endsWith('.gitkeep')
      });
    }
  }

  // Copy any remaining img files that weren't processed (e.g., non-JPEG/PNG like SVG, ICO)
  const srcImgPath = path.join(SRC_DIR, 'img');
  const distImgPath = path.join(DIST_DIR, 'img');
  if (await fs.pathExists(srcImgPath)) {
    await fs.copy(srcImgPath, distImgPath, {
      overwrite: false, // Don't overwrite files already created by image-processor
      filter: (src) => {
        if (src.endsWith('.gitkeep')) return false;
        const ext = path.extname(src).toLowerCase();
        // Skip JPEG/PNG — already handled by image-processor
        if (['.jpg', '.jpeg', '.png'].includes(ext)) return false;
        return true;
      }
    });
  }
}

/**
 * Collect all relative asset paths from dist/ directory for service worker precaching.
 * @param {string} distDir - Absolute path to dist directory
 * @returns {string[]} Array of relative asset paths (prefixed with /)
 */
function collectAssetPaths(distDir) {
  const paths = [];

  function walk(dir) {
    if (!fs.pathExistsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        // Skip .gitkeep files
        if (entry.name === '.gitkeep') continue;
        const relativePath = '/' + path.relative(distDir, fullPath).replace(/\\/g, '/');
        paths.push(relativePath);
      }
    }
  }

  walk(distDir);
  return paths;
}

/**
 * Build a dimensions map from ImageResults for the lazy loader.
 * Maps image src paths (as they appear in HTML) to {width, height}.
 * @param {ImageResult[]} imageResults - Processed image metadata
 * @returns {Map<string, {width: number, height: number}>}
 */
function buildDimensionsMap(imageResults) {
  const map = new Map();
  if (!imageResults || imageResults.length === 0) return map;

  for (const result of imageResults) {
    // Images in HTML typically reference src="img/..." paths
    const imgSrc = `img/${result.fallbackPath}`;
    map.set(imgSrc, { width: result.width, height: result.height });
    // Also set with leading slash for absolute references
    map.set(`/img/${result.fallbackPath}`, { width: result.width, height: result.height });
  }

  return map;
}

/** Service worker registration snippet inserted before </body> */
const SW_REGISTRATION_SNIPPET = `<script>if('serviceWorker' in navigator){navigator.serviceWorker.register('/service-worker.js');}</script>`;

/**
 * Main build process.
 */
async function build() {
  console.log('Building ecommerce-analytics-hub.co.uk...\n');

  // Clean dist directory
  await fs.remove(DIST_DIR);
  await fs.ensureDir(DIST_DIR);

  // ─── Step 1: Process images (to get ImageResults with dimensions) ───────────
  const srcImgDir = path.join(SRC_DIR, 'img');
  const distImgDir = path.join(DIST_DIR, 'img');
  let imageResults = [];

  if (await fs.pathExists(srcImgDir)) {
    console.log('  Processing images...');
    imageResults = await processAllImages(srcImgDir, distImgDir);
    console.log(`  Processed ${imageResults.length} image(s).`);
  }

  // Build dimensions map from image results for the lazy loader
  const dimensionsMap = buildDimensionsMap(imageResults);

  // ─── Step 2: CSS minification ──────────────────────────────────────────────
  const srcCssDir = path.join(SRC_DIR, 'css');
  const distCssDir = path.join(DIST_DIR, 'css');

  if (await fs.pathExists(srcCssDir)) {
    console.log('  Minifying CSS...');
    await minifyAllCss(srcCssDir, distCssDir);
  }

  // ─── Step 3: JS minification ───────────────────────────────────────────────
  const srcJsDir = path.join(SRC_DIR, 'js');
  const distJsDir = path.join(DIST_DIR, 'js');

  if (await fs.pathExists(srcJsDir)) {
    console.log('  Minifying JS...');
    await minifyAllJs(srcJsDir, distJsDir);
  }

  // ─── Step 4: HTML processing ───────────────────────────────────────────────
  // Find all HTML source files
  const htmlFiles = findHtmlFiles(SRC_DIR);

  if (htmlFiles.length === 0) {
    console.log('Warning: No HTML files found in src/. Nothing to build.');
    console.log('Build complete (empty).\n');
    return;
  }

  console.log(`\n  Found ${htmlFiles.length} HTML file(s) to process.\n`);

  // Read critical CSS once for all files
  const criticalCssPath = path.join(SRC_DIR, 'css', 'critical.css');
  let criticalCssContent = '';
  if (fs.existsSync(criticalCssPath)) {
    criticalCssContent = fs.readFileSync(criticalCssPath, 'utf-8');
  }

  // Warn if critical CSS exceeds 14KB gzipped
  warnIfCriticalCssExceedsLimit(criticalCssContent);

  // Process each HTML file
  for (const file of htmlFiles) {
    const relativePath = path.relative(SRC_DIR, file);
    console.log(`  Processing: ${relativePath}`);

    let html = fs.readFileSync(file, 'utf-8');

    // 1. Process include directives
    html = processIncludes(html);

    // 2. Inline critical CSS
    html = inlineCriticalCss(html, criticalCssContent);

    // 3. Inject resource hints (preconnect, preload, dns-prefetch)
    html = injectResourceHints(html);

    // 4. Defer non-critical CSS
    html = deferNonCriticalCss(html);

    // 5. Add defer attribute to script tags
    html = addDeferToScripts(html);

    // 6. Add lazy loading with dimensions from ImageResults
    html = addLazyLoadingAttributes(html, dimensionsMap);

    // 7. Transform img tags to picture elements with WebP sources
    html = transformImagesToPicture(html, imageResults);

    // 8. Add service worker registration before </body>
    if (html.includes('</body>')) {
      html = html.replace('</body>', `${SW_REGISTRATION_SNIPPET}\n</body>`);
    }

    // 9. Minify HTML
    html = minifyHtml(html);

    // Write to dist
    const destPath = path.join(DIST_DIR, relativePath);
    await fs.ensureDir(path.dirname(destPath));
    await fs.writeFile(destPath, html, 'utf-8');
  }

  // ─── Step 5: Copy remaining assets (data, etc.) ────────────────────────────
  console.log('\n  Copying remaining assets...');
  await copyAssets();

  // ─── Step 6: Generate service worker ───────────────────────────────────────
  console.log('  Generating service worker...');
  const assetPaths = collectAssetPaths(DIST_DIR);
  const buildVersion = new Date().toISOString();
  const swContent = generateServiceWorker(assetPaths, buildVersion);
  await fs.writeFile(path.join(DIST_DIR, 'service-worker.js'), swContent, 'utf-8');

  // ─── Step 7: Generate sitemap.xml ──────────────────────────────────────────
  console.log('  Generating sitemap.xml...');
  const sitemap = generateSitemap(htmlFiles);
  await fs.writeFile(path.join(DIST_DIR, 'sitemap.xml'), sitemap, 'utf-8');

  console.log(`\nBuild complete. Output in dist/\n`);
}

// Run build when executed directly
if (require.main === module) {
  build().catch((err) => {
    console.error('Build failed:', err.message);
    process.exit(1);
  });
}

/**
 * Transform img tags to picture elements with WebP sources.
 * For each <img> whose src matches an image in imageResults (by filename),
 * wraps it in a <picture> element with a WebP <source> and the original <img> as fallback.
 * Images already inside a <picture> element are left unchanged.
 *
 * @param {string} html - HTML content
 * @param {ImageResult[]} imageResults - Processed image metadata
 * @returns {string} HTML with picture elements
 */
function transformImagesToPicture(html, imageResults) {
  if (!imageResults || imageResults.length === 0) return html;

  // Build a lookup map from fallback filename to imageResult for fast matching
  const resultsByFallback = new Map();
  for (const result of imageResults) {
    // Use the fallbackPath (relative to img dir) as the key
    resultsByFallback.set(result.fallbackPath, result);
  }

  // Match all <img> tags
  const imgRegex = /<img\b[^>]*>/gi;

  return html.replace(imgRegex, (imgTag, offset) => {
    // Check if this <img> is already inside a <picture> element
    // Look backwards from the current position for <picture> that hasn't been closed
    const before = html.substring(0, offset);
    const lastPictureOpen = before.lastIndexOf('<picture');
    const lastPictureClose = before.lastIndexOf('</picture');
    if (lastPictureOpen > lastPictureClose) {
      // We're inside an unclosed <picture> element — skip
      return imgTag;
    }

    // Extract the src attribute from the img tag
    const srcMatch = imgTag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (!srcMatch) return imgTag;

    const imgSrc = srcMatch[1];

    // The img paths in HTML use "img/" prefix (e.g., src="img/hero/banner.jpg")
    // The imageResults paths are relative to the img directory (e.g., "hero/banner.jpg")
    // Strip the "img/" prefix to get the path we can compare against imageResults
    const imgPrefix = 'img/';
    let relativePath;
    if (imgSrc.startsWith(imgPrefix)) {
      relativePath = imgSrc.substring(imgPrefix.length);
    } else if (imgSrc.startsWith('/' + imgPrefix)) {
      relativePath = imgSrc.substring(('/' + imgPrefix).length);
    } else {
      // Can't match this image to our results
      return imgTag;
    }

    // Look up by fallbackPath
    const result = resultsByFallback.get(relativePath);
    if (!result) return imgTag;

    // Build the <picture> element with WebP source and original img fallback
    const webpSrcPath = `img/${result.webpPath}`;
    return `<picture><source type="image/webp" srcset="${webpSrcPath}"><${imgTag.substring(1)}</picture>`;
  });
}

// Export functions for testing and reuse
module.exports = {
  inlineCriticalCss,
  deferNonCriticalCss,
  warnIfCriticalCssExceedsLimit,
  findHtmlFiles,
  processIncludes,
  addPreconnectHints,
  addDeferToScripts,
  addLazyLoading,
  minifyHtml,
  generateSitemap,
  transformImagesToPicture,
  collectAssetPaths,
  buildDimensionsMap,
  copyAssets,
  build
};
