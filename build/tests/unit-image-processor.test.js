'use strict';

const path = require('path');
const fs = require('fs-extra');
const sharp = require('sharp');
const { processImage } = require('../image-processor');

const TMP_DIR = path.join(__dirname, '__tmp_size_budget_test__');
const DIST_DIR = path.join(TMP_DIR, 'dist');

beforeEach(async () => {
  await fs.ensureDir(TMP_DIR);
  await fs.ensureDir(DIST_DIR);
});

afterEach(async () => {
  await fs.remove(TMP_DIR);
});

describe('Image size budgets (Requirement 4.4)', () => {
  test('hero images compress below 100KB', async () => {
    // Create a large PNG in a hero directory to exercise compression
    const heroDir = path.join(TMP_DIR, 'src', 'hero');
    await fs.ensureDir(heroDir);
    const srcPath = path.join(heroDir, 'large-hero.png');

    // Generate a 1920x1080 image with random-ish noise pattern to make it large
    const buffer = await sharp({
      create: {
        width: 1920,
        height: 1080,
        channels: 3,
        background: { r: 200, g: 100, b: 50 }
      }
    })
      .png()
      .toBuffer();

    await fs.writeFile(srcPath, buffer);

    const result = await processImage(srcPath, DIST_DIR);

    expect(result.category).toBe('hero');
    expect(result.webpSize).toBeLessThan(102400); // 100KB budget
  });

  test('thumbnail images compress below 50KB', async () => {
    // Create a PNG in a video-thumbnails directory
    const thumbDir = path.join(TMP_DIR, 'src', 'video-thumbnails');
    await fs.ensureDir(thumbDir);
    const srcPath = path.join(thumbDir, 'large-thumb.png');

    // Generate a 640x360 image to exercise compression
    const buffer = await sharp({
      create: {
        width: 640,
        height: 360,
        channels: 3,
        background: { r: 150, g: 75, b: 200 }
      }
    })
      .png()
      .toBuffer();

    await fs.writeFile(srcPath, buffer);

    const result = await processImage(srcPath, DIST_DIR);

    expect(result.category).toBe('thumbnail');
    expect(result.webpSize).toBeLessThan(51200); // 50KB budget
  });
});
