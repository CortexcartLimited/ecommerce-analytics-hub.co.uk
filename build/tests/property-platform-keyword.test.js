/**
 * Property-Based Test: Platform keyword in primary elements (Property 6)
 *
 * For any comparison page with a target platform name, the page SHALL contain
 * the phrase "[Platform] alternative UK" (or "[Platform] alternatives UK")
 * within at least one of: the H1 element, the meta description, or the first
 * <p> element in the main content. The meta description SHALL be at most 155
 * characters.
 *
 * Validates: Requirements 8.1, 8.6
 */

const fc = require('fast-check');

// ─── Template Functions ──────────────────────────────────────────────────────

/**
 * Generate a meta description incorporating "[Platform] alternative UK".
 * Template: "[Platform] alternative UK options for e-commerce. GBP pricing, GDPR compliant analytics platform reviews."
 * Truncated/adapted to ensure ≤155 chars.
 *
 * @param {string} platformName - The platform name to embed
 * @returns {string} Meta description ≤ 155 characters
 */
function generateMetaDescription(platformName) {
  const base = `${platformName} alternative UK options for e-commerce. GBP pricing, GDPR compliant analytics platform reviews.`;

  if (base.length <= 155) {
    return base;
  }

  // If the full template exceeds 155 chars, truncate the suffix while keeping the keyword phrase intact
  const keyword = `${platformName} alternative UK`;
  const suffix = ' options for e-commerce. GBP pricing, GDPR compliant analytics platform reviews.';
  const maxSuffixLen = 155 - keyword.length;

  if (maxSuffixLen <= 0) {
    // Platform name is extremely long; just return keyword truncated to 155
    return keyword.substring(0, 155);
  }

  const truncatedSuffix = suffix.substring(0, maxSuffixLen);
  // Trim to last full word boundary to avoid mid-word cuts
  const lastSpace = truncatedSuffix.lastIndexOf(' ');
  const cleanSuffix = lastSpace > 0 ? truncatedSuffix.substring(0, lastSpace) : truncatedSuffix;

  return `${keyword}${cleanSuffix}`;
}

/**
 * Generate an H1 heading incorporating "[Platform] alternative UK".
 * Template: "Best [Platform] Alternative UK: Top Platforms Compared"
 *
 * @param {string} platformName - The platform name to embed
 * @returns {string} H1 heading text
 */
function generateH1(platformName) {
  return `Best ${platformName} Alternative UK: Top Platforms Compared`;
}

/**
 * Generate a first paragraph incorporating "[Platform] alternative UK".
 *
 * @param {string} platformName - The platform name to embed
 * @returns {string} First paragraph text
 */
function generateFirstParagraph(platformName) {
  return `Looking for the best ${platformName} alternative UK businesses can rely on? We compare top analytics platforms with GBP pricing and GDPR compliance for British e-commerce brands.`;
}

// ─── Property Tests ──────────────────────────────────────────────────────────

// Log seed for reproducibility
const seed = Date.now();
console.log(`fast-check seed: ${seed}`);

// Custom arbitrary: generate alphabetic platform names 3-20 chars
const platformNameArb = fc.stringOf(
  fc.constantFrom(
    ...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  ),
  { minLength: 3, maxLength: 20 }
);

describe('Property 6: Platform keyword in primary elements', () => {
  test('meta description contains "[Platform] alternative UK" and is ≤ 155 characters', () => {
    fc.assert(
      fc.property(platformNameArb, (platformName) => {
        const meta = generateMetaDescription(platformName);

        // Meta description must be ≤ 155 characters
        expect(meta.length).toBeLessThanOrEqual(155);

        // Meta description must contain "[Platform] alternative UK" (case-insensitive)
        const keyword = `${platformName} alternative UK`.toLowerCase();
        expect(meta.toLowerCase()).toContain(keyword);
      }),
      { numRuns: 100, seed }
    );
  });

  test('H1 contains "[Platform] Alternative UK" (case-insensitive)', () => {
    fc.assert(
      fc.property(platformNameArb, (platformName) => {
        const h1 = generateH1(platformName);

        // H1 must contain "[Platform] alternative UK" (case-insensitive)
        const keyword = `${platformName} alternative UK`.toLowerCase();
        expect(h1.toLowerCase()).toContain(keyword);
      }),
      { numRuns: 100, seed }
    );
  });

  test('first paragraph contains "[Platform] alternative UK" (case-insensitive)', () => {
    fc.assert(
      fc.property(platformNameArb, (platformName) => {
        const paragraph = generateFirstParagraph(platformName);

        // First paragraph must contain "[Platform] alternative UK" (case-insensitive)
        const keyword = `${platformName} alternative UK`.toLowerCase();
        expect(paragraph.toLowerCase()).toContain(keyword);
      }),
      { numRuns: 100, seed }
    );
  });

  test('"[Platform] alternative UK" appears in at least one of: meta, H1, or first paragraph', () => {
    fc.assert(
      fc.property(platformNameArb, (platformName) => {
        const meta = generateMetaDescription(platformName);
        const h1 = generateH1(platformName);
        const paragraph = generateFirstParagraph(platformName);

        const keyword = `${platformName} alternative UK`.toLowerCase();

        const inMeta = meta.toLowerCase().includes(keyword);
        const inH1 = h1.toLowerCase().includes(keyword);
        const inParagraph = paragraph.toLowerCase().includes(keyword);

        // At least one of the three primary elements must contain the keyword
        expect(inMeta || inH1 || inParagraph).toBe(true);
      }),
      { numRuns: 100, seed }
    );
  });

  test('meta description never exceeds 155 characters regardless of platform name length', () => {
    // Use broader length range to stress-test edge cases
    const widerPlatformArb = fc.stringOf(
      fc.constantFrom(
        ...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
      ),
      { minLength: 1, maxLength: 50 }
    );

    fc.assert(
      fc.property(widerPlatformArb, (platformName) => {
        const meta = generateMetaDescription(platformName);
        expect(meta.length).toBeLessThanOrEqual(155);
      }),
      { numRuns: 100, seed }
    );
  });
});
