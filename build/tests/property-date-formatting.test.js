/**
 * Property-Based Test: British Date Formatting (Property 5)
 *
 * Validates: Requirements 6.4
 *
 * For any human-visible date displayed in content on any page,
 * the date SHALL conform to DD/MM/YYYY format (day before month), not MM/DD/YYYY.
 *
 * This test generates random date components (day, month, year) and verifies
 * that formatDateBritish always produces output matching DD/MM/YYYY pattern.
 */

const fc = require('fast-check');
const { formatDateBritish } = require('../validate-uk-content.js');

// Log seed for reproducibility
const seed = Date.now();
console.log(`Property test seed: ${seed}`);

describe('Property 5: British date formatting', () => {
  /**
   * **Validates: Requirements 6.4**
   *
   * Generate random dates (day, month, year components).
   * Run through date formatting function.
   * Verify output matches DD/MM/YYYY pattern.
   */
  it('should always produce output matching DD/MM/YYYY pattern', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 31 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1900, max: 2099 }),
        (day, month, year) => {
          const result = formatDateBritish(day, month, year);

          // Verify output matches DD/MM/YYYY regex pattern
          const ddmmyyyyPattern = /^\d{2}\/\d{2}\/\d{4}$/;
          expect(result).toMatch(ddmmyyyyPattern);
        }
      ),
      { numRuns: 100, seed }
    );
  });

  it('should place day before month (DD is first, MM is second)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 31 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1900, max: 2099 }),
        (day, month, year) => {
          const result = formatDateBritish(day, month, year);
          const parts = result.split('/');

          // DD is first component, MM is second component
          expect(parts).toHaveLength(3);
          expect(parts[0]).toBe(String(day).padStart(2, '0'));
          expect(parts[1]).toBe(String(month).padStart(2, '0'));
        }
      ),
      { numRuns: 100, seed }
    );
  });

  it('should have components that match padded day, padded month, and year', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 31 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1900, max: 2099 }),
        (day, month, year) => {
          const result = formatDateBritish(day, month, year);
          const parts = result.split('/');

          // Verify each component matches the expected padded value
          const expectedDD = String(day).padStart(2, '0');
          const expectedMM = String(month).padStart(2, '0');
          const expectedYYYY = String(year);

          expect(parts[0]).toBe(expectedDD);
          expect(parts[1]).toBe(expectedMM);
          expect(parts[2]).toBe(expectedYYYY);
        }
      ),
      { numRuns: 100, seed }
    );
  });
});
