/**
 * Property-Based Test: Annual Pricing Dual Display (Property 12)
 *
 * Validates: Requirements 3.6
 *
 * For any platform pricing displayed with an annual plan, the page SHALL show
 * both the annual total in GBP and the monthly equivalent calculated as
 * annual total divided by 12, rounded to two decimal places.
 *
 * This test generates random annual price values (integers and decimals),
 * passes them through calculateMonthlyFromAnnual, and verifies the output
 * is correctly formatted and mathematically accurate.
 */

const fc = require('fast-check');
const { calculateMonthlyFromAnnual } = require('../validate-uk-content.js');

// Log seed for reproducibility
const seed = Date.now();
console.log(`Property test seed: ${seed}`);

describe('Property 12: Annual pricing dual display', () => {
  /**
   * **Validates: Requirements 3.6**
   *
   * Generate random annual price values (integers).
   * Run through calculateMonthlyFromAnnual.
   * Verify output is a string formatted to exactly 2 decimal places.
   */
  it('should format integer annual prices to exactly 2 decimal places', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }),
        (annualPrice) => {
          const result = calculateMonthlyFromAnnual(annualPrice);

          // Return value is a string formatted to exactly 2 decimal places
          const twoDecimalPattern = /^\d+\.\d{2}$/;
          expect(result).toMatch(twoDecimalPattern);
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 3.6**
   *
   * Generate random annual price values (decimals).
   * Run through calculateMonthlyFromAnnual.
   * Verify output is a string formatted to exactly 2 decimal places.
   */
  it('should format decimal annual prices to exactly 2 decimal places', () => {
    fc.assert(
      fc.property(
        fc.float({ min: Math.fround(0.01), max: Math.fround(1000000), noNaN: true }),
        (annualPrice) => {
          const result = calculateMonthlyFromAnnual(annualPrice);

          // Return value is a string formatted to exactly 2 decimal places
          const twoDecimalPattern = /^\d+\.\d{2}$/;
          expect(result).toMatch(twoDecimalPattern);
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 3.6**
   *
   * Generate random integer annual prices.
   * Verify the numeric value equals annualPrice / 12 rounded to 2 decimal places.
   */
  it('should compute correct monthly equivalent (annual/12 rounded to 2dp) for integers', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }),
        (annualPrice) => {
          const result = calculateMonthlyFromAnnual(annualPrice);
          const numericResult = parseFloat(result);
          const expected = Math.round((annualPrice / 12) * 100) / 100;

          expect(numericResult).toBeCloseTo(expected, 2);
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 3.6**
   *
   * Generate random decimal annual prices.
   * Verify the numeric value equals annualPrice / 12 rounded to 2 decimal places.
   */
  it('should compute correct monthly equivalent (annual/12 rounded to 2dp) for decimals', () => {
    fc.assert(
      fc.property(
        fc.float({ min: Math.fround(0.01), max: Math.fround(1000000), noNaN: true }),
        (annualPrice) => {
          const result = calculateMonthlyFromAnnual(annualPrice);
          const numericResult = parseFloat(result);
          const expected = Math.round((annualPrice / 12) * 100) / 100;

          expect(numericResult).toBeCloseTo(expected, 2);
        }
      ),
      { numRuns: 100, seed }
    );
  });

  /**
   * **Validates: Requirements 3.6**
   *
   * Generate random annual prices (integers and decimals).
   * Verify output can be parsed as a valid number.
   */
  it('should always return output parseable as a valid number', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.integer({ min: 1, max: 1000000 }),
          fc.float({ min: Math.fround(0.01), max: Math.fround(1000000), noNaN: true })
        ),
        (annualPrice) => {
          const result = calculateMonthlyFromAnnual(annualPrice);
          const parsed = parseFloat(result);

          // Output must be parseable as a valid number (not NaN, not Infinity)
          expect(Number.isNaN(parsed)).toBe(false);
          expect(Number.isFinite(parsed)).toBe(true);
        }
      ),
      { numRuns: 100, seed }
    );
  });
});
