/* Feature: core-web-vitals-optimisation, Property 6: Picture element transformation */
/* Feature: core-web-vitals-optimisation, Property 7: Aspect ratio preservation */

'use strict';

const fc = require('fast-check');
const path = require('path');
const fs = require('fs-extra');
const sharp = require('sharp');
const { processImage } = require('../image-processor');
const { transformImagesToPicture } = require('../build');

/**
 * Property 7: Aspect ratio preservation
 *
 * For any source image with dimensions width W and height H, after the Image
 * Processor converts it to WebP, the output image dimensions SHALL have the
 * same aspect ratio (W/H) as the original within a tolerance of 0.01.
 *
 * Validates: Requirements 4.5
 */

const TMP_DIR = path.join(__dirname, '__tmp_prop7__');
const SRC_DIR = path.join(TMP_DIR, 'src');
const DIST_DIR = path.join(TMP_DIR, 'dist');

beforeEach(async () => {
  await fs.ensureDir(SRC_DIR);
  await fs.ensureDir(DIST_DIR);
});

afterEach(async () => {
  await fs.remove(TMP_DIR);
});

describe('Property 7: Aspect ratio preservation', () => {
  it('WebP output preserves the aspect ratio of the source image within tolerance 0.01', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 10, max: 2000 }),
        fc.integer({ min: 10, max: 2000 }),
        async (width, height) => {
          // Generate a source PNG with the given dimensions
          const filename = `test_${width}x${height}.png`;
          const srcPath = path.join(SRC_DIR, filename);

          const buffer = await sharp({
            create: {
              width,
              height,
              channels: 3,
              background: { r: 100, g: 150, b: 200 }
            }
          })
            .png()
            .toBuffer();
          await fs.writeFile(srcPath, buffer);

          // Process the image with the image processor
          const result = await processImage(srcPath, DIST_DIR);

          // Read the output WebP dimensions
          const webpPath = path.join(DIST_DIR, result.webpPath);
          const webpMetadata = await sharp(webpPath).metadata();

          // Compute aspect ratios
          const originalAspectRatio = width / height;
          const webpAspectRatio = webpMetadata.width / webpMetadata.height;

          // Verify aspect ratio is preserved within tolerance of 0.01
          expect(Math.abs(originalAspectRatio - webpAspectRatio)).toBeLessThanOrEqual(0.01);

          // Clean up generated files for this iteration
          await fs.remove(srcPath);
          await fs.remove(webpPath);
          const fallbackPath = path.join(DIST_DIR, result.fallbackPath);
          await fs.remove(fallbackPath);
        }
      ),
      { numRuns: 20 } // Lower iteration count for I/O-heavy image tests
    );
  });
});


/**
 * Property 6: Picture element transformation
 *
 * For any HTML document containing <img> elements that reference images with
 * available WebP conversions, after the transformer processes it, those <img>
 * elements SHALL be wrapped in <picture> elements containing a
 * <source type="image/webp"> with the WebP path and the original <img> as fallback.
 *
 * Validates: Requirements 4.3
 */

describe('Property 6: Picture element transformation', () => {
  // Generator for a valid image filename (alphanumeric with extension)
  const arbFilename = fc
    .tuple(
      fc.stringOf(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'), { minLength: 1, maxLength: 12 }),
      fc.constantFrom('.jpg', '.jpeg', '.png')
    )
    .map(([name, ext]) => name + ext);

  // Generator for an optional subdirectory path segment
  const arbSubdir = fc
    .stringOf(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'), { minLength: 0, maxLength: 8 })
    .map(s => (s.length > 0 ? s + '/' : ''));

  // Generator for an imageResult entry with matching paths
  const arbImageEntry = fc.tuple(arbSubdir, arbFilename).map(([subdir, filename]) => {
    const baseName = filename.replace(/\.[^.]+$/, '');
    return {
      fallbackPath: subdir + filename,
      webpPath: subdir + baseName + '.webp',
      width: 800,
      height: 600
    };
  });

  // Generator for extra HTML attributes on an img tag
  const arbExtraAttrs = fc
    .constantFrom('', ' alt="test"', ' class="img-fluid"', ' alt="photo" class="hero-img"', ' id="pic1"')

  it('wraps matching <img> elements in <picture> with WebP source and original fallback', () => {
    fc.assert(
      fc.property(
        fc.array(arbImageEntry, { minLength: 1, maxLength: 5 }),
        arbExtraAttrs,
        (imageEntries, extraAttrs) => {
          // Build HTML with <img> elements referencing the generated paths
          const imgTags = imageEntries.map(
            entry => `<img src="img/${entry.fallbackPath}"${extraAttrs}>`
          );
          const html = `<!DOCTYPE html><html><head></head><body>${imgTags.join('\n')}</body></html>`;

          // Run the transformer
          const result = transformImagesToPicture(html, imageEntries);

          // Verify each matching img is now inside a <picture> element
          for (const entry of imageEntries) {
            const expectedSource = `<source type="image/webp" srcset="img/${entry.webpPath}">`;
            const originalImg = `<img src="img/${entry.fallbackPath}"${extraAttrs}>`;

            // The output should contain a <picture> wrapping the source and img
            expect(result).toContain('<picture>');
            expect(result).toContain(expectedSource);
            expect(result).toContain(originalImg);
            expect(result).toContain(`${expectedSource}<img src="img/${entry.fallbackPath}"${extraAttrs}></picture>`);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('does not modify <img> elements without a matching imageResult', () => {
    fc.assert(
      fc.property(
        arbImageEntry,
        (entry) => {
          // Create HTML with an img that does NOT match the imageResults
          const unmatchedImg = '<img src="img/unmatched/photo.jpg" alt="no match">';
          const html = `<html><body>${unmatchedImg}</body></html>`;

          // Provide imageResults with a different path
          const result = transformImagesToPicture(html, [entry]);

          // The unmatched img should remain unchanged (no <picture> wrapper)
          expect(result).toContain(unmatchedImg);
          expect(result).not.toContain('<picture>');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('does not double-wrap <img> elements already inside a <picture>', () => {
    fc.assert(
      fc.property(
        arbImageEntry,
        (entry) => {
          // Create HTML where the img is already inside a <picture>
          const imgTag = `<img src="img/${entry.fallbackPath}">`;
          const html = `<html><body><picture><source type="image/webp" srcset="img/${entry.webpPath}">${imgTag}</picture></body></html>`;

          const result = transformImagesToPicture(html, [entry]);

          // Count <picture> occurrences — should still be exactly 1
          const pictureCount = (result.match(/<picture>/g) || []).length;
          expect(pictureCount).toBe(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});
