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
const { minify } = require('html-minifier');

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
 * Inline critical.css content into a <style> tag in the <head>.
 * Also removes any existing <link> references to critical.css since the content
 * is now inlined.
 */
function inlineCriticalCss(html) {
  const criticalCssPath = path.join(SRC_DIR, 'css', 'critical.css');

  if (!fs.existsSync(criticalCssPath)) {
    // No critical CSS to inline — skip silently
    return html;
  }

  const criticalCss = fs.readFileSync(criticalCssPath, 'utf-8').trim();

  if (!criticalCss) return html;

  const styleTag = `<style>${criticalCss}</style>`;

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
 * media="print" onload pattern. Critical CSS is already inlined.
 */
function deferNonCriticalCss(html) {
  // Match non-critical stylesheet links (main.css and comparison-tables.css)
  // Handles absolute (/css/), relative (css/), and parent-relative (../css/) paths
  // Skip links that already have media="print" onload (already deferred)
  const nonCriticalCssRegex = /<link\s+rel="stylesheet"\s+href="((?:\.\.\/|\/)?css\/(?:main|comparison-tables)\.css)"[^>]*>/gi;

  return html.replace(nonCriticalCssRegex, (match, href) => {
    // Skip if this link is already deferred (has onload or media=print)
    if (/onload|media\s*=\s*["']print/i.test(match)) return match;

    return `<link rel="preload" href="${href}" as="style" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="${href}"></noscript>`;
  });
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
 */
async function copyAssets() {
  const assetDirs = ['css', 'js', 'img', 'data'];

  for (const dir of assetDirs) {
    const srcPath = path.join(SRC_DIR, dir);
    const destPath = path.join(DIST_DIR, dir);

    if (await fs.pathExists(srcPath)) {
      await fs.copy(srcPath, destPath, {
        filter: (src) => !src.endsWith('.gitkeep')
      });
    }
  }
}

/**
 * Main build process.
 */
async function build() {
  console.log('Building ecommerce-analytics-hub.co.uk...\n');

  // Clean dist directory
  await fs.remove(DIST_DIR);
  await fs.ensureDir(DIST_DIR);

  // Find all HTML source files
  const htmlFiles = findHtmlFiles(SRC_DIR);

  if (htmlFiles.length === 0) {
    console.log('Warning: No HTML files found in src/. Nothing to build.');
    console.log('Build complete (empty).\n');
    return;
  }

  console.log(`Found ${htmlFiles.length} HTML file(s) to process.\n`);

  // Process each HTML file
  for (const file of htmlFiles) {
    const relativePath = path.relative(SRC_DIR, file);
    console.log(`  Processing: ${relativePath}`);

    let html = fs.readFileSync(file, 'utf-8');

    // 1. Process include directives
    html = processIncludes(html);

    // 2. Inline critical CSS
    html = inlineCriticalCss(html);

    // 3. Add preconnect hints for external resources
    html = addPreconnectHints(html);

    // 4. Defer non-critical CSS
    html = deferNonCriticalCss(html);

    // 5. Add defer attribute to script tags
    html = addDeferToScripts(html);

    // 6. Add lazy-loading to below-fold images
    html = addLazyLoading(html);

    // 7. Minify HTML
    html = minifyHtml(html);

    // Write to dist
    const destPath = path.join(DIST_DIR, relativePath);
    await fs.ensureDir(path.dirname(destPath));
    await fs.writeFile(destPath, html, 'utf-8');
  }

  // 8. Copy assets
  console.log('\n  Copying assets...');
  await copyAssets();

  // 9. Generate sitemap.xml
  console.log('  Generating sitemap.xml...');
  const sitemap = generateSitemap(htmlFiles);
  await fs.writeFile(path.join(DIST_DIR, 'sitemap.xml'), sitemap, 'utf-8');

  console.log(`\nBuild complete. Output in dist/\n`);
}

// Run build
build().catch((err) => {
  console.error('Build failed:', err.message);
  process.exit(1);
});
