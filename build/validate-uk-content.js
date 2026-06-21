#!/usr/bin/env node

/**
 * UK Content Validation Script
 *
 * Reads all 8 built HTML pages and validates UK content requirements:
 * - Section ordering (Case Studies → GDPR → Brexit, after pricing, before FAQ)
 * - Case study count (min 3 per page) and word count (min 50 words)
 * - UK keyword presence
 * - Meta description length (≤155 characters)
 * - FAQPage JSON-LD schema completeness
 * - British English spelling scan
 * - Cross-page checks (brands, regional distribution)
 *
 * Exit code 0 = all pass, exit code 1 = any failure.
 */

const fs = require('fs');
const path = require('path');

// ─── Configuration ───────────────────────────────────────────────────────────

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');
const SRC_DIR = path.join(PROJECT_ROOT, 'src');

const PAGE_SLUGS = [
  'google-analytics-alternatives',
  'shopify-analytics-vs-competitors',
  'klaviyo-alternative-platforms',
  'triple-whale-comparison',
  'adobe-analytics-alternatives',
  'hotjar-vs-competitors',
  'mixpanel-ecommerce-review',
  'segment-alternatives-uk'
];

const PLATFORM_NAMES = {
  'google-analytics-alternatives': 'Google Analytics',
  'shopify-analytics-vs-competitors': 'Shopify Analytics',
  'klaviyo-alternative-platforms': 'Klaviyo',
  'triple-whale-comparison': 'Triple Whale',
  'adobe-analytics-alternatives': 'Adobe Analytics',
  'hotjar-vs-competitors': 'Hotjar',
  'mixpanel-ecommerce-review': 'Mixpanel',
  'segment-alternatives-uk': 'Segment'
};

const APPROVED_BRANDS = [
  'ASOS', 'Boohoo', 'Gymshark', 'THG (The Hut Group)', 'THG',
  'The Hut Group', 'MADE.com', 'Missguided', 'Pretty Little Thing',
  'Greggs', 'Ocado', 'NEXT', 'John Lewis', 'Marks and Spencer',
  'Argos', 'Currys', 'Selfridges'
];

// Brand names that should be excluded from British English checks
// These are multi-word brand phrases or single-word brand names that happen to
// match American spelling patterns (e.g., "Google Optimize" is a product name).
const BRAND_EXCLUSIONS_PHRASES = [
  'google optimize', 'google analytics', 'adobe analytics',
  'triple whale', 'shopify analytics', 'cortexcart',
  'plausible analytics', 'fathom analytics',
  'via optimize'
];

// Single-word brand/product names that should be excluded when matched exactly
const BRAND_EXCLUSIONS_WORDS = [
  'shopify', 'klaviyo', 'hotjar', 'mixpanel', 'segment',
  'plausible', 'fathom', 'matomo', 'bigquery', 'cortexcart',
  'woocommerce', 'bigcommerce', 'onetrust', 'cookiebot',
  'wordpress', 'magento', 'squarespace', 'mailchimp',
  'activecampaign', 'hubspot', 'salesforce', 'marketo'
];

// Words that match American English patterns but are NOT American/British variants.
// These are legitimate English words that should never be flagged.
const FALSE_POSITIVE_WORDS = [
  'size', 'prize', 'seize', 'capsize', 'resize', 'upsize', 'downsize',
  'oversize', 'midsize', 'outsize', 'kingsize',
  'error', 'mirror', 'interior', 'exterior', 'senior', 'junior',
  'prior', 'warrior', 'survivor', 'transistor', 'resistor',
  'visitor', 'monitor', 'mentor', 'anchor', 'author', 'doctor',
  'governor', 'senator', 'emperor', 'processor', 'cursor',
  'vector', 'factor', 'sector', 'tractor', 'reactor', 'conductor',
  'constructor', 'destructor', 'instructor', 'protector',
  'connector', 'detector', 'collector', 'projector', 'director',
  'inspector', 'selector', 'investor', 'ancestor', 'predecessor',
  'successor', 'accessor', 'assessor', 'professor', 'compressor',
  'aggressor', 'oppressor', 'suppressor'
];

// ─── Exported Utility Functions ──────────────────────────────────────────────

/**
 * Check British English spelling compliance.
 * Returns an array of {word, issue, suggestion} objects for American spellings found.
 *
 * @param {string} text - The text to check
 * @returns {Array<{word: string, issue: string, suggestion: string}>}
 */
function checkBritishSpelling(text) {
  const issues = [];

  // Remove HTML tags, code blocks, and brand names before checking
  let cleanText = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');

  // Words to check with patterns
  const patterns = [
    {
      // -ization → -isation (but not brand names)
      regex: /\b(\w*ization)\b/gi,
      issue: 'American -ization spelling',
      suggestion: (word) => word.replace(/ization/i, 'isation')
    },
    {
      // -ize → -ise (but not 'size', 'prize', 'seize', 'capsize', brand names)
      regex: /\b(\w*ize)\b/gi,
      issue: 'American -ize spelling',
      suggestion: (word) => word.replace(/ize$/i, 'ise'),
      exclude: /^(size|prize|seize|capsize|resize|upsize|downsize|oversize|midsize|outsize|kingsize|bite-size)$/i
    },
    {
      // -or → -our for specific words (behavior, color, favor, honor, humor, labor, neighbor, vigor)
      regex: /\b(behavi|col|fav|hon|hum|lab|neighb|vig|flav|glam|harb|rum|savi|splend|val|vap)or\b/gi,
      issue: 'American -or spelling (should be -our)',
      suggestion: (word) => word.replace(/or$/i, 'our')
    },
    {
      // -yze → -yse (analyze, paralyze)
      regex: /\b(\w*yze)\b/gi,
      issue: 'American -yze spelling (should be -yse)',
      suggestion: (word) => word.replace(/yze$/i, 'yse')
    },
    {
      // -er → -re for specific words (center, meter, theater, fiber, caliber, liter, somber)
      regex: /\b(cent|met|theat|fib|calib|lit|somb|lust|meag|sab|sept|specter|goiter)er\b/gi,
      issue: 'American -er spelling (should be -re)',
      suggestion: (word) => word.replace(/er$/i, 're')
    },
    {
      // -og → -ogue (catalog, dialog, analog, monolog, prolog, epilog)
      regex: /\b(catal|dial|anal|monol|prol|epil)og\b/gi,
      issue: 'American -og spelling (should be -ogue)',
      suggestion: (word) => word.replace(/og$/i, 'ogue')
    }
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.regex.exec(cleanText)) !== null) {
      const word = match[0];
      const lowerWord = word.toLowerCase();

      // Skip single-word brand/product names
      const isBrandWord = BRAND_EXCLUSIONS_WORDS.some(brand =>
        lowerWord === brand.toLowerCase()
      );
      if (isBrandWord) continue;

      // Skip words that appear within brand phrases in the original text
      const lowerText = cleanText.toLowerCase();
      const isBrandPhrase = BRAND_EXCLUSIONS_PHRASES.some(phrase => {
        const phraseIndex = lowerText.indexOf(phrase);
        if (phraseIndex === -1) return false;
        // Check if the matched word is within the brand phrase
        const matchStart = match.index;
        const matchEnd = matchStart + word.length;
        const phraseEnd = phraseIndex + phrase.length;
        return matchStart >= phraseIndex && matchEnd <= phraseEnd;
      });
      if (isBrandPhrase) continue;

      // Skip known false-positive words
      const isFalsePositive = FALSE_POSITIVE_WORDS.some(fp =>
        lowerWord === fp.toLowerCase()
      );
      if (isFalsePositive) continue;

      // Check pattern-specific exclusions
      if (pattern.exclude && pattern.exclude.test(word)) continue;

      issues.push({
        word: word,
        issue: pattern.issue,
        suggestion: pattern.suggestion(word)
      });
    }
  }

  return issues;
}

/**
 * Format a date in British DD/MM/YYYY format.
 *
 * @param {number} day - Day of the month (1-31)
 * @param {number} month - Month (1-12)
 * @param {number} year - Four-digit year
 * @returns {string} Date in DD/MM/YYYY format
 */
function formatDateBritish(day, month, year) {
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const yyyy = String(year);
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Check section ordering in HTML content.
 * Validates that UK Case Studies appears before GDPR, which appears before Brexit,
 * and all three appear after pricing and before FAQ.
 *
 * @param {string} html - The HTML content to check
 * @returns {{valid: boolean, errors: string[]}}
 */
function checkSectionOrdering(html) {
  const errors = [];

  // Find section positions using aria-labelledby or id patterns
  const caseStudiesPos = findSectionPosition(html, 'uk-case-studies');
  const gdprPos = findSectionPosition(html, 'gdpr-compliance');
  const brexitPos = findSectionPosition(html, 'brexit-section');
  const pricingPos = findSectionPosition(html, 'pricing');
  const faqPos = findSectionPosition(html, 'faq');

  if (caseStudiesPos === -1) {
    errors.push('UK Case Studies section not found');
  }
  if (gdprPos === -1) {
    errors.push('GDPR Compliance section not found');
  }
  if (brexitPos === -1) {
    errors.push('Brexit Data Transfers section not found');
  }

  // Check ordering: case studies → GDPR → Brexit
  if (caseStudiesPos !== -1 && gdprPos !== -1 && caseStudiesPos >= gdprPos) {
    errors.push('UK Case Studies section must appear before GDPR section');
  }
  if (gdprPos !== -1 && brexitPos !== -1 && gdprPos >= brexitPos) {
    errors.push('GDPR section must appear before Brexit section');
  }

  // Check: all after pricing
  if (pricingPos !== -1) {
    if (caseStudiesPos !== -1 && caseStudiesPos <= pricingPos) {
      errors.push('UK Case Studies section must appear after Pricing section');
    }
    if (gdprPos !== -1 && gdprPos <= pricingPos) {
      errors.push('GDPR section must appear after Pricing section');
    }
    if (brexitPos !== -1 && brexitPos <= pricingPos) {
      errors.push('Brexit section must appear after Pricing section');
    }
  }

  // Check: all before FAQ
  if (faqPos !== -1) {
    if (caseStudiesPos !== -1 && caseStudiesPos >= faqPos) {
      errors.push('UK Case Studies section must appear before FAQ section');
    }
    if (gdprPos !== -1 && gdprPos >= faqPos) {
      errors.push('GDPR section must appear before FAQ section');
    }
    if (brexitPos !== -1 && brexitPos >= faqPos) {
      errors.push('Brexit section must appear before FAQ section');
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Generate FAQPage JSON-LD schema from question/answer pairs.
 *
 * @param {Array<{question: string, answer: string}>} faqs - Array of FAQ objects
 * @returns {string} JSON-LD schema string
 */
function generateFAQSchema(faqs) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': faqs.map(faq => ({
      '@type': 'Question',
      'name': faq.question,
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': faq.answer
      }
    }))
  };
  return JSON.stringify(schema, null, 2);
}

/**
 * Calculate monthly price from annual total, rounded to 2 decimal places.
 *
 * @param {number} annualPrice - The annual price
 * @returns {string} Monthly equivalent formatted to 2 decimal places
 */
function calculateMonthlyFromAnnual(annualPrice) {
  const monthly = annualPrice / 12;
  return monthly.toFixed(2);
}

// ─── Internal Helpers ────────────────────────────────────────────────────────

/**
 * Find a section's position in HTML by looking for its ID pattern.
 */
function findSectionPosition(html, sectionId) {
  // Look for aria-labelledby or id containing the section identifier
  const patterns = [
    new RegExp(`aria-labelledby=["']${sectionId}[^"']*["']`, 'i'),
    new RegExp(`id=["']${sectionId}[^"']*["']`, 'i')
  ];

  for (const pattern of patterns) {
    const match = pattern.exec(html);
    if (match) return match.index;
  }
  return -1;
}

/**
 * Extract meta description from HTML.
 */
function extractMetaDescription(html) {
  const match = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)
    || html.match(/<meta\s+content=["']([^"']*)["']\s+name=["']description["']/i);
  return match ? match[1] : null;
}

/**
 * Extract FAQ accordion questions from HTML.
 */
function extractAccordionQuestions(html) {
  const questions = [];
  // Match accordion button text content
  const regex = /<button[^>]*class="[^"]*accordion-button[^"]*"[^>]*>([\s\S]*?)<\/button>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]+>/g, '').trim();
    if (text) questions.push(text);
  }
  return questions;
}

/**
 * Extract FAQPage schema questions from JSON-LD.
 */
function extractSchemaQuestions(html) {
  const questions = [];
  // Find FAQPage JSON-LD blocks
  const scriptRegex = /<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const json = JSON.parse(match[1]);
      if (json['@type'] === 'FAQPage' && Array.isArray(json.mainEntity)) {
        for (const entity of json.mainEntity) {
          if (entity['@type'] === 'Question' && entity.name) {
            questions.push(entity.name);
          }
        }
      }
    } catch (e) {
      // Invalid JSON — will be caught by schema validation
    }
  }
  return questions;
}

/**
 * Extract case study cards from the UK Case Studies section.
 */
function extractCaseStudies(html) {
  const studies = [];

  // Find the case studies section
  const sectionStart = html.search(/aria-labelledby=["']uk-case-studies[^"']*["']/i);
  if (sectionStart === -1) return studies;

  // Find the end of this section (next <section or end of content area)
  const sectionContent = html.substring(sectionStart);
  const sectionEnd = sectionContent.search(/<\/section>/i);
  const sectionHtml = sectionContent.substring(0, sectionEnd > 0 ? sectionEnd : undefined);

  // Find cards within the section
  const cardRegex = /<div[^>]*class="[^"]*card[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>/gi;
  let cardMatch;
  while ((cardMatch = cardRegex.exec(sectionHtml)) !== null) {
    const cardHtml = cardMatch[0];

    // Extract heading (brand name)
    const headingMatch = cardHtml.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
    const brand = headingMatch ? headingMatch[1].replace(/<[^>]+>/g, '').trim() : '';

    // Extract description paragraphs (skip city/category label)
    const paragraphs = [];
    const pRegex = /<p(?:\s[^>]*)?>(?!<)([\s\S]*?)<\/p>/gi;
    let pMatch;
    while ((pMatch = pRegex.exec(cardHtml)) !== null) {
      const text = pMatch[1].replace(/<[^>]+>/g, '').trim();
      // Skip short metadata lines (city · category)
      if (text && !text.match(/^[^·]+·[^·]+$/) && text.length > 20) {
        paragraphs.push(text);
      }
    }

    if (brand || paragraphs.length > 0) {
      const description = paragraphs.join(' ');
      const wordCount = description.split(/\s+/).filter(w => w.length > 0).length;
      studies.push({ brand, description, wordCount });
    }
  }

  return studies;
}

/**
 * Count words in a string.
 */
function countWords(text) {
  return text.split(/\s+/).filter(w => w.length > 0).length;
}

/**
 * Extract UK brand names found in page content.
 */
function extractBrands(html) {
  const found = new Set();
  const cleanHtml = html.replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');

  for (const brand of APPROVED_BRANDS) {
    if (cleanHtml.includes(brand)) {
      // Normalise THG variants
      if (brand === 'THG' || brand === 'The Hut Group' || brand === 'THG (The Hut Group)') {
        found.add('THG');
      } else {
        found.add(brand);
      }
    }
  }
  return found;
}

/**
 * Check for regional examples (London, Manchester, Birmingham).
 */
function extractRegionalExamples(html) {
  const regions = { london: 0, manchester: 0, birmingham: 0 };
  const cleanHtml = html.replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ');

  // Count mentions in context of case studies and business references
  const londonMatches = cleanHtml.match(/\bLondon\b/gi);
  const manchesterMatches = cleanHtml.match(/\bManchester\b/gi);
  const birminghamMatches = cleanHtml.match(/\bBirmingham\b/gi);

  regions.london = londonMatches ? londonMatches.length : 0;
  regions.manchester = manchesterMatches ? manchesterMatches.length : 0;
  regions.birmingham = birminghamMatches ? birminghamMatches.length : 0;

  return regions;
}

// ─── Validation Checks ───────────────────────────────────────────────────────

/**
 * Run all validations on a single page.
 */
function validatePage(html, slug, filePath) {
  const errors = [];
  const platformName = PLATFORM_NAMES[slug];

  // 1. Section ordering
  const ordering = checkSectionOrdering(html);
  if (!ordering.valid) {
    for (const err of ordering.errors) {
      errors.push(`[Section Ordering] ${err}`);
    }
  }

  // 2. Case study count and word count
  const caseStudies = extractCaseStudies(html);
  if (caseStudies.length < 3) {
    errors.push(`[Case Studies] Found ${caseStudies.length} case study cards (minimum 3 required)`);
  }
  for (const study of caseStudies) {
    if (study.wordCount < 50) {
      errors.push(`[Case Studies] Case study "${study.brand}" has ${study.wordCount} words (minimum 50 required)`);
    }
  }

  // 3. UK keyword presence
  const cleanContent = html.replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ');

  if (!cleanContent.match(/UK\s+ecommerce\s+analytics\s+tools/i)) {
    errors.push('[Keywords] Missing "UK ecommerce analytics tools" in page content');
  }
  if (!cleanContent.match(/GDPR\s+compliant\s+analytics\s+platform/i)) {
    errors.push('[Keywords] Missing "GDPR compliant analytics platform" in page content');
  }

  // Check "[Platform] alternative UK" in content
  const altKeywordRegex = new RegExp(platformName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+alternative[s]?\\s+UK', 'i');
  if (!altKeywordRegex.test(cleanContent) && !altKeywordRegex.test(html)) {
    errors.push(`[Keywords] Missing "${platformName} alternative UK" in page content`);
  }

  // 4. Meta description length
  const metaDesc = extractMetaDescription(html);
  if (!metaDesc) {
    errors.push('[Meta] No meta description found');
  } else if (metaDesc.length > 155) {
    errors.push(`[Meta] Meta description is ${metaDesc.length} characters (max 155)`);
  }

  // 5. FAQPage JSON-LD schema completeness
  const accordionQuestions = extractAccordionQuestions(html);
  const schemaQuestions = extractSchemaQuestions(html);

  if (accordionQuestions.length === 0) {
    errors.push('[FAQ Schema] No accordion questions found on page');
  } else if (schemaQuestions.length === 0) {
    errors.push('[FAQ Schema] No FAQPage JSON-LD schema found');
  } else {
    // Check that every accordion question has a matching schema entry
    for (const question of accordionQuestions) {
      const normalised = question.replace(/\s+/g, ' ').trim();
      const hasMatch = schemaQuestions.some(sq =>
        sq.replace(/\s+/g, ' ').trim() === normalised
      );
      if (!hasMatch) {
        errors.push(`[FAQ Schema] Accordion question not found in JSON-LD schema: "${normalised.substring(0, 60)}..."`);
      }
    }
  }

  // 6. British English spelling scan
  const spellingIssues = checkBritishSpelling(cleanContent);
  for (const issue of spellingIssues) {
    errors.push(`[Spelling] American English detected: "${issue.word}" (${issue.issue}, use "${issue.suggestion}")`);
  }

  return errors;
}

/**
 * Run cross-page validation checks.
 */
function validateCrossPage(allPageData) {
  const errors = [];

  // Collect all brands across pages
  const allBrands = new Set();
  for (const { brands } of allPageData) {
    for (const brand of brands) {
      allBrands.add(brand);
    }
  }

  if (allBrands.size < 8) {
    errors.push(`[Cross-Page] Only ${allBrands.size} distinct UK brands found across all pages (minimum 8 required). Found: ${[...allBrands].join(', ')}`);
  }

  // Check regional distribution
  let totalLondon = 0;
  let totalManchester = 0;
  let totalBirmingham = 0;
  let pagesWithRegionalExamples = 0;

  for (const { regions } of allPageData) {
    totalLondon += regions.london > 0 ? 1 : 0;
    totalManchester += regions.manchester > 0 ? 1 : 0;
    totalBirmingham += regions.birmingham > 0 ? 1 : 0;

    if (regions.london > 0 || regions.manchester > 0 || regions.birmingham > 0) {
      pagesWithRegionalExamples++;
    }
  }

  // At least 3 London examples across pages
  const londonTotal = allPageData.reduce((sum, { regions }) => sum + regions.london, 0);
  if (londonTotal < 3) {
    errors.push(`[Cross-Page] Only ${londonTotal} London regional examples found (minimum 3 required)`);
  }

  // At least 2 Manchester examples
  const manchesterTotal = allPageData.reduce((sum, { regions }) => sum + regions.manchester, 0);
  if (manchesterTotal < 2) {
    errors.push(`[Cross-Page] Only ${manchesterTotal} Manchester regional examples found (minimum 2 required)`);
  }

  // At least 2 Birmingham examples
  const birminghamTotal = allPageData.reduce((sum, { regions }) => sum + regions.birmingham, 0);
  if (birminghamTotal < 2) {
    errors.push(`[Cross-Page] Only ${birminghamTotal} Birmingham regional examples found (minimum 2 required)`);
  }

  // Regional distribution across ≥5 pages
  if (pagesWithRegionalExamples < 5) {
    errors.push(`[Cross-Page] Regional examples only found on ${pagesWithRegionalExamples} pages (minimum 5 required)`);
  }

  return errors;
}

// ─── Main Execution ──────────────────────────────────────────────────────────

function main() {
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║   UK Content Validation Script                      ║');
  console.log('║   ecommerce-analytics-hub.co.uk                     ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  // Determine source directory (dist/ preferred, fall back to src/)
  let baseDir = DIST_DIR;
  let usingFallback = false;

  if (!fs.existsSync(DIST_DIR)) {
    console.log('⚠  dist/ not found, falling back to src/ for validation.\n');
    baseDir = SRC_DIR;
    usingFallback = true;
  }

  let totalErrors = 0;
  let totalPasses = 0;
  const allPageData = [];

  for (const slug of PAGE_SLUGS) {
    const filePath = path.join(baseDir, slug, 'index.html');
    const relativePath = path.relative(PROJECT_ROOT, filePath);

    console.log(`── Validating: ${relativePath} ──`);

    if (!fs.existsSync(filePath)) {
      console.log(`  ✗ FAIL: File not found: ${relativePath}`);
      totalErrors++;
      continue;
    }

    const html = fs.readFileSync(filePath, 'utf-8');
    const pageErrors = validatePage(html, slug, filePath);

    // Collect cross-page data
    const brands = extractBrands(html);
    const regions = extractRegionalExamples(html);
    allPageData.push({ slug, brands, regions });

    if (pageErrors.length === 0) {
      console.log(`  ✓ PASS: All checks passed`);
      totalPasses++;
    } else {
      for (const err of pageErrors) {
        console.log(`  ✗ FAIL: ${err}`);
      }
      totalErrors += pageErrors.length;
    }

    console.log('');
  }

  // Cross-page checks
  console.log('── Cross-Page Validation ──');
  const crossPageErrors = validateCrossPage(allPageData);

  if (crossPageErrors.length === 0) {
    console.log('  ✓ PASS: All cross-page checks passed');
  } else {
    for (const err of crossPageErrors) {
      console.log(`  ✗ FAIL: ${err}`);
    }
    totalErrors += crossPageErrors.length;
  }

  // Summary
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║   Summary                                           ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log(`║   Pages validated: ${PAGE_SLUGS.length}                                ║`);
  console.log(`║   Pages passing all checks: ${totalPasses}                       ║`);
  console.log(`║   Total errors: ${totalErrors}                                  ║`);
  console.log('╚══════════════════════════════════════════════════════╝\n');

  if (totalErrors > 0) {
    console.log('RESULT: ✗ FAILED — See errors above.\n');
    process.exit(1);
  } else {
    console.log('RESULT: ✓ PASSED — All UK content validation checks passed.\n');
    process.exit(0);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

// Export functions for property tests
module.exports = {
  checkBritishSpelling,
  formatDateBritish,
  checkSectionOrdering,
  generateFAQSchema,
  calculateMonthlyFromAnnual
};
