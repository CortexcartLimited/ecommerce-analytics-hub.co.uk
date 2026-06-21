/**
 * Property-Based Test: Section Ordering on All Pages (Property 1)
 *
 * Validates: Requirements 1.7, 9.1, 9.2, 9.3
 *
 * For any comparison page HTML output, the UK-specific sections SHALL appear
 * in this exact order: UK Case Studies, then GDPR Compliance, then Brexit
 * Data Transfers. All three SHALL appear after pricing and before FAQ.
 */

const fc = require('fast-check');
const { checkSectionOrdering } = require('../validate-uk-content.js');

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildSection(id, type) {
  if (type === 'aria') {
    return `<section class="mb-5" aria-labelledby="${id}-heading"><h2 id="${id}-heading">Section: ${id}</h2><p>Content for ${id}.</p></section>`;
  }
  return `<section class="mb-5" id="${id}-section"><h2>Section: ${id}</h2><p>Content for ${id}.</p></section>`;
}

const SECTIONS = {
  pricing: { id: 'pricing', type: 'id' },
  caseStudies: { id: 'uk-case-studies', type: 'aria' },
  gdpr: { id: 'gdpr-compliance', type: 'aria' },
  brexit: { id: 'brexit-section', type: 'aria' },
  faq: { id: 'faq', type: 'id' }
};

const fillerSectionArb = fc.constantFrom(
  '<section class="mb-5"><h2>Hero</h2><p>Welcome to our site.</p></section>',
  '<section class="mb-5"><h2>Features</h2><p>Feature comparison table.</p></section>',
  '<section class="mb-5"><h2>Pros and Cons</h2><p>Detailed analysis.</p></section>',
  '<section class="mb-5"><h2>CTA</h2><p>Get started today.</p></section>',
  '<section class="mb-5"><h2>Video</h2><p>Watch our overview.</p></section>',
  '<section class="mb-5"><h2>Email Capture</h2><p>Subscribe to updates.</p></section>',
  '<div class="container"><p>Some random content block.</p></div>'
);

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('Property 1: Section ordering on all pages', () => {
  const seed = Date.now();
  console.log(`Property test seed: ${seed}`);
  const fcParams = { numRuns: 100, seed };

  /**
   * Validates: Requirements 1.7, 9.1, 9.2, 9.3
   */
  test('Correct ordering always validates', () => {
    const correctOrderArb = fc.record({
      beforePricing: fc.array(fillerSectionArb, { minLength: 0, maxLength: 4 }),
      betweenPricingAndCaseStudies: fc.array(fillerSectionArb, { minLength: 0, maxLength: 3 }),
      betweenCaseStudiesAndGdpr: fc.array(fillerSectionArb, { minLength: 0, maxLength: 2 }),
      betweenGdprAndBrexit: fc.array(fillerSectionArb, { minLength: 0, maxLength: 2 }),
      betweenBrexitAndFaq: fc.array(fillerSectionArb, { minLength: 0, maxLength: 3 }),
      afterFaq: fc.array(fillerSectionArb, { minLength: 0, maxLength: 4 })
    });

    fc.assert(
      fc.property(correctOrderArb, (layout) => {
        const html = [
          '<html><body>',
          ...layout.beforePricing,
          buildSection(SECTIONS.pricing.id, SECTIONS.pricing.type),
          ...layout.betweenPricingAndCaseStudies,
          buildSection(SECTIONS.caseStudies.id, SECTIONS.caseStudies.type),
          ...layout.betweenCaseStudiesAndGdpr,
          buildSection(SECTIONS.gdpr.id, SECTIONS.gdpr.type),
          ...layout.betweenGdprAndBrexit,
          buildSection(SECTIONS.brexit.id, SECTIONS.brexit.type),
          ...layout.betweenBrexitAndFaq,
          buildSection(SECTIONS.faq.id, SECTIONS.faq.type),
          ...layout.afterFaq,
          '</body></html>'
        ].join('\n');

        const result = checkSectionOrdering(html);
        return result.valid === true && result.errors.length === 0;
      }),
      fcParams
    );
  });

  test('GDPR before case studies is invalid', () => {
    const arb = fc.record({
      beforePricing: fc.array(fillerSectionArb, { minLength: 0, maxLength: 3 }),
      afterFaq: fc.array(fillerSectionArb, { minLength: 0, maxLength: 3 })
    });

    fc.assert(
      fc.property(arb, (layout) => {
        const html = [
          '<html><body>',
          ...layout.beforePricing,
          buildSection(SECTIONS.pricing.id, SECTIONS.pricing.type),
          buildSection(SECTIONS.gdpr.id, SECTIONS.gdpr.type),
          buildSection(SECTIONS.caseStudies.id, SECTIONS.caseStudies.type),
          buildSection(SECTIONS.brexit.id, SECTIONS.brexit.type),
          buildSection(SECTIONS.faq.id, SECTIONS.faq.type),
          ...layout.afterFaq,
          '</body></html>'
        ].join('\n');

        const result = checkSectionOrdering(html);
        return result.valid === false &&
          result.errors.some(e => e.includes('Case Studies section must appear before GDPR'));
      }),
      fcParams
    );
  });

  test('Brexit before GDPR is invalid', () => {
    const arb = fc.record({
      beforePricing: fc.array(fillerSectionArb, { minLength: 0, maxLength: 3 }),
      afterFaq: fc.array(fillerSectionArb, { minLength: 0, maxLength: 3 })
    });

    fc.assert(
      fc.property(arb, (layout) => {
        const html = [
          '<html><body>',
          ...layout.beforePricing,
          buildSection(SECTIONS.pricing.id, SECTIONS.pricing.type),
          buildSection(SECTIONS.caseStudies.id, SECTIONS.caseStudies.type),
          buildSection(SECTIONS.brexit.id, SECTIONS.brexit.type),
          buildSection(SECTIONS.gdpr.id, SECTIONS.gdpr.type),
          buildSection(SECTIONS.faq.id, SECTIONS.faq.type),
          ...layout.afterFaq,
          '</body></html>'
        ].join('\n');

        const result = checkSectionOrdering(html);
        return result.valid === false &&
          result.errors.some(e => e.includes('GDPR section must appear before Brexit'));
      }),
      fcParams
    );
  });

  test('UK sections before pricing is invalid', () => {
    const sectionBeforePricingArb = fc.constantFrom('caseStudies', 'gdpr', 'brexit');

    fc.assert(
      fc.property(sectionBeforePricingArb, fc.array(fillerSectionArb, { minLength: 0, maxLength: 2 }), (sectionKey, fillers) => {
        const ukSection = SECTIONS[sectionKey];
        const otherUkSections = ['caseStudies', 'gdpr', 'brexit'].filter(k => k !== sectionKey);

        const html = [
          '<html><body>',
          ...fillers,
          buildSection(ukSection.id, ukSection.type),
          buildSection(SECTIONS.pricing.id, SECTIONS.pricing.type),
          ...otherUkSections.map(k => buildSection(SECTIONS[k].id, SECTIONS[k].type)),
          buildSection(SECTIONS.faq.id, SECTIONS.faq.type),
          '</body></html>'
        ].join('\n');

        const result = checkSectionOrdering(html);
        return result.valid === false &&
          result.errors.some(e => e.includes('must appear after Pricing'));
      }),
      fcParams
    );
  });

  test('UK sections after FAQ is invalid', () => {
    const sectionAfterFaqArb = fc.constantFrom('caseStudies', 'gdpr', 'brexit');

    fc.assert(
      fc.property(sectionAfterFaqArb, fc.array(fillerSectionArb, { minLength: 0, maxLength: 2 }), (sectionKey, fillers) => {
        const ukSection = SECTIONS[sectionKey];
        const otherUkSections = ['caseStudies', 'gdpr', 'brexit'].filter(k => k !== sectionKey);

        const html = [
          '<html><body>',
          buildSection(SECTIONS.pricing.id, SECTIONS.pricing.type),
          ...otherUkSections.map(k => buildSection(SECTIONS[k].id, SECTIONS[k].type)),
          buildSection(SECTIONS.faq.id, SECTIONS.faq.type),
          ...fillers,
          buildSection(ukSection.id, ukSection.type),
          '</body></html>'
        ].join('\n');

        const result = checkSectionOrdering(html);
        return result.valid === false &&
          result.errors.some(e => e.includes('must appear before FAQ'));
      }),
      fcParams
    );
  });

  test('Random permutations produce correct validity', () => {
    const sectionKeysArb = fc.shuffledSubarray(
      ['pricing', 'caseStudies', 'gdpr', 'brexit', 'faq'],
      { minLength: 5, maxLength: 5 }
    );

    fc.assert(
      fc.property(sectionKeysArb, fc.array(fillerSectionArb, { minLength: 0, maxLength: 3 }), (order, fillers) => {
        const html = [
          '<html><body>',
          ...fillers,
          ...order.map(key => buildSection(SECTIONS[key].id, SECTIONS[key].type)),
          '</body></html>'
        ].join('\n');

        const result = checkSectionOrdering(html);

        const isCorrectOrder =
          order[0] === 'pricing' &&
          order[1] === 'caseStudies' &&
          order[2] === 'gdpr' &&
          order[3] === 'brexit' &&
          order[4] === 'faq';

        if (isCorrectOrder) {
          return result.valid === true;
        } else {
          return result.valid === false && result.errors.length > 0;
        }
      }),
      fcParams
    );
  });
});
