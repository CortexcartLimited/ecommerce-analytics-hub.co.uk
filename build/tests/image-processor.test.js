'use strict';

const path = require('path');
const fs = require('fs-extra');
const sharp = require('sharp');
const { processImage, processAllImages, categoriseImage } = require('../image-processor');

// Use a temporary directory for test outputs
const TMP_DIR = path.join(__dirname, '__tmp_img_test__');
const SRC_DIR = path.join(TMP_DIR, 'src');
const DIST_DIR = path.join(TMP_DIR, 'dist');

/**
 * Create a test image using sharp.
 * @param {string} filePath - Absolute path to write the image
 * @param {object} opts - Options for width, height, format
 */
async function createTestImage(filePath, { width = 200, height = 150, format = 'png' } = {}) {
  await fs.ensureDir(path.dirname(filePath));
  const buffer = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 128, g: 64, b: 32 }
    }
  })
    .toFormat(format)
    .toBuffer();
  await fs.writeFile(filePath, buffer);
}

beforeEach(async () => {
  await fs.ensureDir(SRC_DIR);
  await fs.ensureDir(DIST_DIR);
});

afterEach(async () => {
  await fs.remove(TMP_DIR);
});

describe('categoriseImage', () => {
  test('categorises paths containing "hero" as hero', () => {
    expect(categoriseImage('img/hero/banner.jpg')).toBe('hero');
    expect(categoriseImage('/some/path/hero/image.png')).toBe('hero');
  });

  test('categorises paths containing "video-thumbnails" as thumbnail', () => {
    expect(categoriseImage('img/video-thumbnails/thumb1.jpg')).toBe('thumbnail');
    expect(categoriseImage('/path/video-thumbnails/clip.png')).toBe('thumbnail');
  });

  test('categorises other paths as general', () => {
    expect(categoriseImage('img/platforms/logo.png')).toBe('general');
    expect(categoriseImage('img/icons/arrow.png')).toBe('general');
    expect(categoriseImage('photo.jpg')).toBe('general');
  });

  test('handles Windows-style backslashes', () => {
    expect(categoriseImage('img\\hero\\banner.jpg')).toBe('hero');
    expect(categoriseImage('img\\video-thumbnails\\thumb.png')).toBe('thumbnail');
  });
});

describe('processImage', () => {
  test('converts a PNG to WebP and retains original as fallback', async () => {
    const srcPath = path.join(SRC_DIR, 'platforms', 'test.png');
    await createTestImage(srcPath, { width: 300, height: 200 });

    const result = await processImage(srcPath, DIST_DIR);

    // WebP file should exist
    expect(await fs.pathExists(path.join(DIST_DIR, result.webpPath))).toBe(true);
    // Fallback file should exist
    expect(await fs.pathExists(path.join(DIST_DIR, result.fallbackPath))).toBe(true);

    expect(result.width).toBe(300);
    expect(result.height).toBe(200);
    expect(result.webpPath).toMatch(/\.webp$/);
    expect(result.fallbackPath).toMatch(/\.png$/);
    expect(result.category).toBe('general');
    expect(result.originalSize).toBeGreaterThan(0);
    expect(result.webpSize).toBeGreaterThan(0);
  });

  test('converts a JPEG to WebP', async () => {
    const srcPath = path.join(SRC_DIR, 'hero', 'banner.jpg');
    await createTestImage(srcPath, { width: 800, height: 400, format: 'jpeg' });

    const result = await processImage(srcPath, DIST_DIR);

    expect(result.webpPath).toMatch(/\.webp$/);
    expect(result.fallbackPath).toMatch(/\.jpg$/);
    expect(result.width).toBe(800);
    expect(result.height).toBe(400);
    expect(result.category).toBe('hero');
  });

  test('categorises hero images correctly from srcPath', async () => {
    const srcPath = path.join(SRC_DIR, 'hero', 'main.png');
    await createTestImage(srcPath, { width: 100, height: 100 });

    const result = await processImage(srcPath, DIST_DIR);
    expect(result.category).toBe('hero');
  });

  test('categorises video-thumbnails correctly from srcPath', async () => {
    const srcPath = path.join(SRC_DIR, 'video-thumbnails', 'clip.png');
    await createTestImage(srcPath, { width: 100, height: 100 });

    const result = await processImage(srcPath, DIST_DIR);
    expect(result.category).toBe('thumbnail');
  });

  test('preserves aspect ratio (no resize)', async () => {
    const srcPath = path.join(SRC_DIR, 'general', 'wide.png');
    await createTestImage(srcPath, { width: 1920, height: 1080 });

    const result = await processImage(srcPath, DIST_DIR);
    expect(result.width).toBe(1920);
    expect(result.height).toBe(1080);

    // Verify the WebP output has the same dimensions
    const webpMeta = await sharp(path.join(DIST_DIR, result.webpPath)).metadata();
    expect(webpMeta.width).toBe(1920);
    expect(webpMeta.height).toBe(1080);
  });
});

describe('processAllImages', () => {
  test('processes all JPEG and PNG files recursively', async () => {
    await createTestImage(path.join(SRC_DIR, 'hero', 'banner.png'), { width: 400, height: 200 });
    await createTestImage(path.join(SRC_DIR, 'video-thumbnails', 'thumb.jpg'), { width: 320, height: 180, format: 'jpeg' });
    await createTestImage(path.join(SRC_DIR, 'platforms', 'logo.png'), { width: 64, height: 64 });

    const results = await processAllImages(SRC_DIR, DIST_DIR);

    expect(results).toHaveLength(3);

    const categories = results.map(r => r.category).sort();
    expect(categories).toEqual(['general', 'hero', 'thumbnail']);

    // Verify each result has proper structure
    for (const result of results) {
      expect(result.webpPath).toBeTruthy();
      expect(result.fallbackPath).toBeTruthy();
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);
      expect(result.originalSize).toBeGreaterThan(0);
      expect(result.webpSize).toBeGreaterThan(0);
      expect(['hero', 'thumbnail', 'general']).toContain(result.category);
    }
  });

  test('preserves directory structure in output', async () => {
    await createTestImage(path.join(SRC_DIR, 'hero', 'banner.png'), { width: 200, height: 100 });
    await createTestImage(path.join(SRC_DIR, 'platforms', 'logo.png'), { width: 64, height: 64 });

    const results = await processAllImages(SRC_DIR, DIST_DIR);

    // Hero image should be in hero subdirectory
    const heroResult = results.find(r => r.category === 'hero');
    expect(heroResult.webpPath).toMatch(/^hero\//);
    expect(heroResult.fallbackPath).toMatch(/^hero\//);

    // General image should be in platforms subdirectory
    const generalResult = results.find(r => r.category === 'general');
    expect(generalResult.webpPath).toMatch(/^platforms\//);
    expect(generalResult.fallbackPath).toMatch(/^platforms\//);
  });

  test('skips non-image files', async () => {
    await createTestImage(path.join(SRC_DIR, 'hero', 'banner.png'), { width: 200, height: 100 });
    await fs.writeFile(path.join(SRC_DIR, 'readme.txt'), 'not an image');
    await fs.writeFile(path.join(SRC_DIR, 'data.json'), '{}');

    const results = await processAllImages(SRC_DIR, DIST_DIR);
    expect(results).toHaveLength(1);
  });

  test('handles empty source directory', async () => {
    const results = await processAllImages(SRC_DIR, DIST_DIR);
    expect(results).toEqual([]);
  });

  test('skips corrupt images and continues processing', async () => {
    await createTestImage(path.join(SRC_DIR, 'good.png'), { width: 100, height: 100 });
    // Write a corrupt "image" file
    await fs.ensureDir(path.join(SRC_DIR));
    await fs.writeFile(path.join(SRC_DIR, 'corrupt.png'), 'not a valid image');

    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const results = await processAllImages(SRC_DIR, DIST_DIR);

    // Should have processed the good image
    expect(results.length).toBeGreaterThanOrEqual(1);
    // Should have warned about the corrupt image
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
