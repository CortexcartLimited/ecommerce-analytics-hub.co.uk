/**
 * Property-Based Test: FAQPage Schema Markup Validity (Property 11)
 *
 * Validates: Requirements 10.6
 *
 * For any comparison page, the JSON-LD script block with @type: "FAQPage"
 * SHALL be valid JSON, SHALL have @context: "https://schema.org", and SHALL
 * contain a mainEntity array where every FAQ question has a corresponding
 * Question entry in the schema with matching name and acceptedAnswer.text values.
 *
 * This test generates random sets of FAQ question/answer pairs, renders them
 * through generateFAQSchema, and verifies the output is valid JSON-LD with
 * correct structure and matching entries.
 */

const fc = require('fast-check');
const { generateFAQSchema } = require('../validate-uk-content.js');

// Log seed for reproducibility
const seed = Date.now();
console.log(`Property test seed: ${seed}`);

describe('Property 11: FAQPage schema markup validity', () => {
  /**
   * **Validates: Requirements 10.6**
   *
   * Generate random sets of FAQ question/answer pairs.
   * Render through schema generation function.
   * Verify output is valid JSON (parse without error).
   */
  it('should always produce valid JSON output', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            question: fc.string({ minLength: 1 }),
            answer: fc.string({ minLength: 1 })
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (faqs) => {
          const result = generateFAQSchema(faqs);

          // Must parse without throwing
          expect(() => JSON.parse(result)).not.toThrow();
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 10.6**
   *
   * Verify parsed JSON has @context: "https://schema.org"
   */
  it('should always have @context set to "https://schema.org"', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            question: fc.string({ minLength: 1 }),
            answer: fc.string({ minLength: 1 })
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (faqs) => {
          const result = generateFAQSchema(faqs);
          const parsed = JSON.parse(result);

          expect(parsed['@context']).toBe('https://schema.org');
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 10.6**
   *
   * Verify parsed JSON has @type: "FAQPage"
   */
  it('should always have @type set to "FAQPage"', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            question: fc.string({ minLength: 1 }),
            answer: fc.string({ minLength: 1 })
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (faqs) => {
          const result = generateFAQSchema(faqs);
          const parsed = JSON.parse(result);

          expect(parsed['@type']).toBe('FAQPage');
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 10.6**
   *
   * Verify mainEntity array has same length as input array
   */
  it('should have mainEntity array with same length as input FAQ array', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            question: fc.string({ minLength: 1 }),
            answer: fc.string({ minLength: 1 })
          }),
          { minLength: 0, maxLength: 20 }
        ),
        (faqs) => {
          const result = generateFAQSchema(faqs);
          const parsed = JSON.parse(result);

          expect(Array.isArray(parsed.mainEntity)).toBe(true);
          expect(parsed.mainEntity).toHaveLength(faqs.length);
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 10.6**
   *
   * Verify each entry has @type: "Question" with matching name and acceptedAnswer.text
   */
  it('should have each entry with @type "Question", matching name and acceptedAnswer.text', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            question: fc.string({ minLength: 1 }),
            answer: fc.string({ minLength: 1 })
          }),
          { minLength: 1, maxLength: 20 }
        ),
        (faqs) => {
          const result = generateFAQSchema(faqs);
          const parsed = JSON.parse(result);

          for (let i = 0; i < faqs.length; i++) {
            const entry = parsed.mainEntity[i];

            // Each entry must have @type "Question"
            expect(entry['@type']).toBe('Question');

            // name must match the input question
            expect(entry.name).toBe(faqs[i].question);

            // acceptedAnswer must have @type "Answer" and matching text
            expect(entry.acceptedAnswer).toBeDefined();
            expect(entry.acceptedAnswer['@type']).toBe('Answer');
            expect(entry.acceptedAnswer.text).toBe(faqs[i].answer);
          }
        }
      ),
      { numRuns: 100, seed }
    );
  });
});
