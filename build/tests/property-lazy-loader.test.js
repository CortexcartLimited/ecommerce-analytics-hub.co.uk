/**
 * Property-Based Tests: Lazy Loader
 *
 * Tests for lazy loading correctness properties.
 */

'use strict';

const fc = require('fast-check');
const { addLazyLoadingAttributes } = require('../lazy-loader');

/* Feature: core-web-vitals-optimisation, Property 1: Lazy loading correctness */

// ─── Generators ──────────────────────────────────────────────────────────────

/**
 * Generate a random image src path.
 */
const imgSrcArbitrary = fc.oneof(
  fc.constantFrom(
    'photo.jpg', 'banner.png', 'icon.svg', 'thumb.webp',
    'img/products/item-1.jpg', 'img/hero/main.jpg', 'assets/bg.png',
    'images/card.jpg', 'media/video-thumb.png', 'uploads/user-pic.jpg'
  ),
  fc.stringOf(
    fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz-_/'.split('')),
    { minLength: 3, maxLength: 20 }
  ).map(s => s.replace(/^[-_/]+|[-_/]+$/g, 'img') + '.jpg')
);

/**
 * Generate a random alt text value.
 */
const altTextArbitrary = fc.constantFrom(
  'photo', 'banner', 'icon', 'thumbnail', 'product image',
  'hero background', 'logo', 'avatar', 'chart', 'diagram'
);

/**
 * Generate a plain img tag (no loading attribute, outside hero section).
 * These should get loading="lazy" and decoding="async" added.
 */
const plainImgArbitrary = fc.tuple(imgSrcArbitrary, altTextArbitrary).map(
  ([src, alt]) => `<img src="${src}" alt="${alt}">`
);

/**
 * Generate an img tag with an existing loading attribute.
 * These should remain unchanged.
 */
const imgWithLoadingArbitrary = fc.tuple(
  imgSrcArbitrary,
  altTextArbitrary,
  fc.constantFrom('eager', 'lazy', 'auto')
).map(([src, alt, loadingVal]) => `<img src="${src}" loading="${loadingVal}" alt="${alt}">`);

/**
 * Generate a hero section class name containing "hero".
 */
const heroClassArbitrary = fc.constantFrom(
  'hero', 'hero-section', 'site-hero', 'hero-banner',
  'page-hero', 'hero-area', 'main-hero'
);

/**
 * Generate a container tag name for hero sections.
 */
const heroTagArbitrary = fc.constantFrom('section', 'div', 'header', 'article');

/**
 * Generate an HTML document with a mix of images:
 * - plain images outside hero (should get lazy loading)
 * - images with existing loading attributes outside hero (should stay unchanged)
 * - images inside hero sections (should stay unchanged)
 *
 * Returns an object with the HTML and metadata about what to expect.
 */
const htmlDocumentArbitrary = fc.record({
  plainImages: fc.array(plainImgArbitrary, { minLength: 0, maxLength: 4 }),
  imagesWithLoading: fc.array(imgWithLoadingArbitrary, { minLength: 0, maxLength: 3 }),
  heroImages: fc.array(
    fc.tuple(plainImgArbitrary, heroClassArbitrary, heroTagArbitrary),
    { minLength: 0, maxLength: 3 }
  )
}).filter(({ plainImages, imagesWithLoading, heroImages }) =>
  // Ensure at least one image exists in the document
  plainImages.length + imagesWithLoading.length + heroImages.length > 0
).map(({ plainImages, imagesWithLoading, heroImages }) => {
  // Build the HTML body
  const parts = [];

  // Hero sections with images inside
  for (const [imgTag, heroClass, heroTag] of heroImages) {
    parts.push(`<${heroTag} class="${heroClass}">\n  <div class="container">\n    ${imgTag}\n  </div>\n</${heroTag}>`);
  }

  // Non-hero content area with plain images
  if (plainImages.length > 0) {
    parts.push(`<section class="content">\n  ${plainImages.join('\n  ')}\n</section>`);
  }

  // Non-hero content area with images that already have loading attributes
  if (imagesWithLoading.length > 0) {
    parts.push(`<div class="gallery">\n  ${imagesWithLoading.join('\n  ')}\n</div>`);
  }

  const html = `<!DOCTYPE html>\n<html>\n<head><title>Test</title></head>\n<body>\n${parts.join('\n')}\n</body>\n</html>`;

  return {
    html,
    plainImageCount: plainImages.length,
    imagesWithLoadingCount: imagesWithLoading.length,
    heroImageCount: heroImages.length,
    plainImages,
    imagesWithLoading,
    heroImages
  };
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Count occurrences of a regex in a string.
 */
function countMatches(str, regex) {
  const matches = str.match(regex);
  return matches ? matches.length : 0;
}

/**
 * Extract all img tags from HTML.
 */
function extractImgTags(html) {
  const matches = html.match(/<img\b[^>]*\/?>/gi);
  return matches || [];
}

/**
 * Check if an img tag has loading attribute.
 */
function hasLoadingAttr(imgTag) {
  return /\bloading\s*=/i.test(imgTag);
}

/**
 * Get the loading attribute value from an img tag.
 */
function getLoadingValue(imgTag) {
  const match = imgTag.match(/\bloading\s*=\s*["']([^"']*)["']/i);
  return match ? match[1] : null;
}

/**
 * Check if an img tag has decoding="async".
 */
function hasDecodingAsync(imgTag) {
  return /\bdecoding\s*=\s*["']async["']/i.test(imgTag);
}

/**
 * Get the src attribute value from an img tag.
 */
function getSrc(imgTag) {
  const match = imgTag.match(/\bsrc\s*=\s*["']([^"']*)["']/i);
  return match ? match[1] : null;
}

// ─── Property Tests ──────────────────────────────────────────────────────────

/**
 * Validates: Requirements 1.1, 1.2, 1.4
 *
 * For any HTML document containing <img> elements, after the Lazy Loader
 * processes it: (a) all images outside hero sections that did not already have
 * a loading attribute SHALL have loading="lazy" and decoding="async" added,
 * (b) all images with an existing loading attribute SHALL remain unchanged,
 * and (c) all images inside hero sections SHALL remain unchanged.
 */
describe('Property 1: Lazy loading correctness', () => {
  const seed = Date.now();
  console.log(`fast-check seed (Property 1): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('(a) Plain images outside hero sections get loading="lazy" and decoding="async"', () => {
    fc.assert(
      fc.property(htmlDocumentArbitrary, ({ html, plainImages }) => {
        const result = addLazyLoadingAttributes(html, new Map());

        // Each plain image (outside hero) should now have loading="lazy"
        for (const originalImg of plainImages) {
          const src = getSrc(originalImg);
          // Find the corresponding img in the output by its src
          const outputImgs = extractImgTags(result).filter(img => getSrc(img) === src);

          if (outputImgs.length === 0) {
            throw new Error(
              `Could not find image with src="${src}" in output.\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }

          // At least one of the matching imgs should have loading="lazy"
          const hasLazy = outputImgs.some(img => getLoadingValue(img) === 'lazy');
          if (!hasLazy) {
            throw new Error(
              `Image with src="${src}" outside hero section should have loading="lazy".\n` +
              `Found tags: ${outputImgs.join(', ')}\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }

          // At least one of the matching imgs should have decoding="async"
          const hasDecoding = outputImgs.some(img => hasDecodingAsync(img));
          if (!hasDecoding) {
            throw new Error(
              `Image with src="${src}" outside hero section should have decoding="async".\n` +
              `Found tags: ${outputImgs.join(', ')}\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });

  test('(b) Images with existing loading attribute remain unchanged', () => {
    fc.assert(
      fc.property(htmlDocumentArbitrary, ({ html, imagesWithLoading }) => {
        const result = addLazyLoadingAttributes(html, new Map());

        for (const originalImg of imagesWithLoading) {
          const src = getSrc(originalImg);
          const originalLoading = getLoadingValue(originalImg);

          // Find the corresponding img in the output
          const outputImgs = extractImgTags(result).filter(img => getSrc(img) === src);

          if (outputImgs.length === 0) {
            throw new Error(
              `Could not find image with src="${src}" in output.\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }

          // The loading attribute value should remain the same
          const matchingImg = outputImgs.find(img => getLoadingValue(img) === originalLoading);
          if (!matchingImg) {
            throw new Error(
              `Image with src="${src}" had loading="${originalLoading}" which should be preserved.\n` +
              `Found tags: ${outputImgs.join(', ')}\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }

          // The loading attribute count should still be 1 (not duplicated)
          const loadingMatches = matchingImg.match(/\bloading\s*=/gi);
          if (loadingMatches && loadingMatches.length > 1) {
            throw new Error(
              `Image with src="${src}" has duplicated loading attribute.\n` +
              `Tag: ${matchingImg}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });

  test('(c) Images inside hero sections remain unchanged', () => {
    fc.assert(
      fc.property(htmlDocumentArbitrary, ({ html, heroImages }) => {
        const result = addLazyLoadingAttributes(html, new Map());

        for (const [originalImg] of heroImages) {
          // The original img tag should appear unchanged in the output
          if (!result.includes(originalImg)) {
            const src = getSrc(originalImg);
            // Try finding the image by src in output to check it wasn't modified
            const outputImgs = extractImgTags(result).filter(img => getSrc(img) === src);

            if (outputImgs.length === 0) {
              throw new Error(
                `Hero image with src="${src}" disappeared from output.\n` +
                `Original tag: ${originalImg}\n` +
                `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
              );
            }

            // Verify no loading attribute was added
            const heroOutputImg = outputImgs[0];
            if (hasLoadingAttr(heroOutputImg) && !hasLoadingAttr(originalImg)) {
              throw new Error(
                `Hero image with src="${src}" should not have loading attribute added.\n` +
                `Original: ${originalImg}\n` +
                `Output: ${heroOutputImg}`
              );
            }

            // Verify no decoding attribute was added
            if (hasDecodingAsync(heroOutputImg) && !/\bdecoding\s*=/i.test(originalImg)) {
              throw new Error(
                `Hero image with src="${src}" should not have decoding attribute added.\n` +
                `Original: ${originalImg}\n` +
                `Output: ${heroOutputImg}`
              );
            }
          }
        }

        return true;
      }),
      fcParams
    );
  });

  test('Total image count is preserved (no images added or removed)', () => {
    fc.assert(
      fc.property(htmlDocumentArbitrary, ({ html, plainImageCount, imagesWithLoadingCount, heroImageCount }) => {
        const result = addLazyLoadingAttributes(html, new Map());

        const inputImgCount = extractImgTags(html).length;
        const outputImgCount = extractImgTags(result).length;

        if (inputImgCount !== outputImgCount) {
          throw new Error(
            `Image count changed from ${inputImgCount} to ${outputImgCount}.\n` +
            `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
          );
        }

        return true;
      }),
      fcParams
    );
  });
});
