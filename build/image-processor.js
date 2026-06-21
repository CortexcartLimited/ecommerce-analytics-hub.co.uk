/**
 * Image Processor Module
 *
 * Converts source images to WebP format with fallback, extracts dimensions,
 * and enforces size budgets per image category (hero, thumbnail, general).
 *
 * Uses the `sharp` library for fast image conversion and metadata extraction.
 *
 * @module build/image-processor
 * @see Requirements 4.1, 4.2, 4.4, 4.5
 */

'use strict';

const path = require('path');
const fs = require('fs-extra');
const sharp = require('sharp');

/** Size budgets in bytes */
const SIZE_BUDGETS = {
  hero: 102400,      // 100KB
  thumbnail: 51200,  // 50KB
  general: Infinity  // No strict budget
};

/** Starting quality for WebP conversion */
const INITIAL_QUALITY = 80;

/** Minimum quality to prevent excessive degradation */
const MIN_QUALITY = 20;

/** Quality reduction step when file exceeds budget */
const QUALITY_STEP = 10;

/**
 * Determine the image category based on its path.
 * - Paths containing 'hero' → hero
 * - Paths containing 'video-thumbnails' → thumbnail
 * - Everything else → general
 *
 * @param {string} imagePath - Path of the image (absolute or relative)
 * @returns {'hero' | 'thumbnail' | 'general'}
 */
function categoriseImage(imagePath) {
  const normalised = imagePath.replace(/\\/g, '/');
  if (normalised.includes('hero')) return 'hero';
  if (normalised.includes('video-thumbnails')) return 'thumbnail';
  return 'general';
}

/**
 * Process a single source image.
 *
 * Converts the image to WebP format, enforcing size budgets by adaptively
 * reducing quality. Also copies the original file as a fallback.
 *
 * @param {string} srcPath - Absolute path to source image
 * @param {string} destDir - Absolute path to output directory
 * @returns {Promise<ImageResult>}
 */
async function processImage(srcPath, destDir) {
  const filename = path.basename(srcPath);
  const ext = path.extname(filename).toLowerCase();
  const nameWithoutExt = path.basename(filename, ext);
  const webpFilename = `${nameWithoutExt}.webp`;

  // Ensure destination directory exists
  await fs.ensureDir(destDir);

  const webpDestPath = path.join(destDir, webpFilename);
  const fallbackDestPath = path.join(destDir, filename);

  // Extract metadata (width, height) from the source image
  const metadata = await sharp(srcPath).metadata();
  const width = metadata.width;
  const height = metadata.height;

  // Determine category based on the source path
  const category = categoriseImage(srcPath);

  // Get original file size
  const originalStats = await fs.stat(srcPath);
  const originalSize = originalStats.size;

  // Convert to WebP with adaptive quality to meet size budget
  const budget = SIZE_BUDGETS[category];
  let quality = INITIAL_QUALITY;
  let webpBuffer;

  while (quality >= MIN_QUALITY) {
    webpBuffer = await sharp(srcPath)
      .webp({ quality })
      .toBuffer();

    if (webpBuffer.length <= budget || quality <= MIN_QUALITY) {
      break;
    }

    quality -= QUALITY_STEP;
  }

  // Write WebP file
  await fs.writeFile(webpDestPath, webpBuffer);

  // Copy original file as fallback (do NOT re-encode)
  await fs.copy(srcPath, fallbackDestPath);

  // Calculate relative paths from destDir
  const webpRelative = path.relative(destDir, webpDestPath).replace(/\\/g, '/');
  const fallbackRelative = path.relative(destDir, fallbackDestPath).replace(/\\/g, '/');

  return {
    webpPath: webpRelative,
    fallbackPath: fallbackRelative,
    width,
    height,
    category,
    originalSize,
    webpSize: webpBuffer.length
  };
}

/**
 * Recursively find all image files (JPEG, PNG) in a directory.
 *
 * @param {string} dir - Directory to search
 * @returns {string[]} Array of absolute paths to image files
 */
function findImageFiles(dir) {
  const results = [];

  if (!fs.pathExistsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      results.push(...findImageFiles(fullPath));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (['.jpg', '.jpeg', '.png'].includes(ext)) {
        results.push(fullPath);
      }
    }
  }

  return results;
}

/**
 * Process all images in the source directory.
 *
 * Finds all JPEG and PNG images recursively, converts each to WebP,
 * and returns metadata for all successfully processed images.
 * Corrupt or unprocessable images are logged and skipped.
 *
 * @param {string} srcImgDir - Source images directory
 * @param {string} distImgDir - Destination images directory
 * @returns {Promise<ImageResult[]>}
 */
async function processAllImages(srcImgDir, distImgDir) {
  await fs.ensureDir(distImgDir);

  const imageFiles = findImageFiles(srcImgDir);
  const results = [];

  for (const imgPath of imageFiles) {
    try {
      // Determine the subdirectory relative to srcImgDir for proper output structure
      const relativeDir = path.relative(srcImgDir, path.dirname(imgPath));
      const outputDir = path.join(distImgDir, relativeDir);
      await fs.ensureDir(outputDir);

      const result = await processImageInDir(imgPath, srcImgDir, outputDir, distImgDir);
      results.push(result);
    } catch (err) {
      console.warn(`Warning: Could not process image "${imgPath}": ${err.message}`);
    }
  }

  return results;
}

/**
 * Process a single image with full directory context.
 * This is the internal implementation used by processAllImages
 * that properly handles the relative path structure.
 *
 * @param {string} srcPath - Absolute path to source image
 * @param {string} srcImgDir - Root source images directory (for category detection)
 * @param {string} outputDir - Absolute output directory for this image
 * @param {string} distImgDir - Root destination images directory (for relative path calculation)
 * @returns {Promise<ImageResult>}
 */
async function processImageInDir(srcPath, srcImgDir, outputDir, distImgDir) {
  const filename = path.basename(srcPath);
  const ext = path.extname(filename).toLowerCase();
  const nameWithoutExt = path.basename(filename, ext);
  const webpFilename = `${nameWithoutExt}.webp`;

  const webpDestPath = path.join(outputDir, webpFilename);
  const fallbackDestPath = path.join(outputDir, filename);

  // Extract metadata (width, height) from the source image
  const metadata = await sharp(srcPath).metadata();
  const width = metadata.width;
  const height = metadata.height;

  // Determine category based on relative path from source images root
  const relativePath = path.relative(srcImgDir, srcPath);
  const category = categoriseImage(relativePath);

  // Get original file size
  const originalStats = await fs.stat(srcPath);
  const originalSize = originalStats.size;

  // Convert to WebP with adaptive quality to meet size budget
  const budget = SIZE_BUDGETS[category];
  let quality = INITIAL_QUALITY;
  let webpBuffer;

  while (quality >= MIN_QUALITY) {
    webpBuffer = await sharp(srcPath)
      .webp({ quality })
      .toBuffer();

    if (webpBuffer.length <= budget || quality <= MIN_QUALITY) {
      break;
    }

    quality -= QUALITY_STEP;
  }

  // Write WebP file
  await fs.writeFile(webpDestPath, webpBuffer);

  // Copy original file as fallback (do NOT re-encode)
  await fs.copy(srcPath, fallbackDestPath);

  // Calculate relative paths from distImgDir
  const webpRelative = path.relative(distImgDir, webpDestPath).replace(/\\/g, '/');
  const fallbackRelative = path.relative(distImgDir, fallbackDestPath).replace(/\\/g, '/');

  return {
    webpPath: webpRelative,
    fallbackPath: fallbackRelative,
    width,
    height,
    category,
    originalSize,
    webpSize: webpBuffer.length
  };
}

module.exports = { processImage, processAllImages, categoriseImage };
