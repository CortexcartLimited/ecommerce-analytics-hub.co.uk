/**
 * Property-Based Test: British English Spelling Compliance (Property 4)
 *
 * Validates: Requirements 6.1, 6.2
 *
 * For any text content on any page (excluding third-party brand names),
 * the content SHALL NOT contain American English spellings from these patterns:
 * -ization (should be -isation), -ize (should be -ise), -or where British
 * form uses -our, -yze (should be -yse), -er where British form uses -re,
 * -og where British form uses -ogue.
 */

const fc = require('fast-check');
const { checkBritishSpelling } = require('../validate-uk-content.js');

// ─── Test Data ───────────────────────────────────────────────────────────────

// American English words that MUST be flagged
const AMERICAN_WORDS = {
  ization: ['organization', 'optimization', 'customization', 'localization', 'globalization', 'synchronization', 'authorization', 'standardization', 'categorization', 'visualization'],
  ize: ['optimize', 'customize', 'localize', 'organize', 'authorize', 'standardize', 'categorize', 'visualize', 'monetize', 'prioritize'],
  or: ['behavior', 'color', 'favor', 'honor', 'humor', 'labor', 'neighbor', 'vigor', 'flavor', 'glamor'],
  yze: ['analyze', 'paralyze'],
  er: ['center', 'meter', 'theater', 'fiber', 'caliber', 'liter', 'somber', 'luster', 'meager', 'saber'],
  og: ['catalog', 'dialog', 'analog', 'monolog', 'prolog', 'epilog']
};

// British English words that MUST NOT be flagged (no false positives)
const BRITISH_WORDS = {
  isation: ['organisation', 'optimisation', 'customisation', 'localisation', 'globalisation', 'synchronisation', 'authorisation', 'standardisation', 'categorisation', 'visualisation'],
  ise: ['optimise', 'customise', 'localise', 'organise', 'authorise', 'standardise', 'categorise', 'visualise', 'monetise', 'prioritise'],
  our: ['behaviour', 'colour', 'favour', 'honour', 'humour', 'labour', 'neighbour', 'vigour', 'flavour', 'glamour'],
  yse: ['analyse', 'paralyse'],
  re: ['centre', 'metre', 'theatre', 'fibre', 'calibre', 'litre', 'sombre', 'lustre', 'meagre', 'sabre'],
  ogue: ['catalogue', 'dialogue', 'analogue', 'monologue', 'prologue', 'epilogue']
};

// Words that look like they could be American but should NOT be flagged
const FALSE_POSITIVE_WORDS = ['size', 'prize', 'seize', 'capsize', 'resize', 'error', 'mirror', 'interior', 'exterior', 'senior', 'junior', 'prior', 'warrior', 'monitor', 'visitor', 'factor', 'sector'];

// Brand names/phrases that should be excluded from checks when appearing as complete phrases
const BRAND_NAMES = ['Google Optimize', 'Shopify Analytics', 'Adobe Analytics', 'Triple Whale'];

// Filler words to build realistic sentences
const FILLER_WORDS = ['the', 'a', 'is', 'was', 'for', 'with', 'this', 'that', 'from', 'our', 'their', 'has', 'been', 'will', 'can', 'should', 'would', 'about', 'into', 'through', 'between', 'during', 'before', 'after', 'above', 'below', 'each', 'every', 'both', 'all', 'most', 'other', 'some', 'such', 'only', 'very', 'just', 'also', 'more', 'well', 'platform', 'data', 'UK', 'business', 'tool', 'tracking', 'website'];

// ─── Generators ──────────────────────────────────────────────────────────────

/**
 * Generate a random sentence containing one or more American English words.
 */
const americanTextArbitrary = fc.tuple(
  fc.constantFrom(...Object.keys(AMERICAN_WORDS)),
  fc.nat({ max: 9 }),
  fc.array(fc.constantFrom(...FILLER_WORDS), { minLength: 2, maxLength: 8 })
).map(([category, wordIndex, fillers]) => {
  const words = AMERICAN_WORDS[category];
  const americanWord = words[wordIndex % words.length];
  // Build a sentence with filler words and the American word embedded
  const insertPos = Math.floor(fillers.length / 2);
  const parts = [...fillers.slice(0, insertPos), americanWord, ...fillers.slice(insertPos)];
  return { text: parts.join(' '), americanWord, category };
});

/**
 * Generate a random sentence containing only British English words.
 */
const britishTextArbitrary = fc.tuple(
  fc.constantFrom(...Object.keys(BRITISH_WORDS)),
  fc.nat({ max: 9 }),
  fc.array(fc.constantFrom(...FILLER_WORDS), { minLength: 2, maxLength: 8 })
).map(([category, wordIndex, fillers]) => {
  const words = BRITISH_WORDS[category];
  const britishWord = words[wordIndex % words.length];
  const insertPos = Math.floor(fillers.length / 2);
  const parts = [...fillers.slice(0, insertPos), britishWord, ...fillers.slice(insertPos)];
  return { text: parts.join(' '), britishWord, category };
});

/**
 * Generate text containing false-positive words (should NOT be flagged).
 */
const falsePositiveTextArbitrary = fc.tuple(
  fc.constantFrom(...FALSE_POSITIVE_WORDS),
  fc.array(fc.constantFrom(...FILLER_WORDS), { minLength: 2, maxLength: 8 })
).map(([word, fillers]) => {
  const insertPos = Math.floor(fillers.length / 2);
  const parts = [...fillers.slice(0, insertPos), word, ...fillers.slice(insertPos)];
  return { text: parts.join(' '), word };
});

/**
 * Generate text containing brand name phrases that should be excluded.
 */
const brandNameTextArbitrary = fc.tuple(
  fc.constantFrom(...BRAND_NAMES),
  fc.array(fc.constantFrom(...FILLER_WORDS), { minLength: 2, maxLength: 6 })
).map(([brand, fillers]) => {
  const parts = [...fillers.slice(0, 2), brand, ...fillers.slice(2)];
  return { text: parts.join(' '), brand };
});

/**
 * Generate text with multiple American words from different categories.
 */
const multipleAmericanWordsArbitrary = fc.array(
  fc.tuple(
    fc.constantFrom(...Object.keys(AMERICAN_WORDS)),
    fc.nat({ max: 9 })
  ),
  { minLength: 2, maxLength: 5 }
).chain(wordSelections => {
  return fc.array(fc.constantFrom(...FILLER_WORDS), { minLength: 3, maxLength: 10 }).map(fillers => {
    const americanWords = wordSelections.map(([category, idx]) => {
      const words = AMERICAN_WORDS[category];
      return words[idx % words.length];
    });
    // Interleave filler and American words
    const parts = [];
    for (let i = 0; i < americanWords.length; i++) {
      if (i < fillers.length) parts.push(fillers[i]);
      parts.push(americanWords[i]);
    }
    parts.push(...fillers.slice(americanWords.length));
    return { text: parts.join(' '), americanWords };
  });
});

// ─── Property Tests ──────────────────────────────────────────────────────────

describe('Property 4: British English Spelling Compliance', () => {
  // Log seed for reproducibility
  const seed = Date.now();
  console.log(`fast-check seed: ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('American English words are always detected and flagged', () => {
    fc.assert(
      fc.property(americanTextArbitrary, ({ text, americanWord, category }) => {
        const issues = checkBritishSpelling(text);

        // The American word should be detected
        const flagged = issues.some(issue =>
          issue.word.toLowerCase() === americanWord.toLowerCase()
        );

        if (!flagged) {
          throw new Error(
            `Expected "${americanWord}" (category: ${category}) to be flagged in text: "${text}". ` +
            `Issues found: ${JSON.stringify(issues)}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  /**
   * Validates: Requirements 6.1, 6.2
   */
  test('British English words produce no false positives', () => {
    fc.assert(
      fc.property(britishTextArbitrary, ({ text, britishWord, category }) => {
        const issues = checkBritishSpelling(text);

        // No issue should flag the British word itself
        const incorrectlyFlagged = issues.some(issue =>
          issue.word.toLowerCase() === britishWord.toLowerCase()
        );

        if (incorrectlyFlagged) {
          throw new Error(
            `British word "${britishWord}" (category: ${category}) was incorrectly flagged in text: "${text}". ` +
            `Issues found: ${JSON.stringify(issues)}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  /**
   * Validates: Requirements 6.1, 6.2
   */
  test('False-positive words (size, prize, error, mirror, etc.) are never flagged', () => {
    fc.assert(
      fc.property(falsePositiveTextArbitrary, ({ text, word }) => {
        const issues = checkBritishSpelling(text);

        // None of these words should be flagged
        const incorrectlyFlagged = issues.some(issue =>
          issue.word.toLowerCase() === word.toLowerCase()
        );

        if (incorrectlyFlagged) {
          throw new Error(
            `False-positive word "${word}" was incorrectly flagged in text: "${text}". ` +
            `Issues found: ${JSON.stringify(issues)}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  /**
   * Validates: Requirements 6.1, 6.2
   */
  test('Brand name exclusions work (e.g., "Google Optimize" should NOT be flagged)', () => {
    fc.assert(
      fc.property(brandNameTextArbitrary, ({ text, brand }) => {
        const issues = checkBritishSpelling(text);

        // Words within the brand phrase should not be flagged
        // e.g., "Optimize" in "Google Optimize" should not appear in issues
        // We check that no flagged word has its position within the brand phrase
        const brandLower = brand.toLowerCase();
        const textLower = text.toLowerCase();
        const brandIndex = textLower.indexOf(brandLower);

        if (brandIndex === -1) {
          // Brand not found in text (shouldn't happen with our generator)
          return true;
        }

        // Check that no issue's word is from within the brand phrase's extent
        for (const issue of issues) {
          const issueLower = issue.word.toLowerCase();
          // Check if this flagged word is a sub-word of the brand
          if (brandLower.includes(issueLower)) {
            throw new Error(
              `Word "${issue.word}" from brand "${brand}" was incorrectly flagged in text: "${text}". ` +
              `Issues found: ${JSON.stringify(issues)}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });

  /**
   * Validates: Requirements 6.1, 6.2
   */
  test('Multiple American words in one text are all detected', () => {
    fc.assert(
      fc.property(multipleAmericanWordsArbitrary, ({ text, americanWords }) => {
        const issues = checkBritishSpelling(text);
        const flaggedWords = issues.map(i => i.word.toLowerCase());

        for (const americanWord of americanWords) {
          const wasFlagged = flaggedWords.includes(americanWord.toLowerCase());
          if (!wasFlagged) {
            throw new Error(
              `Expected "${americanWord}" to be flagged in text: "${text}". ` +
              `Flagged words: ${JSON.stringify(flaggedWords)}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });

  /**
   * Validates: Requirements 6.1, 6.2
   */
  test('Each flagged issue provides a valid suggestion in British English', () => {
    fc.assert(
      fc.property(americanTextArbitrary, ({ text, americanWord }) => {
        const issues = checkBritishSpelling(text);

        for (const issue of issues) {
          // Every issue must have a non-empty suggestion
          if (!issue.suggestion || issue.suggestion.trim().length === 0) {
            throw new Error(
              `Issue for "${issue.word}" has empty suggestion. Issue: ${JSON.stringify(issue)}`
            );
          }

          // Suggestion should be different from the flagged word
          if (issue.suggestion.toLowerCase() === issue.word.toLowerCase()) {
            throw new Error(
              `Suggestion for "${issue.word}" is the same as the word itself. Issue: ${JSON.stringify(issue)}`
            );
          }

          // Every issue must have a non-empty issue description
          if (!issue.issue || issue.issue.trim().length === 0) {
            throw new Error(
              `Issue for "${issue.word}" has empty issue description. Issue: ${JSON.stringify(issue)}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });
});
