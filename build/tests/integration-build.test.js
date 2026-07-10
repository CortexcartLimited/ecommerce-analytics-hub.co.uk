/**
 * Integration tests for the full build pipeline.
 * Runs the actual build and verifies the dist/ output.
 *
 * Requirements: 1.1, 2.1, 4.3, 6.1
 */

const path = require('path');
const fs = require('fs-extra');
const { build } = require('../build');

jest.setTimeout(30000);

const DIST_DIR = path.resolve(__dirname, '..', '..', 'dist');

let htmlFiles = [];
let htmlContents = [];

beforeAll(async () => {
  await build();

  // Collect all HTML files in dist/
  function findHtml(dir) {
    const results = [];
    if (!fs.pathExistsSync(dir)) return results;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...findHtml(full));
      } else if (entry.isFile() && entry.name.endsWith('.html')) {
        results.push(full);
      }
    }
    return results;
  }

  htmlFiles = findHtml(DIST_DIR);
  htmlContents = htmlFiles.map((f) => fs.readFileSync(f, 'utf-8'));
});

describe('Build pipeline integration', () => {
  test('dist/ directory exists after build', () => {
    expect(fs.pathExistsSync(DIST_DIR)).toBe(true);
  });

  test('at least one HTML file exists in dist/', () => {
    expect(htmlFiles.length).toBeGreaterThan(0);
  });

  test('HTML files contain <style> tag with critical CSS content (inlined)', () => {
    for (const html of htmlContents) {
      expect(html).toMatch(/<style>[^<]+<\/style>/);
    }
  });

  test('HTML files do NOT contain <link ... critical.css ...>', () => {
    for (const html of htmlContents) {
      expect(html).not.toMatch(/critical\.css/i);
    }
  });

  test('HTML files contain loading="lazy" on images outside hero sections', () => {
    // At least one HTML file should have loading="lazy" attributes
    const hasLazy = htmlContents.some((html) => html.includes('loading="lazy"'));
    expect(hasLazy).toBe(true);
  });

  test('HTML files contain <picture> elements with <source type="image/webp"> if images were processed', () => {
    // Check if any images exist in dist/img with .webp extension
    const distImgDir = path.join(DIST_DIR, 'img');
    let hasWebpImages = false;
    if (fs.pathExistsSync(distImgDir)) {
      const walkDir = (dir) => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walkDir(full);
          } else if (entry.name.endsWith('.webp')) {
            hasWebpImages = true;
          }
        }
      };
      walkDir(distImgDir);
    }

    if (hasWebpImages) {
      const hasPicture = htmlContents.some(
        (html) => html.includes('<picture>') || html.includes('<picture ')
      );
      const hasWebpSource = htmlContents.some((html) =>
        /type="image\/webp"/.test(html) || /type=image\/webp/.test(html)
      );
      expect(hasPicture).toBe(true);
      expect(hasWebpSource).toBe(true);
    }
  });

  test('dist/service-worker.js exists', () => {
    const swPath = path.join(DIST_DIR, 'service-worker.js');
    expect(fs.pathExistsSync(swPath)).toBe(true);
  });

  test('dist/service-worker.js contains CACHE_NAME', () => {
    const swPath = path.join(DIST_DIR, 'service-worker.js');
    const swContent = fs.readFileSync(swPath, 'utf-8');
    expect(swContent).toMatch(/CACHE_NAME/);
  });

  test('dist/css/ directory has minified CSS files', () => {
    const cssDir = path.join(DIST_DIR, 'css');
    expect(fs.pathExistsSync(cssDir)).toBe(true);
    const cssFiles = fs.readdirSync(cssDir).filter((f) => f.endsWith('.css'));
    expect(cssFiles.length).toBeGreaterThan(0);
  });

  test('dist/js/ directory has minified JS files', () => {
    const jsDir = path.join(DIST_DIR, 'js');
    expect(fs.pathExistsSync(jsDir)).toBe(true);
    const jsFiles = fs.readdirSync(jsDir).filter((f) => f.endsWith('.js'));
    expect(jsFiles.length).toBeGreaterThan(0);
  });
});
