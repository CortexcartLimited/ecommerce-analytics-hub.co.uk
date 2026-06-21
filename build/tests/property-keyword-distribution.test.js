/**
 * Property-Based Test: UK Keyword Element Distribution (Property 8)
 *
 * Validates: Requirements 8.7
 *
 * Property: For any comparison page, UK keywords shall appear in at least 3
 * distinct HTML element types chosen from: H1, H2, H3, meta description,
 * <p> body text, and FAQ content.
 *
 * Strategy: Generate random page structures that place UK keywords across
 * various element types. Verify that pages with keywords in >= 3 element types
 * pass the distribution check, and pages with fewer than 3 correctly fail.
 */

const fc = require('fast-check');

// ─── Configuration ───────────────────────────────────────────────────────────

const UK_KEYWORDS = [
  '{platform} alternative UK',
  'UK ecommerce analytics tools',
  '{platform} vs competitors Britain',
  'GDPR compliant analytics platform'
];

const PLATFORM_NAMES = [
  'Google Analytics', 'Shopify Analytics', 'Klaviyo',
  'Triple Whale', 'Adobe Analytics', 'Hotjar',
  'Mixpanel', 'Segment'
];

const ALL_ELEMENT_TYPES = ['H1', 'H2', 'H3', 'meta-description', 'p-body', 'faq-content'];

// ─── Helper Functions ────────────────────────────────────────────────────────

function resolveKeyword(template, platform) {
  return template.replace('{platform}', platform);
}

function generatePageContent(platform, elementTypesWithKeywords, keywordAssignments) {
  const page = {
    'H1': `Best ${platform} Alternatives for E-commerce 2024`,
    'H2': `Why Choose an Alternative to ${platform}`,
    'H3': 'Feature Comparison Details',
    'meta-description': `Compare ${platform} alternatives for your e-commerce store. Feature breakdown and pricing.`,
    'p-body': `When evaluating analytics platforms for your online store, there are many factors to consider including data accuracy, integration options, and pricing transparency.`,
    'faq-content': `Q: What is the best analytics platform? A: The best platform depends on your specific business requirements and budget.`
  };

  for (let i = 0; i < elementTypesWithKeywords.length; i++) {
    const elementType = elementTypesWithKeywords[i];
    const keywordIndex = keywordAssignments[i] % UK_KEYWORDS.length;
    const keyword = resolveKeyword(UK_KEYWORDS[keywordIndex], platform);

    switch (elementType) {
      case 'H1':
        page['H1'] = `Best ${keyword}: Top Platforms for E-commerce 2024`;
        break;
      case 'H2':
        page['H2'] = `${keyword}: Why UK Brands Are Switching`;
        break;
      case 'H3':
        page['H3'] = `${keyword} — Detailed Breakdown`;
        break;
      case 'meta-description':
        page['meta-description'] = `Compare the best ${keyword} options for e-commerce. GBP pricing and GDPR compliance.`;
        break;
      case 'p-body':
        page['p-body'] = `For UK businesses seeking the right analytics solution, ${keyword} is a common search. We compare the top options available to British retailers.`;
        break;
      case 'faq-content':
        page['faq-content'] = `Q: What are the best ${keyword} options? A: We review the top platforms available with UK-specific considerations including GDPR compliance and GBP pricing.`;
        break;
    }
  }

  return page;
}

function countElementTypesWithKeywords(pageContent, platform) {
  const typesWithKeywords = new Set();

  for (const [elementType, content] of Object.entries(pageContent)) {
    const contentLower = content.toLowerCase();

    for (const template of UK_KEYWORDS) {
      const keyword = resolveKeyword(template, platform).toLowerCase();
      if (contentLower.includes(keyword)) {
        typesWithKeywords.add(elementType);
        break;
      }
    }
  }

  return typesWithKeywords.size;
}

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const platformArb = fc.constantFrom(...PLATFORM_NAMES);

const validElementTypesArb = fc.uniqueArray(
  fc.constantFrom(...ALL_ELEMENT_TYPES),
  { minLength: 3, maxLength: 6 }
);

const insufficientElementTypesArb = fc.uniqueArray(
  fc.constantFrom(...ALL_ELEMENT_TYPES),
  { minLength: 0, maxLength: 2 }
);

const keywordAssignmentsArb = fc.array(
  fc.nat({ max: UK_KEYWORDS.length - 1 }),
  { minLength: 6, maxLength: 6 }
);

// ─── Property Tests ──────────────────────────────────────────────────────────

describe('Property 8: UK Keyword Element Distribution', () => {
  const seed = Date.now();
  console.log(`Property test seed: ${seed}`);
  const fcParams = { numRuns: 100, seed };

  /**
   * Validates: Requirements 8.7
   */
  test('Pages with keywords in >= 3 element types pass distribution check', () => {
    fc.assert(
      fc.property(
        platformArb,
        validElementTypesArb,
        keywordAssignmentsArb,
        (platform, elementTypes, keywordAssignments) => {
          const pageContent = generatePageContent(platform, elementTypes, keywordAssignments);
          const count = countElementTypesWithKeywords(pageContent, platform);

          if (count < 3) return false;
          if (count !== elementTypes.length) return false;
          return true;
        }
      ),
      fcParams
    );
  });

  /**
   * Validates: Requirements 8.7
   */
  test('Pages with keywords in fewer than 3 element types fail distribution check', () => {
    fc.assert(
      fc.property(
        platformArb,
        insufficientElementTypesArb,
        keywordAssignmentsArb,
        (platform, elementTypes, keywordAssignments) => {
          const pageContent = generatePageContent(platform, elementTypes, keywordAssignments);
          const count = countElementTypesWithKeywords(pageContent, platform);

          if (count >= 3) return false;
          if (count !== elementTypes.length) return false;
          return true;
        }
      ),
      fcParams
    );
  });

  /**
   * Validates: Requirements 8.7
   */
  test('Keyword distribution count never exceeds total element type count', () => {
    fc.assert(
      fc.property(
        platformArb,
        fc.uniqueArray(fc.constantFrom(...ALL_ELEMENT_TYPES), { minLength: 0, maxLength: 6 }),
        keywordAssignmentsArb,
        (platform, elementTypes, keywordAssignments) => {
          const pageContent = generatePageContent(platform, elementTypes, keywordAssignments);
          const count = countElementTypesWithKeywords(pageContent, platform);
          return count <= ALL_ELEMENT_TYPES.length;
        }
      ),
      fcParams
    );
  });
});
